/**
 * SnipAI Options Page Script
 * Manages AI configuration, data management, and settings persistence.
 */

(() => {
  'use strict';

  // ─── DOM References ────────────────────────────────────────────────────────

  const $ = (sel) => document.querySelector(sel);

  const aiEnabled = $('#aiEnabled');
  const aiFields = $('#aiFields');
  const apiKey = $('#apiKey');
  const apiBaseUrl = $('#apiBaseUrl');
  const model = $('#model');
  const toggleKeyVisibility = $('#toggleKeyVisibility');
  const testConnection = $('#testConnection');
  const testResult = $('#testResult');
  const exportAll = $('#exportAll');
  const clearAll = $('#clearAll');
  const snippetStats = $('#snippetStats');
  const statusBar = $('#statusBar');
  const statusMessage = $('#statusMessage');

  // ─── Load Settings ─────────────────────────────────────────────────────────

  async function loadSettings() {
    const settings = await chrome.storage.sync.get({
      aiEnabled: false,
      apiKey: '',
      apiBaseUrl: 'https://openrouter.ai/api/v1',
      model: 'anthropic/claude-3.5-haiku',
    });

    aiEnabled.checked = settings.aiEnabled;
    apiKey.value = settings.apiKey;
    apiBaseUrl.value = settings.apiBaseUrl;
    model.value = settings.model;

    updateAIFieldsVisibility();
    loadStats();
  }

  // ─── Save Settings ─────────────────────────────────────────────────────────

  async function saveSettings() {
    await chrome.storage.sync.set({
      aiEnabled: aiEnabled.checked,
      apiKey: apiKey.value.trim(),
      apiBaseUrl: apiBaseUrl.value.trim() || 'https://openrouter.ai/api/v1',
      model: model.value.trim() || 'anthropic/claude-3.5-haiku',
    });
    showStatus('Settings saved');
  }

  function updateAIFieldsVisibility() {
    aiFields.classList.toggle('visible', aiEnabled.checked);
  }

  // ─── Test Connection ───────────────────────────────────────────────────────

  async function handleTestConnection() {
    const key = apiKey.value.trim();
    const baseUrl = apiBaseUrl.value.trim() || 'https://openrouter.ai/api/v1';
    const modelId = model.value.trim() || 'anthropic/claude-3.5-haiku';

    if (!key) {
      testResult.textContent = 'Please enter an API key';
      testResult.className = 'test-result error';
      return;
    }

    testResult.textContent = 'Testing...';
    testResult.className = 'test-result';
    testConnection.disabled = true;

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: modelId,
          messages: [
            { role: 'user', content: 'Reply with only the word "connected".' }
          ],
          max_tokens: 10,
          temperature: 0,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const reply = data.choices?.[0]?.message?.content?.trim() || '';
        testResult.textContent = `Connected! Model responded: "${reply}"`;
        testResult.className = 'test-result success';
      } else {
        const errData = await response.json().catch(() => ({}));
        const errMsg = errData.error?.message || response.statusText || `HTTP ${response.status}`;
        testResult.textContent = `Failed: ${errMsg}`;
        testResult.className = 'test-result error';
      }
    } catch (err) {
      testResult.textContent = `Connection error: ${err.message}`;
      testResult.className = 'test-result error';
    }

    testConnection.disabled = false;
  }

  // ─── Stats ─────────────────────────────────────────────────────────────────

  async function loadStats() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getAllSnippets' });
      if (response?.success) {
        const snippets = response.data || [];
        const languages = [...new Set(snippets.map(s => s.language))].length;
        const totalTags = [...new Set(snippets.flatMap(s => s.tags || []))].length;
        const totalLines = snippets.reduce((sum, s) => sum + s.code.split('\n').length, 0);

        snippetStats.innerHTML = `
          <span>${snippets.length} snippets</span>
          <span>${languages} languages</span>
          <span>${totalTags} tags</span>
          <span>${totalLines.toLocaleString()} lines of code</span>
        `;
      }
    } catch {
      snippetStats.textContent = 'Could not load stats';
    }
  }

  // ─── Export ────────────────────────────────────────────────────────────────

  async function handleExport() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'exportSnippets' });
      if (response?.success) {
        const data = JSON.stringify(response.data, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `snipai-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showStatus(`Exported ${response.data.length} snippets`);
      }
    } catch {
      showStatus('Export failed');
    }
  }

  // ─── Clear All ─────────────────────────────────────────────────────────────

  async function handleClearAll() {
    const confirmed = confirm(
      'Are you sure you want to delete ALL snippets?\n\n' +
      'This action cannot be undone. Consider exporting first.'
    );
    if (!confirmed) return;

    const doubleConfirm = confirm('This will permanently delete all your saved snippets. Continue?');
    if (!doubleConfirm) return;

    try {
      const response = await chrome.runtime.sendMessage({ action: 'getAllSnippets' });
      if (response?.success) {
        for (const snippet of response.data) {
          await chrome.runtime.sendMessage({ action: 'deleteSnippet', id: snippet.id });
        }
        showStatus('All snippets cleared');
        loadStats();
      }
    } catch {
      showStatus('Failed to clear snippets');
    }
  }

  // ─── Status Bar ────────────────────────────────────────────────────────────

  function showStatus(message) {
    statusMessage.textContent = message;
    statusBar.classList.add('visible');
    setTimeout(() => statusBar.classList.remove('visible'), 2000);
  }

  // ─── Toggle Key Visibility ─────────────────────────────────────────────────

  function toggleApiKeyVisibility() {
    apiKey.type = apiKey.type === 'password' ? 'text' : 'password';
  }

  // ─── Event Binding ─────────────────────────────────────────────────────────

  aiEnabled.addEventListener('change', () => {
    updateAIFieldsVisibility();
    saveSettings();
  });

  // Auto-save on field changes (debounced)
  let saveTimer;
  function debouncedSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveSettings, 500);
  }

  apiKey.addEventListener('input', debouncedSave);
  apiBaseUrl.addEventListener('input', debouncedSave);
  model.addEventListener('input', debouncedSave);

  toggleKeyVisibility.addEventListener('click', toggleApiKeyVisibility);
  testConnection.addEventListener('click', handleTestConnection);
  exportAll.addEventListener('click', handleExport);
  clearAll.addEventListener('click', handleClearAll);

  // ─── Init ──────────────────────────────────────────────────────────────────

  loadSettings();
})();
