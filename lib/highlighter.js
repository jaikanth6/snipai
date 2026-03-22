/**
 * SnipAI Lightweight Syntax Highlighter
 * Regex-based syntax highlighting for common programming languages.
 * No dependencies. Returns HTML with span classes for styling.
 */

const LANGUAGE_DEFINITIONS = {
  javascript: {
    keywords: /\b(async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|from|function|if|import|in|instanceof|let|new|of|return|static|super|switch|this|throw|try|typeof|var|void|while|with|yield|true|false|null|undefined|NaN|Infinity)\b/g,
    strings: /(["'`])(?:(?!\1|\\).|\\.)*?\1/g,
    comments: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
    numbers: /\b(\d+\.?\d*(?:[eE][+-]?\d+)?|0[xX][\da-fA-F]+|0[bB][01]+|0[oO][0-7]+)\b/g,
    functions: /\b([a-zA-Z_$][\w$]*)\s*(?=\()/g,
    operators: /(===|!==|==|!=|<=|>=|=>|&&|\|\||\?\?|\.{3}|\+\+|--|[+\-*/%&|^~!<>]=?|\?|:)/g,
  },
  typescript: {
    keywords: /\b(abstract|as|async|await|break|case|catch|class|const|continue|debugger|declare|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|instanceof|interface|is|keyof|let|module|namespace|new|of|override|private|protected|public|readonly|return|satisfies|set|static|super|switch|this|throw|try|type|typeof|var|void|while|with|yield|true|false|null|undefined|NaN|Infinity|unknown|never|any|string|number|boolean|object|symbol|bigint)\b/g,
    strings: /(["'`])(?:(?!\1|\\).|\\.)*?\1/g,
    comments: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
    numbers: /\b(\d+\.?\d*(?:[eE][+-]?\d+)?|0[xX][\da-fA-F]+|0[bB][01]+|0[oO][0-7]+)\b/g,
    functions: /\b([a-zA-Z_$][\w$]*)\s*(?=\(|<[\w,\s]+>\s*\()/g,
    operators: /(===|!==|==|!=|<=|>=|=>|&&|\|\||\?\?|\.{3}|\+\+|--|[+\-*/%&|^~!<>]=?|\?|:)/g,
  },
  python: {
    keywords: /\b(and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|True|False|None|self|cls)\b/g,
    strings: /("""[\s\S]*?"""|'''[\s\S]*?'''|f"(?:[^"\\]|\\.)*"|f'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g,
    comments: /(#[^\n]*)/g,
    numbers: /\b(\d+\.?\d*(?:[eE][+-]?\d+)?|0[xX][\da-fA-F]+|0[bB][01]+|0[oO][0-7]+)\b/g,
    functions: /\b([a-zA-Z_]\w*)\s*(?=\()/g,
    operators: /(==|!=|<=|>=|\*\*|\/\/|->|:=|[+\-*/%&|^~!<>=]=?)/g,
    decorators: /(@[\w.]+)/g,
  },
  java: {
    keywords: /\b(abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|goto|if|implements|import|instanceof|int|interface|long|native|new|package|private|protected|public|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|try|var|void|volatile|while|true|false|null)\b/g,
    strings: /(["'])(?:(?!\1|\\).|\\.)*?\1/g,
    comments: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
    numbers: /\b(\d+\.?\d*(?:[eE][+-]?\d+)?[fFdDlL]?|0[xX][\da-fA-F]+[lL]?|0[bB][01]+[lL]?)\b/g,
    functions: /\b([a-zA-Z_]\w*)\s*(?=\()/g,
    operators: /(==|!=|<=|>=|&&|\|\||instanceof|\+\+|--|[+\-*/%&|^~!<>]=?|\?|:)/g,
    annotations: /(@[\w.]+)/g,
  },
  go: {
    keywords: /\b(break|case|chan|const|continue|default|defer|else|fallthrough|for|func|go|goto|if|import|interface|map|package|range|return|select|struct|switch|type|var|true|false|nil|iota|string|int|int8|int16|int32|int64|uint|uint8|uint16|uint32|uint64|float32|float64|complex64|complex128|bool|byte|rune|error|any)\b/g,
    strings: /(`[^`]*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g,
    comments: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
    numbers: /\b(\d+\.?\d*(?:[eE][+-]?\d+)?|0[xX][\da-fA-F]+|0[bB][01]+|0[oO][0-7]+)\b/g,
    functions: /\b([a-zA-Z_]\w*)\s*(?=\()/g,
    operators: /(==|!=|<=|>=|&&|\|\||:=|<-|\+\+|--|[+\-*/%&|^~!<>]=?)/g,
  },
  rust: {
    keywords: /\b(as|async|await|break|const|continue|crate|dyn|else|enum|extern|false|fn|for|if|impl|in|let|loop|match|mod|move|mut|pub|ref|return|self|Self|static|struct|super|trait|true|type|union|unsafe|use|where|while|abstract|become|box|do|final|macro|override|priv|try|typeof|unsized|virtual|yield|i8|i16|i32|i64|i128|u8|u16|u32|u64|u128|f32|f64|bool|char|str|String|Vec|Option|Result|Some|None|Ok|Err|Box|Rc|Arc|usize|isize)\b/g,
    strings: /(r#*"[\s\S]*?"#*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g,
    comments: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
    numbers: /\b(\d[\d_]*\.?[\d_]*(?:[eE][+-]?[\d_]+)?(?:f32|f64|i8|i16|i32|i64|i128|u8|u16|u32|u64|u128|usize|isize)?|0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+)\b/g,
    functions: /\b([a-zA-Z_]\w*)\s*(?=\(|::<)/g,
    operators: /(==|!=|<=|>=|=>|&&|\|\||\.{2,3}|[+\-*/%&|^~!<>]=?|\?|::)/g,
    macros: /\b([a-zA-Z_]\w*!)/g,
  },
  c: {
    keywords: /\b(auto|break|case|char|const|continue|default|do|double|else|enum|extern|float|for|goto|if|inline|int|long|register|restrict|return|short|signed|sizeof|static|struct|switch|typedef|typeof|union|unsigned|void|volatile|while|_Bool|_Complex|_Imaginary|NULL|true|false|size_t|int8_t|int16_t|int32_t|int64_t|uint8_t|uint16_t|uint32_t|uint64_t)\b/g,
    strings: /(["'])(?:(?!\1|\\).|\\.)*?\1/g,
    comments: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
    numbers: /\b(\d+\.?\d*(?:[eE][+-]?\d+)?[fFlLuU]*|0[xX][\da-fA-F]+[lLuU]*|0[bB][01]+[lLuU]*)\b/g,
    functions: /\b([a-zA-Z_]\w*)\s*(?=\()/g,
    operators: /(==|!=|<=|>=|&&|\|\||\+\+|--|->|[+\-*/%&|^~!<>]=?|\?|:)/g,
    preprocessor: /(^|\n)\s*(#\s*\w+[^\n]*)/g,
  },
  html: {
    tags: /(<\/?[\w-]+|\/?>)/g,
    attributes: /\s([\w-]+)(?==)/g,
    strings: /(["'])(?:(?!\1|\\).|\\.)*?\1/g,
    comments: /(<!--[\s\S]*?-->)/g,
    entities: /(&[\w#]+;)/g,
  },
  css: {
    keywords: /(@[\w-]+|!important)\b/g,
    selectors: /(^|\n|;|\{)\s*([.#]?[\w-]+(?:\s*[>+~]\s*[.#]?[\w-]+)*)\s*(?=\{)/g,
    properties: /([\w-]+)\s*(?=:)/g,
    strings: /(["'])(?:(?!\1|\\).|\\.)*?\1/g,
    comments: /(\/\*[\s\S]*?\*\/)/g,
    numbers: /\b(\d+\.?\d*(?:px|em|rem|%|vh|vw|vmin|vmax|fr|deg|rad|s|ms)?)\b/g,
    colors: /(#[\da-fA-F]{3,8})\b/g,
    functions: /\b([\w-]+)\s*(?=\()/g,
  },
  sql: {
    keywords: /\b(SELECT|FROM|WHERE|INSERT|INTO|UPDATE|SET|DELETE|CREATE|DROP|ALTER|TABLE|INDEX|VIEW|JOIN|INNER|OUTER|LEFT|RIGHT|CROSS|ON|AND|OR|NOT|IN|EXISTS|BETWEEN|LIKE|IS|NULL|AS|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|UNION|ALL|DISTINCT|CASE|WHEN|THEN|ELSE|END|COUNT|SUM|AVG|MIN|MAX|PRIMARY|KEY|FOREIGN|REFERENCES|UNIQUE|CHECK|DEFAULT|VALUES|CONSTRAINT|ADD|COLUMN|DATABASE|GRANT|REVOKE|COMMIT|ROLLBACK|TRANSACTION|BEGIN|DECLARE|CURSOR|FETCH|TRIGGER|PROCEDURE|FUNCTION|RETURNS|IF|WHILE|LOOP|INT|INTEGER|VARCHAR|TEXT|BOOLEAN|DATE|TIMESTAMP|FLOAT|DECIMAL|SERIAL|BIGINT|SMALLINT|WITH|RECURSIVE|OVER|PARTITION|ROW_NUMBER|RANK|DENSE_RANK|ASC|DESC|NULLS|FIRST|LAST|CASCADE|RESTRICT|TRUNCATE|EXPLAIN|ANALYZE|VACUUM|COALESCE|CAST|CONVERT)\b/gi,
    strings: /('(?:[^'\\]|\\.)*')/g,
    comments: /(--[^\n]*|\/\*[\s\S]*?\*\/)/g,
    numbers: /\b(\d+\.?\d*)\b/g,
    operators: /(!=|<>|<=|>=|::|[+\-*/%=<>])/g,
  },
  json: {
    strings: /("(?:[^"\\]|\\.)*")\s*(?=:)/g,
    values: /:\s*("(?:[^"\\]|\\.)*")/g,
    numbers: /:\s*(-?\d+\.?\d*(?:[eE][+-]?\d+)?)/g,
    keywords: /\b(true|false|null)\b/g,
  },
  bash: {
    keywords: /\b(if|then|else|elif|fi|for|while|do|done|case|esac|in|function|return|exit|break|continue|local|export|readonly|declare|typeset|unset|shift|source|alias|unalias|set|eval|exec|trap|wait|select|until|coproc|time|true|false)\b/g,
    strings: /("(?:[^"\\]|\\.)*"|'[^']*'|\$'(?:[^'\\]|\\.)*')/g,
    comments: /(#[^\n]*)/g,
    numbers: /\b(\d+)\b/g,
    variables: /(\$\{?[\w@#?$!*-]+\}?)/g,
    operators: /(&&|\|\||;;|[|&;><]=?|>>|<<)/g,
    builtins: /\b(echo|printf|read|cd|pwd|ls|mkdir|rmdir|rm|cp|mv|cat|grep|sed|awk|find|sort|uniq|wc|head|tail|cut|tr|tee|xargs|chmod|chown|curl|wget|tar|gzip|gunzip|zip|unzip|ssh|scp|git|docker|npm|yarn|pip|apt|yum|brew|sudo|su)\b/g,
  },
};

// Alias cpp to c
LANGUAGE_DEFINITIONS.cpp = LANGUAGE_DEFINITIONS.c;
LANGUAGE_DEFINITIONS.js = LANGUAGE_DEFINITIONS.javascript;
LANGUAGE_DEFINITIONS.ts = LANGUAGE_DEFINITIONS.typescript;
LANGUAGE_DEFINITIONS.py = LANGUAGE_DEFINITIONS.python;
LANGUAGE_DEFINITIONS.sh = LANGUAGE_DEFINITIONS.bash;
LANGUAGE_DEFINITIONS.shell = LANGUAGE_DEFINITIONS.bash;
LANGUAGE_DEFINITIONS.jsx = LANGUAGE_DEFINITIONS.javascript;
LANGUAGE_DEFINITIONS.tsx = LANGUAGE_DEFINITIONS.typescript;

/**
 * Escapes HTML special characters.
 */
function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Highlights code using regex-based tokenization.
 * Returns HTML string with span-wrapped tokens.
 *
 * @param {string} code - The raw source code to highlight
 * @param {string} language - The language identifier
 * @returns {string} HTML with syntax highlighting spans
 */
function highlight(code, language) {
  if (!code) return '';

  const lang = (language || 'plaintext').toLowerCase().trim();
  const def = LANGUAGE_DEFINITIONS[lang];

  if (!def) {
    return escapeHtml(code);
  }

  // Tokenize: find all matches, sort by position, handle overlaps
  const tokens = [];

  const tokenTypeMap = {
    keywords: 'hl-keyword',
    strings: 'hl-string',
    values: 'hl-string',
    comments: 'hl-comment',
    numbers: 'hl-number',
    functions: 'hl-function',
    operators: 'hl-operator',
    tags: 'hl-tag',
    attributes: 'hl-attribute',
    decorators: 'hl-decorator',
    annotations: 'hl-decorator',
    variables: 'hl-variable',
    preprocessor: 'hl-preprocessor',
    macros: 'hl-function',
    builtins: 'hl-builtin',
    selectors: 'hl-tag',
    properties: 'hl-attribute',
    colors: 'hl-number',
    entities: 'hl-keyword',
  };

  // Priority: comments > strings > keywords > rest
  const priority = {
    comments: 0,
    strings: 1,
    values: 1,
    preprocessor: 2,
    decorators: 3,
    annotations: 3,
    macros: 3,
    keywords: 4,
    builtins: 4,
    functions: 5,
    numbers: 6,
    variables: 6,
    tags: 4,
    attributes: 5,
    operators: 7,
    selectors: 4,
    properties: 5,
    colors: 6,
    entities: 6,
  };

  for (const [type, regex] of Object.entries(def)) {
    const re = new RegExp(regex.source, regex.flags);
    let match;
    while ((match = re.exec(code)) !== null) {
      // Use the last captured group, or the full match
      let text = match[0];
      let start = match.index;

      // For patterns with capture groups, use the most meaningful one
      if (match.length > 1) {
        // Find the last non-undefined captured group
        for (let i = match.length - 1; i >= 1; i--) {
          if (match[i] !== undefined) {
            text = match[i];
            start = match.index + match[0].indexOf(text);
            break;
          }
        }
      }

      if (text.length === 0) continue;

      tokens.push({
        start,
        end: start + text.length,
        text,
        type: tokenTypeMap[type] || 'hl-keyword',
        priority: priority[type] ?? 10,
      });
    }
  }

  // Sort by position, then by priority (lower = higher priority)
  tokens.sort((a, b) => a.start - b.start || a.priority - b.priority);

  // Remove overlapping tokens (keep higher priority)
  const filtered = [];
  let lastEnd = 0;
  for (const token of tokens) {
    if (token.start >= lastEnd) {
      filtered.push(token);
      lastEnd = token.end;
    } else if (token.priority < (filtered[filtered.length - 1]?.priority ?? 10) && token.start >= (filtered[filtered.length - 1]?.start ?? 0)) {
      // If this token has higher priority and starts at/after the last token, replace
      // (only if they significantly overlap — skip for now to keep it simple)
    }
  }

  // Build HTML
  let result = '';
  let pos = 0;
  for (const token of filtered) {
    if (token.start > pos) {
      result += escapeHtml(code.slice(pos, token.start));
    }
    result += `<span class="${token.type}">${escapeHtml(token.text)}</span>`;
    pos = token.end;
  }
  if (pos < code.length) {
    result += escapeHtml(code.slice(pos));
  }

  return result;
}

/**
 * Returns a display-friendly language name.
 */
function getLanguageDisplayName(lang) {
  const names = {
    javascript: 'JavaScript',
    typescript: 'TypeScript',
    python: 'Python',
    html: 'HTML',
    css: 'CSS',
    sql: 'SQL',
    json: 'JSON',
    bash: 'Bash',
    shell: 'Shell',
    java: 'Java',
    go: 'Go',
    rust: 'Rust',
    c: 'C',
    cpp: 'C++',
    jsx: 'JSX',
    tsx: 'TSX',
    js: 'JavaScript',
    ts: 'TypeScript',
    py: 'Python',
    sh: 'Bash',
    plaintext: 'Plain Text',
  };
  return names[lang?.toLowerCase()] || lang || 'Plain Text';
}

/**
 * Returns CSS color for a language badge.
 */
function getLanguageColor(lang) {
  const colors = {
    javascript: '#f7df1e',
    typescript: '#3178c6',
    python: '#3572A5',
    html: '#e34c26',
    css: '#1572B6',
    sql: '#e38c00',
    json: '#292929',
    bash: '#4EAA25',
    java: '#b07219',
    go: '#00ADD8',
    rust: '#dea584',
    c: '#555555',
    cpp: '#f34b7d',
    plaintext: '#666666',
  };
  const key = lang?.toLowerCase();
  return colors[key] || colors[LANGUAGE_DEFINITIONS[key] ? key : 'plaintext'] || '#666666';
}

// Export for use in other scripts
if (typeof globalThis !== 'undefined') {
  globalThis.SnipAIHighlighter = { highlight, getLanguageDisplayName, getLanguageColor, escapeHtml };
}
