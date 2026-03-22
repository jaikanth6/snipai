/**
 * SnipAI Background Service Worker
 * Handles context menu, IndexedDB operations, AI auto-tagging, and messaging.
 */

const DB_NAME = 'SnipAI';
const DB_VERSION = 1;
const STORE_NAME = 'snippets';

// ─── IndexedDB Helpers ────────────────────────────────────────────────────────

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('language', 'language', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
        store.createIndex('tags', 'tags', { unique: false, multiEntry: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAllSnippets() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();
    request.onsuccess = () => {
      // Sort by createdAt descending (newest first)
      const snippets = request.result.sort((a, b) => b.createdAt - a.createdAt);
      resolve(snippets);
    };
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

async function getSnippet(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

async function saveSnippet(snippet) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(snippet);
    request.onsuccess = () => resolve(snippet);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

async function deleteSnippet(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

async function importSnippets(snippets) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    let imported = 0;
    for (const snippet of snippets) {
      // Ensure required fields exist
      if (snippet.id && snippet.code) {
        store.put(snippet);
        imported++;
      }
    }
    tx.oncomplete = () => {
      db.close();
      resolve(imported);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

async function checkDuplicate(code) {
  const snippets = await getAllSnippets();
  const normalizedNew = code.trim().replace(/\s+/g, ' ');
  return snippets.find(s => {
    const normalizedExisting = s.code.trim().replace(/\s+/g, ' ');
    return normalizedExisting === normalizedNew;
  }) || null;
}

// ─── AI Auto-Tagging ──────────────────────────────────────────────────────────

async function getAIConfig() {
  const result = await chrome.storage.sync.get({
    aiEnabled: false,
    apiKey: '',
    apiBaseUrl: 'https://openrouter.ai/api/v1',
    model: 'anthropic/claude-3.5-haiku',
  });
  return result;
}

async function autoTagWithAI(snippet) {
  const config = await getAIConfig();

  if (!config.aiEnabled || !config.apiKey) {
    return null;
  }

  try {
    const codePreview = snippet.code.length > 2000
      ? snippet.code.slice(0, 2000) + '\n... (truncated)'
      : snippet.code;

    const response = await fetch(`${config.apiBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          {
            role: 'system',
            content: `You are a code analysis assistant. Given a code snippet, provide:
1. A concise, descriptive title (max 60 chars)
2. 3-5 relevant tags (lowercase, single words or hyphenated)
3. A brief one-line description of what the code does

Respond ONLY with valid JSON in this exact format:
{"title": "...", "tags": ["tag1", "tag2", "tag3"], "description": "..."}`
          },
          {
            role: 'user',
            content: `Language: ${snippet.language}\nSource: ${snippet.sourceUrl || 'unknown'}\n\nCode:\n\`\`\`\n${codePreview}\n\`\`\``
          }
        ],
        max_tokens: 200,
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      console.warn('SnipAI: AI API error', response.status);
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim();

    if (!content) return null;

    // Parse AI response — try to extract JSON
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      title: typeof parsed.title === 'string' ? parsed.title.slice(0, 60) : null,
      tags: Array.isArray(parsed.tags) ? parsed.tags.map(t => String(t).toLowerCase().slice(0, 30)).slice(0, 5) : null,
      description: typeof parsed.description === 'string' ? parsed.description.slice(0, 200) : null,
      aiGenerated: true,
    };
  } catch (err) {
    console.warn('SnipAI: AI tagging failed', err.message);
    return null;
  }
}

// ─── Context Menu ─────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'save-to-snipai',
    title: 'Save to SnipAI',
    contexts: ['selection'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'save-to-snipai') return;

  try {
    // Get selection data from content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'getSelection' });

    if (!response?.success) {
      showNotification('No Code Selected', 'Please select some text first.');
      return;
    }

    const { code, language, sourceUrl, sourceTitle } = response.data;

    // Check for duplicates
    const duplicate = await checkDuplicate(code);
    if (duplicate) {
      showNotification('Duplicate Detected', `Similar snippet already saved: "${duplicate.title || 'Untitled'}"`);
      return;
    }

    // Create snippet
    const snippet = {
      id: generateId(),
      title: `Snippet from ${sourceTitle || 'webpage'}`.slice(0, 80),
      code,
      language: language || 'plaintext',
      tags: [],
      notes: '',
      description: '',
      sourceUrl: sourceUrl || '',
      sourceTitle: sourceTitle || '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      aiGenerated: false,
    };

    await saveSnippet(snippet);

    // Show immediate notification
    const langDisplay = language !== 'plaintext' ? ` (${language})` : '';
    showNotification('Snippet Saved!', `Saved${langDisplay} from ${sourceTitle || 'webpage'}`);

    // Try AI auto-tagging in background
    autoTagWithAI(snippet).then(async (aiResult) => {
      if (aiResult) {
        snippet.title = aiResult.title || snippet.title;
        snippet.tags = aiResult.tags || snippet.tags;
        snippet.description = aiResult.description || snippet.description;
        snippet.aiGenerated = true;
        snippet.updatedAt = Date.now();
        await saveSnippet(snippet);
      }
    }).catch(() => {
      // AI tagging is optional — silently ignore failures
    });

  } catch (err) {
    console.error('SnipAI: Failed to save snippet', err);
    showNotification('Save Failed', 'Could not capture the selected text. Try refreshing the page.');
  }
});

// ─── Message Handler ──────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message).then(sendResponse).catch(err => {
    sendResponse({ success: false, error: err.message });
  });
  return true; // keep message channel open
});

async function handleMessage(message) {
  switch (message.action) {
    case 'getAllSnippets':
      return { success: true, data: await getAllSnippets() };

    case 'getSnippet':
      return { success: true, data: await getSnippet(message.id) };

    case 'saveSnippet': {
      const snippet = message.snippet;
      snippet.updatedAt = Date.now();
      if (!snippet.id) {
        snippet.id = generateId();
        snippet.createdAt = Date.now();
      }
      return { success: true, data: await saveSnippet(snippet) };
    }

    case 'deleteSnippet':
      await deleteSnippet(message.id);
      return { success: true };

    case 'checkDuplicate': {
      const dup = await checkDuplicate(message.code);
      return { success: true, data: dup };
    }

    case 'exportSnippets':
      return { success: true, data: await getAllSnippets() };

    case 'importSnippets': {
      const count = await importSnippets(message.snippets);
      return { success: true, data: { imported: count } };
    }

    case 'autoTag': {
      const snippet = await getSnippet(message.id);
      if (!snippet) return { success: false, error: 'Snippet not found' };
      const aiResult = await autoTagWithAI(snippet);
      if (aiResult) {
        snippet.title = aiResult.title || snippet.title;
        snippet.tags = aiResult.tags || snippet.tags;
        snippet.description = aiResult.description || snippet.description;
        snippet.aiGenerated = true;
        snippet.updatedAt = Date.now();
        await saveSnippet(snippet);
        return { success: true, data: snippet };
      }
      return { success: false, error: 'AI tagging unavailable or failed' };
    }

    case 'getAIConfig':
      return { success: true, data: await getAIConfig() };

    default:
      return { success: false, error: `Unknown action: ${message.action}` };
  }
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function generateId() {
  return `snip_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.svg'),
    title,
    message,
  });
}
