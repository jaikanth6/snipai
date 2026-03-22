/**
 * SnipAI Content Script
 * Captures selected text from web pages and detects programming language.
 * Communicates with the background service worker via chrome.runtime messages.
 */

(() => {
  'use strict';

  /**
   * Detects the programming language of selected code.
   * Uses multiple heuristics: surrounding HTML, page URL, code content patterns.
   */
  function detectLanguage(code, selection) {
    // 1. Check surrounding HTML for language hints
    const htmlLang = detectFromHTML(selection);
    if (htmlLang) return htmlLang;

    // 2. Check page URL for hints
    const urlLang = detectFromURL();
    if (urlLang) return urlLang;

    // 3. Analyze code content patterns
    return detectFromContent(code);
  }

  /**
   * Inspects the DOM around the selection for language class hints.
   */
  function detectFromHTML(selection) {
    if (!selection || !selection.rangeCount) return null;

    const range = selection.getRangeAt(0);
    let node = range.startContainer;

    // Walk up the DOM tree looking for language hints
    const maxDepth = 10;
    for (let i = 0; i < maxDepth && node; i++) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node;
        const classes = el.className || '';
        const lang = el.getAttribute('data-lang') ||
                     el.getAttribute('data-language') ||
                     el.getAttribute('lang');

        if (lang) return normalizeLang(lang);

        // Check for common code highlighter class patterns
        const classMatch = classes.match(/(?:language|lang|highlight|syntax|brush)[:-](\w+)/i) ||
                          classes.match(/\b(javascript|typescript|python|java|go|rust|html|css|sql|json|bash|shell|c|cpp|ruby|php|swift|kotlin)\b/i);
        if (classMatch) return normalizeLang(classMatch[1]);
      }
      node = node.parentNode;
    }

    // Check if we're inside a <code> or <pre> block
    const codeBlock = range.startContainer.parentElement?.closest('code, pre');
    if (codeBlock) {
      const classes = codeBlock.className || '';
      const match = classes.match(/(?:language|lang|highlight)[:-](\w+)/i) ||
                   classes.match(/\b(javascript|typescript|python|java|go|rust|html|css|sql|json|bash|shell|c|cpp)\b/i);
      if (match) return normalizeLang(match[1]);
    }

    return null;
  }

  /**
   * Detects language from the page URL.
   */
  function detectFromURL() {
    const url = window.location.href;
    const hostname = window.location.hostname;

    // GitHub file pages
    if (hostname === 'github.com' || hostname === 'gitlab.com' || hostname === 'bitbucket.org') {
      const extMatch = url.match(/\.(\w+)(?:\?|#|$)/);
      if (extMatch) {
        const lang = extFromLang(extMatch[1]);
        if (lang) return lang;
      }
    }

    // Stack Overflow — check the page's tags
    if (hostname.includes('stackoverflow.com') || hostname.includes('stackexchange.com')) {
      const tags = document.querySelectorAll('.post-tag, .tag');
      for (const tag of tags) {
        const text = tag.textContent.trim().toLowerCase();
        const lang = normalizeLang(text);
        if (lang !== 'plaintext') return lang;
      }
    }

    return null;
  }

  /**
   * Detects language from code content patterns.
   */
  function detectFromContent(code) {
    if (!code || code.trim().length < 5) return 'plaintext';

    const scores = {};
    const lines = code.split('\n');
    const trimmed = code.trim();

    // JSON detection (high confidence if valid JSON structure)
    if (/^\s*[\[{]/.test(trimmed) && /[\]}]\s*$/.test(trimmed)) {
      try {
        JSON.parse(trimmed);
        return 'json';
      } catch {
        // Not valid JSON, but might still look like it
        if (/^\s*\{[\s\S]*"[\w]+":\s/.test(trimmed)) {
          scores.json = (scores.json || 0) + 3;
        }
      }
    }

    // HTML detection
    if (/<\/?(?:div|span|html|head|body|p|a|img|table|form|input|button|section|header|footer|nav|ul|li|h[1-6])\b/i.test(code)) {
      scores.html = (scores.html || 0) + 5;
    }
    if (/<!DOCTYPE|<html|<\/html>/i.test(code)) return 'html';

    // CSS detection
    if (/[.#][\w-]+\s*\{[\s\S]*?[\w-]+\s*:/.test(code) && !/function|const |let |var /.test(code)) {
      scores.css = (scores.css || 0) + 5;
    }
    if (/@media|@keyframes|@import.*css/.test(code)) return 'css';

    // SQL detection
    if (/\b(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE|DROP\s+TABLE)\b/i.test(code)) {
      scores.sql = (scores.sql || 0) + 5;
    }

    // Bash/Shell detection
    if (/^#!\/bin\/(bash|sh|zsh)/.test(trimmed)) return 'bash';
    if (/\b(echo|sudo|apt|yum|brew|chmod|mkdir|grep|sed|awk)\b/.test(code) &&
        /(\||&&|;|\$\()/.test(code)) {
      scores.bash = (scores.bash || 0) + 4;
    }

    // Python detection
    if (/^(from\s+\w+\s+import|import\s+\w+)\b/m.test(code)) scores.python = (scores.python || 0) + 3;
    if (/\bdef\s+\w+\s*\(.*\)\s*(->\s*\w+\s*)?:/.test(code)) scores.python = (scores.python || 0) + 4;
    if (/\bclass\s+\w+.*:$\s/m.test(code)) scores.python = (scores.python || 0) + 3;
    if (/\b(elif|self\.|__\w+__|print\(|range\(|len\()\b/.test(code)) scores.python = (scores.python || 0) + 3;

    // Rust detection
    if (/\b(fn\s+\w+|let\s+mut|impl\s+\w+|pub\s+fn|use\s+\w+::|match\s+\w+\s*\{|\w+::new\(\))\b/.test(code)) {
      scores.rust = (scores.rust || 0) + 4;
    }
    if (/\b(Vec<|Option<|Result<|&str|&mut|println!|format!|#\[derive)\b/.test(code)) {
      scores.rust = (scores.rust || 0) + 4;
    }

    // Go detection
    if (/\b(func\s+\w+|package\s+\w+|import\s+\(|:=|fmt\.\w+|go\s+func|chan\s+\w+)\b/.test(code)) {
      scores.go = (scores.go || 0) + 4;
    }
    if (/\b(func\s+\(\w+\s+\*?\w+\))\b/.test(code)) scores.go = (scores.go || 0) + 4;

    // Java detection
    if (/\b(public\s+class|private\s+\w+|protected\s+\w+|System\.out\.|@Override|@Autowired)\b/.test(code)) {
      scores.java = (scores.java || 0) + 4;
    }
    if (/\b(import\s+java\.|import\s+javax\.|extends\s+\w+\s*\{|implements\s+\w+)\b/.test(code)) {
      scores.java = (scores.java || 0) + 3;
    }

    // TypeScript detection (must come before JS)
    if (/\b(interface\s+\w+|type\s+\w+\s*=|:\s*(?:string|number|boolean|void|any|never|unknown)\b|as\s+\w+|<\w+>)/m.test(code)) {
      scores.typescript = (scores.typescript || 0) + 4;
    }
    if (/\b(enum\s+\w+|readonly\s+\w+|private\s+\w+|public\s+\w+)\b/.test(code) &&
        !/\b(class\s+\w+\s+extends|System\.out)\b/.test(code)) {
      scores.typescript = (scores.typescript || 0) + 2;
    }

    // JavaScript detection
    if (/\b(const|let|var)\s+\w+\s*=/.test(code)) scores.javascript = (scores.javascript || 0) + 2;
    if (/\b(function\s+\w+|=>\s*\{|require\(|module\.exports|console\.log)\b/.test(code)) {
      scores.javascript = (scores.javascript || 0) + 3;
    }
    if (/\b(async\s+function|await\s+\w+|Promise\.|\.then\(|\.catch\()\b/.test(code)) {
      scores.javascript = (scores.javascript || 0) + 2;
    }
    if (/\b(import\s+.*\s+from\s+['"]|export\s+(default\s+)?(?:function|class|const))\b/.test(code)) {
      scores.javascript = (scores.javascript || 0) + 2;
    }

    // C/C++ detection
    if (/\b(#include\s*[<"]|int\s+main\s*\(|printf\s*\(|scanf\s*\(|malloc\s*\(|free\s*\()\b/.test(code)) {
      scores.c = (scores.c || 0) + 4;
    }
    if (/\b(std::|cout|cin|vector<|template\s*<|namespace\s+\w+|nullptr)\b/.test(code)) {
      scores.cpp = (scores.cpp || 0) + 4;
    }

    // Find highest score
    let bestLang = 'plaintext';
    let bestScore = 0;
    for (const [lang, score] of Object.entries(scores)) {
      if (score > bestScore) {
        bestScore = score;
        bestLang = lang;
      }
    }

    // Require a minimum confidence
    return bestScore >= 3 ? bestLang : 'plaintext';
  }

  /**
   * Normalizes language identifier strings.
   */
  function normalizeLang(input) {
    if (!input) return 'plaintext';
    const map = {
      js: 'javascript', javascript: 'javascript', jsx: 'javascript',
      ts: 'typescript', typescript: 'typescript', tsx: 'typescript',
      py: 'python', python: 'python', python3: 'python',
      rb: 'ruby', ruby: 'ruby',
      rs: 'rust', rust: 'rust',
      go: 'go', golang: 'go',
      java: 'java',
      c: 'c', 'c++': 'cpp', cpp: 'cpp', cxx: 'cpp', cc: 'cpp', 'c#': 'csharp',
      html: 'html', xml: 'html', htm: 'html',
      css: 'css', scss: 'css', sass: 'css', less: 'css',
      sql: 'sql', mysql: 'sql', postgresql: 'sql', postgres: 'sql', sqlite: 'sql',
      json: 'json', jsonc: 'json',
      bash: 'bash', sh: 'bash', shell: 'bash', zsh: 'bash',
      md: 'markdown', markdown: 'markdown',
      yml: 'yaml', yaml: 'yaml',
      php: 'php',
      swift: 'swift',
      kotlin: 'kotlin', kt: 'kotlin',
    };
    return map[input.toLowerCase().trim()] || 'plaintext';
  }

  /**
   * Maps file extensions to languages.
   */
  function extFromLang(ext) {
    const map = {
      js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
      ts: 'typescript', tsx: 'typescript',
      py: 'python', pyw: 'python',
      java: 'java',
      go: 'go',
      rs: 'rust',
      c: 'c', h: 'c', cpp: 'cpp', cxx: 'cpp', cc: 'cpp', hpp: 'cpp',
      html: 'html', htm: 'html', xml: 'html',
      css: 'css', scss: 'css',
      sql: 'sql',
      json: 'json',
      sh: 'bash', bash: 'bash', zsh: 'bash',
      rb: 'ruby',
      php: 'php',
      swift: 'swift',
      kt: 'kotlin', kts: 'kotlin',
      md: 'markdown',
      yml: 'yaml', yaml: 'yaml',
    };
    return map[ext.toLowerCase()] || null;
  }

  /**
   * Checks if text looks like code rather than prose.
   */
  function looksLikeCode(text) {
    if (!text || text.trim().length < 10) return false;

    const codeIndicators = [
      /[{}\[\]();]/, // brackets and semicolons
      /\b(function|const|let|var|import|class|def|fn|pub|int|void|return)\b/,
      /[=!<>]=/, // comparison operators
      /\b\w+\.\w+\(/, // method calls
      /^\s*(#include|import|from|using|package)\b/m,
      /\b(if|else|for|while|switch|match)\s*[\({]/,
      /=>|->|::|\.\./, // arrow/scope operators
    ];

    let score = 0;
    for (const pattern of codeIndicators) {
      if (pattern.test(text)) score++;
    }
    return score >= 2;
  }

  // Listen for messages from the background service worker
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'getSelection') {
      const selection = window.getSelection();
      const selectedText = selection?.toString() || '';

      if (!selectedText.trim()) {
        sendResponse({ success: false, error: 'No text selected' });
        return;
      }

      const language = detectLanguage(selectedText, selection);
      const isCode = looksLikeCode(selectedText);

      sendResponse({
        success: true,
        data: {
          code: selectedText,
          language,
          isCode,
          sourceUrl: window.location.href,
          sourceTitle: document.title,
          timestamp: Date.now(),
        },
      });
    }
    return true; // keep message channel open for async response
  });
})();
