/**
 * SnipAI Popup Script
 * Manages the popup UI: snippet browsing, searching, filtering, editing, and CRUD operations.
 */

(() => {
  'use strict';

  // ─── State ─────────────────────────────────────────────────────────────────

  let allSnippets = [];
  let filteredSnippets = [];
  let currentView = 'list'; // 'list' | 'detail' | 'edit'
  let currentSnippetId = null;
  let editingSnippetId = null; // null = new snippet

  // ─── DOM References ────────────────────────────────────────────────────────

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const searchInput = $('#searchInput');
  const searchClear = $('#searchClear');
  const langFilter = $('#langFilter');
  const newSnippetBtn = $('#newSnippetBtn');
  const snippetList = $('#snippetList');
  const emptyState = $('#emptyState');
  const emptyTitle = $('#emptyTitle');
  const snippetDetail = $('#snippetDetail');
  const snippetEdit = $('#snippetEdit');
  const snippetCount = $('#snippetCount');
  const toastContainer = $('#toastContainer');

  // Detail view
  const backBtn = $('#backBtn');
  const detailTitle = $('#detailTitle');
  const detailMeta = $('#detailMeta');
  const detailTags = $('#detailTags');
  const detailDescription = $('#detailDescription');
  const detailNotes = $('#detailNotes');
  const detailLangBadge = $('#detailLangBadge');
  const detailLineCount = $('#detailLineCount');
  const detailCodeContent = $('#detailCodeContent');
  const detailCopyBtn = $('#detailCopyBtn');
  const detailEditBtn = $('#detailEditBtn');
  const detailDeleteBtn = $('#detailDeleteBtn');
  const detailSourceBtn = $('#detailSourceBtn');
  const detailAiBtn = $('#detailAiBtn');

  // Edit form
  const editCancelBtn = $('#editCancelBtn');
  const editSaveBtn = $('#editSaveBtn');
  const editFormTitle = $('#editFormTitle');
  const editTitle = $('#editTitle');
  const editLanguage = $('#editLanguage');
  const editTags = $('#editTags');
  const editCode = $('#editCode');
  const editNotes = $('#editNotes');
  const editSourceUrl = $('#editSourceUrl');

  // Footer
  const importBtn = $('#importBtn');
  const exportBtn = $('#exportBtn');
  const optionsBtn = $('#optionsBtn');
  const importFileInput = $('#importFileInput');

  // ─── Initialization ────────────────────────────────────────────────────────

  async function init() {
    await loadSnippets();
    bindEvents();
    renderList();
    updateLanguageFilter();
    updateSnippetCount();
  }

  // ─── Data Loading ──────────────────────────────────────────────────────────

  async function loadSnippets() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getAllSnippets' });
      if (response?.success) {
        allSnippets = response.data || [];
      }
    } catch (err) {
      console.error('Failed to load snippets:', err);
      allSnippets = [];
    }
    applyFilters();
  }

  // ─── Filtering & Search ────────────────────────────────────────────────────

  function applyFilters() {
    const query = searchInput.value.trim().toLowerCase();
    const lang = langFilter.value;

    filteredSnippets = allSnippets.filter(s => {
      // Language filter
      if (lang && s.language !== lang) return false;

      // Search filter
      if (query) {
        const searchable = [
          s.title,
          s.code,
          s.notes,
          s.description,
          s.sourceUrl,
          ...(s.tags || []),
        ].join(' ').toLowerCase();
        return searchable.includes(query);
      }

      return true;
    });
  }

  // ─── Rendering ─────────────────────────────────────────────────────────────

  function renderList() {
    applyFilters();
    snippetList.innerHTML = '';

    if (filteredSnippets.length === 0) {
      snippetList.classList.add('hidden');
      emptyState.classList.remove('hidden');
      emptyTitle.textContent = searchInput.value.trim() || langFilter.value
        ? 'No matching snippets'
        : 'No snippets yet';
      return;
    }

    snippetList.classList.remove('hidden');
    emptyState.classList.add('hidden');

    for (const snippet of filteredSnippets) {
      snippetList.appendChild(createSnippetCard(snippet));
    }
  }

  function createSnippetCard(snippet) {
    const card = document.createElement('div');
    card.className = 'snippet-card';
    card.dataset.id = snippet.id;

    const { highlight, getLanguageDisplayName, getLanguageColor } = globalThis.SnipAIHighlighter;
    const langName = getLanguageDisplayName(snippet.language);
    const langColor = getLanguageColor(snippet.language);
    const preview = snippet.code.split('\n').slice(0, 3).join('\n');
    const tags = (snippet.tags || []).slice(0, 4);
    const date = formatRelativeDate(snippet.createdAt);

    card.innerHTML = `
      <div class="card-top">
        <span class="card-title">${escapeHtml(snippet.title || 'Untitled')}</span>
        <span class="lang-badge" style="background: ${langColor}20; color: ${langColor}">${langName}</span>
      </div>
      <div class="card-preview">${escapeHtml(preview)}</div>
      <div class="card-bottom">
        <div class="card-tags">
          ${tags.map(t => `<span class="tag-pill${snippet.aiGenerated ? ' ai-tag' : ''}" data-tag="${escapeHtml(t)}">${escapeHtml(t)}</span>`).join('')}
        </div>
        <span class="card-date">${date}</span>
      </div>
    `;

    card.addEventListener('click', (e) => {
      // If clicking a tag, filter by that tag instead
      const tagEl = e.target.closest('.tag-pill');
      if (tagEl) {
        e.stopPropagation();
        searchInput.value = tagEl.dataset.tag;
        searchClear.classList.remove('hidden');
        renderList();
        return;
      }
      showDetail(snippet.id);
    });

    return card;
  }

  function showView(view) {
    currentView = view;
    snippetList.classList.toggle('hidden', view !== 'list');
    emptyState.classList.toggle('hidden', view !== 'list' || filteredSnippets.length > 0);
    snippetDetail.classList.toggle('hidden', view !== 'detail');
    snippetEdit.classList.toggle('hidden', view !== 'edit');
  }

  // ─── Detail View ───────────────────────────────────────────────────────────

  function showDetail(id) {
    const snippet = allSnippets.find(s => s.id === id);
    if (!snippet) return;

    currentSnippetId = id;
    showView('detail');

    const { highlight, getLanguageDisplayName, getLanguageColor } = globalThis.SnipAIHighlighter;
    const langName = getLanguageDisplayName(snippet.language);
    const langColor = getLanguageColor(snippet.language);
    const lineCount = snippet.code.split('\n').length;

    detailTitle.textContent = snippet.title || 'Untitled';
    detailLangBadge.textContent = langName;
    detailLangBadge.style.color = langColor;
    detailLineCount.textContent = `${lineCount} line${lineCount !== 1 ? 's' : ''}`;

    // Meta info
    const metaParts = [];
    metaParts.push(`<span>${formatDate(snippet.createdAt)}</span>`);
    if (snippet.sourceUrl) {
      const domain = extractDomain(snippet.sourceUrl);
      metaParts.push(`<span title="${escapeHtml(snippet.sourceUrl)}">from ${escapeHtml(domain)}</span>`);
    }
    if (snippet.aiGenerated) {
      metaParts.push(`<span style="color: var(--peach)">AI tagged</span>`);
    }
    detailMeta.innerHTML = metaParts.join('');

    // Tags
    detailTags.innerHTML = (snippet.tags || []).map(t =>
      `<span class="tag-pill${snippet.aiGenerated ? ' ai-tag' : ''}" data-tag="${escapeHtml(t)}">${escapeHtml(t)}</span>`
    ).join('');

    // Description
    detailDescription.textContent = snippet.description || '';

    // Notes
    detailNotes.textContent = snippet.notes || '';

    // Syntax highlighted code
    detailCodeContent.innerHTML = highlight(snippet.code, snippet.language);

    // Source button visibility
    detailSourceBtn.classList.toggle('hidden', !snippet.sourceUrl);
  }

  // ─── Edit View ─────────────────────────────────────────────────────────────

  function showEdit(id) {
    editingSnippetId = id;
    showView('edit');

    if (id) {
      // Editing existing snippet
      const snippet = allSnippets.find(s => s.id === id);
      if (!snippet) return;

      editFormTitle.textContent = 'Edit Snippet';
      editTitle.value = snippet.title || '';
      editLanguage.value = snippet.language || 'plaintext';
      editTags.value = (snippet.tags || []).join(', ');
      editCode.value = snippet.code || '';
      editNotes.value = snippet.notes || '';
      editSourceUrl.value = snippet.sourceUrl || '';
    } else {
      // New snippet
      editFormTitle.textContent = 'New Snippet';
      editTitle.value = '';
      editLanguage.value = 'javascript';
      editTags.value = '';
      editCode.value = '';
      editNotes.value = '';
      editSourceUrl.value = '';
    }

    // Focus title field
    setTimeout(() => editTitle.focus(), 50);
  }

  async function saveEdit() {
    const code = editCode.value.trim();
    if (!code) {
      showToast('Code cannot be empty', 'error');
      editCode.focus();
      return;
    }

    const title = editTitle.value.trim() || 'Untitled snippet';
    const language = editLanguage.value;
    const tags = editTags.value
      .split(',')
      .map(t => t.trim().toLowerCase())
      .filter(t => t.length > 0);
    const notes = editNotes.value.trim();
    const sourceUrl = editSourceUrl.value.trim();

    let snippet;
    if (editingSnippetId) {
      // Update existing
      snippet = allSnippets.find(s => s.id === editingSnippetId);
      if (!snippet) return;
      snippet.title = title;
      snippet.language = language;
      snippet.tags = tags;
      snippet.code = code;
      snippet.notes = notes;
      snippet.sourceUrl = sourceUrl;
    } else {
      // Check for duplicate
      const dupResponse = await chrome.runtime.sendMessage({ action: 'checkDuplicate', code });
      if (dupResponse?.success && dupResponse.data) {
        showToast(`Duplicate of "${dupResponse.data.title || 'Untitled'}"`, 'error');
        return;
      }

      // Create new
      snippet = {
        title,
        language,
        tags,
        code,
        notes,
        sourceUrl,
        description: '',
        aiGenerated: false,
        createdAt: Date.now(),
      };
    }

    try {
      const response = await chrome.runtime.sendMessage({ action: 'saveSnippet', snippet });
      if (response?.success) {
        showToast(editingSnippetId ? 'Snippet updated' : 'Snippet saved', 'success');
        await loadSnippets();
        updateLanguageFilter();
        updateSnippetCount();

        if (editingSnippetId) {
          showDetail(editingSnippetId);
        } else {
          showView('list');
          renderList();
        }
      }
    } catch (err) {
      showToast('Failed to save snippet', 'error');
    }
  }

  // ─── Delete ────────────────────────────────────────────────────────────────

  function confirmDelete(id) {
    const snippet = allSnippets.find(s => s.id === id);
    if (!snippet) return;

    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
      <div class="confirm-dialog">
        <p>Delete "<strong>${escapeHtml(snippet.title || 'Untitled')}</strong>"?<br>This cannot be undone.</p>
        <div class="confirm-actions">
          <button class="btn btn-ghost" id="confirmCancel">Cancel</button>
          <button class="btn btn-danger-solid" id="confirmDelete">Delete</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelector('#confirmCancel').addEventListener('click', () => overlay.remove());
    overlay.querySelector('#confirmDelete').addEventListener('click', async () => {
      overlay.remove();
      try {
        await chrome.runtime.sendMessage({ action: 'deleteSnippet', id });
        showToast('Snippet deleted', 'success');
        await loadSnippets();
        updateLanguageFilter();
        updateSnippetCount();
        showView('list');
        renderList();
      } catch (err) {
        showToast('Failed to delete snippet', 'error');
      }
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });
  }

  // ─── Export / Import ───────────────────────────────────────────────────────

  function exportSnippets() {
    if (allSnippets.length === 0) {
      showToast('No snippets to export', 'info');
      return;
    }

    const data = JSON.stringify(allSnippets, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snipai-export-${formatDateFile(Date.now())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${allSnippets.length} snippets`, 'success');
  }

  function importSnippets() {
    importFileInput.click();
  }

  async function handleImportFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!Array.isArray(data)) {
        showToast('Invalid format: expected JSON array', 'error');
        return;
      }

      // Validate basic structure
      const valid = data.filter(s => s.code && typeof s.code === 'string');
      if (valid.length === 0) {
        showToast('No valid snippets found in file', 'error');
        return;
      }

      // Ensure all snippets have required fields
      const prepared = valid.map(s => ({
        id: s.id || `snip_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        title: s.title || 'Imported snippet',
        code: s.code,
        language: s.language || 'plaintext',
        tags: Array.isArray(s.tags) ? s.tags : [],
        notes: s.notes || '',
        description: s.description || '',
        sourceUrl: s.sourceUrl || '',
        sourceTitle: s.sourceTitle || '',
        createdAt: s.createdAt || Date.now(),
        updatedAt: s.updatedAt || Date.now(),
        aiGenerated: s.aiGenerated || false,
      }));

      const response = await chrome.runtime.sendMessage({ action: 'importSnippets', snippets: prepared });
      if (response?.success) {
        showToast(`Imported ${response.data.imported} snippets`, 'success');
        await loadSnippets();
        updateLanguageFilter();
        updateSnippetCount();
        renderList();
      }
    } catch (err) {
      showToast('Failed to import: invalid JSON file', 'error');
    }

    // Reset file input
    importFileInput.value = '';
  }

  // ─── AI Auto-Tag ───────────────────────────────────────────────────────────

  async function triggerAutoTag(id) {
    showToast('Running AI auto-tag...', 'info');
    try {
      const response = await chrome.runtime.sendMessage({ action: 'autoTag', id });
      if (response?.success) {
        showToast('AI tags applied', 'success');
        await loadSnippets();
        showDetail(id);
      } else {
        showToast(response?.error || 'AI tagging failed', 'error');
      }
    } catch (err) {
      showToast('AI tagging failed', 'error');
    }
  }

  // ─── Language Filter ───────────────────────────────────────────────────────

  function updateLanguageFilter() {
    const current = langFilter.value;
    const languages = [...new Set(allSnippets.map(s => s.language))].sort();

    // Clear all but the "All" option
    while (langFilter.options.length > 1) {
      langFilter.remove(1);
    }

    const { getLanguageDisplayName } = globalThis.SnipAIHighlighter;
    for (const lang of languages) {
      const opt = document.createElement('option');
      opt.value = lang;
      opt.textContent = getLanguageDisplayName(lang);
      langFilter.appendChild(opt);
    }

    langFilter.value = current;
  }

  // ─── Event Binding ─────────────────────────────────────────────────────────

  function bindEvents() {
    // Search
    searchInput.addEventListener('input', () => {
      searchClear.classList.toggle('hidden', !searchInput.value);
      renderList();
    });

    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchClear.classList.add('hidden');
      searchInput.focus();
      renderList();
    });

    // Language filter
    langFilter.addEventListener('change', renderList);

    // New snippet
    newSnippetBtn.addEventListener('click', () => showEdit(null));

    // Detail view buttons
    backBtn.addEventListener('click', () => {
      showView('list');
      renderList();
    });

    detailCopyBtn.addEventListener('click', () => {
      const snippet = allSnippets.find(s => s.id === currentSnippetId);
      if (snippet) copyToClipboard(snippet.code);
    });

    detailEditBtn.addEventListener('click', () => {
      showEdit(currentSnippetId);
    });

    detailDeleteBtn.addEventListener('click', () => {
      confirmDelete(currentSnippetId);
    });

    detailSourceBtn.addEventListener('click', () => {
      const snippet = allSnippets.find(s => s.id === currentSnippetId);
      if (snippet?.sourceUrl) {
        chrome.tabs.create({ url: snippet.sourceUrl });
      }
    });

    detailAiBtn.addEventListener('click', () => {
      if (currentSnippetId) triggerAutoTag(currentSnippetId);
    });

    // Tag clicks in detail view
    detailTags.addEventListener('click', (e) => {
      const tagEl = e.target.closest('.tag-pill');
      if (tagEl) {
        searchInput.value = tagEl.dataset.tag;
        searchClear.classList.remove('hidden');
        showView('list');
        renderList();
      }
    });

    // Edit form buttons
    editCancelBtn.addEventListener('click', () => {
      if (editingSnippetId) {
        showDetail(editingSnippetId);
      } else {
        showView('list');
        renderList();
      }
    });

    editSaveBtn.addEventListener('click', saveEdit);

    // Footer actions
    exportBtn.addEventListener('click', exportSnippets);
    importBtn.addEventListener('click', importSnippets);
    importFileInput.addEventListener('change', handleImportFile);
    optionsBtn.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboard);

    // Handle Tab in code textarea (insert tab instead of changing focus)
    editCode.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = editCode.selectionStart;
        const end = editCode.selectionEnd;
        editCode.value = editCode.value.substring(0, start) + '  ' + editCode.value.substring(end);
        editCode.selectionStart = editCode.selectionEnd = start + 2;
      }
    });
  }

  function handleKeyboard(e) {
    // Escape
    if (e.key === 'Escape') {
      if (currentView === 'detail') {
        showView('list');
        renderList();
      } else if (currentView === 'edit') {
        if (editingSnippetId) {
          showDetail(editingSnippetId);
        } else {
          showView('list');
          renderList();
        }
      }
      return;
    }

    // / to focus search (only in list view and not in input)
    if (e.key === '/' && currentView === 'list' && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
      return;
    }

    // Ctrl/Cmd + C in detail view to copy code
    if ((e.ctrlKey || e.metaKey) && e.key === 'c' && currentView === 'detail') {
      // Only if no text is selected (otherwise let native copy work)
      if (!window.getSelection()?.toString()) {
        e.preventDefault();
        const snippet = allSnippets.find(s => s.id === currentSnippetId);
        if (snippet) copyToClipboard(snippet.code);
      }
    }

    // Ctrl/Cmd + N for new snippet
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      showEdit(null);
    }

    // Ctrl/Cmd + Enter to save in edit mode
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && currentView === 'edit') {
      e.preventDefault();
      saveEdit();
    }
  }

  // ─── Utilities ─────────────────────────────────────────────────────────────

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied to clipboard', 'success');
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast('Copied to clipboard', 'success');
    }
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  }

  function formatRelativeDate(timestamp) {
    if (!timestamp) return '';
    const diff = Date.now() - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return formatDate(timestamp);
  }

  function formatDate(timestamp) {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function formatDateFile(timestamp) {
    return new Date(timestamp).toISOString().slice(0, 10);
  }

  function extractDomain(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  function updateSnippetCount() {
    const count = allSnippets.length;
    snippetCount.textContent = `${count} snippet${count !== 1 ? 's' : ''}`;
  }

  // ─── Start ─────────────────────────────────────────────────────────────────

  init();
})();
