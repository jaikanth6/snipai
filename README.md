# SnipAI

A developer-focused code snippet manager Chrome extension with AI-powered auto-tagging, syntax highlighting, and one-click save from any webpage.

## Why SnipAI?

Developers constantly find useful code snippets across Stack Overflow, GitHub, blog posts, and documentation. SnipAI makes it effortless to capture, organize, and retrieve those snippets without leaving the browser. The optional AI integration automatically generates titles, tags, and descriptions so you can find what you need later.

## Features

- **Right-click to save** — Select code on any webpage, right-click, and save to SnipAI
- **Auto language detection** — Detects programming language from page context and code patterns
- **Syntax highlighting** — Built-in lightweight highlighter for 12+ languages (no external dependencies)
- **AI auto-tagging** — Optional AI-powered title, tag, and description generation via any OpenAI-compatible API
- **Search and filter** — Full-text search across code, titles, tags, and notes with language filtering
- **One-click copy** — Copy any snippet to clipboard instantly
- **Edit and organize** — Add titles, tags, and notes to any snippet
- **Import/Export** — Full JSON import/export for backup and portability
- **Duplicate detection** — Warns before saving duplicate snippets
- **Keyboard shortcuts** — `/` to search, `Esc` to navigate back, `Ctrl+C` to copy, `Ctrl+N` for new snippet
- **Dark theme** — VS Code-inspired dark UI optimized for reading code
- **Zero build step** — Pure vanilla JS/CSS, load directly in Chrome
- **Works without AI** — AI features are entirely optional; manual tagging works great

## Screenshots

> *Screenshots coming soon*

![Popup View](screenshots/popup.png)
![Detail View](screenshots/detail.png)
![Context Menu](screenshots/context-menu.png)
![Options Page](screenshots/options.png)

## Installation

### From Source (Developer Mode)

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top right)
4. Click **Load unpacked** and select the `snipai/` directory
5. The SnipAI icon will appear in your extensions toolbar

### Pin the Extension

Click the puzzle piece icon in Chrome's toolbar and pin SnipAI for quick access.

## Usage

### Saving Snippets

1. **Select code** on any webpage (Stack Overflow, GitHub, blog posts, documentation, etc.)
2. **Right-click** the selection
3. Click **"Save to SnipAI"**
4. A notification confirms the save with the detected language

### Managing Snippets

- Click the SnipAI icon to open the popup
- **Search** snippets by typing in the search bar (or press `/`)
- **Filter** by language using the dropdown
- **Click a snippet card** to expand and view the full code with syntax highlighting
- **Click tags** to filter by that tag
- **Copy** code with the copy button or `Ctrl+C`
- **Edit** title, tags, language, notes, and code
- **Delete** snippets with confirmation
- **Open source URL** to revisit where you found the snippet

### Creating Snippets Manually

1. Click **"+ New"** in the popup header (or press `Ctrl+N`)
2. Fill in the title, language, tags, and code
3. Click **Save**

### Import/Export

- **Export**: Click "Export" in the popup footer to download all snippets as JSON
- **Import**: Click "Import" and select a SnipAI JSON file

## AI Configuration (Optional)

SnipAI can automatically generate titles, tags, and descriptions using any OpenAI-compatible API.

### Setup

1. Click the gear icon in the popup footer (or right-click the extension icon and select "Options")
2. Enable **AI auto-tagging**
3. Enter your **API key**
4. Configure the **API base URL** (defaults to OpenRouter)
5. Set your preferred **model**
6. Click **Test Connection** to verify

### Supported Providers

| Provider | Base URL | Example Model |
|----------|----------|---------------|
| OpenRouter | `https://openrouter.ai/api/v1` | `anthropic/claude-3.5-haiku` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Ollama | `http://localhost:11434/v1` | `llama3.1` |
| LM Studio | `http://localhost:1234/v1` | `loaded-model` |
| Any OpenAI-compatible | Your URL | Your model |

### How It Works

When AI is enabled, after saving a snippet via right-click, SnipAI sends the code to the configured API to get:
- A concise, descriptive title
- 3-5 relevant tags
- A one-line description

AI-generated tags are marked with a dot indicator so you can tell them apart from manual tags.

## Supported Languages

Syntax highlighting and detection for:

JavaScript, TypeScript, Python, HTML, CSS, SQL, JSON, Bash/Shell, Java, Go, Rust, C/C++

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `/` | Focus search bar |
| `Escape` | Go back / close view |
| `Ctrl+C` / `Cmd+C` | Copy code in detail view |
| `Ctrl+N` / `Cmd+N` | New snippet |
| `Ctrl+Enter` / `Cmd+Enter` | Save in edit mode |
| `Ctrl+Shift+S` / `Cmd+Shift+S` | Open SnipAI popup |

## Tech Stack

- **Manifest V3** Chrome Extension
- **Vanilla JavaScript** — no frameworks, no build step
- **IndexedDB** — local storage for unlimited snippets
- **Custom syntax highlighter** — lightweight regex-based, no external libraries
- **OpenAI-compatible API** — for optional AI features
- **SVG icons** — crisp at any size

## Data Privacy

- All snippets are stored **locally** in your browser's IndexedDB
- Your API key is stored in Chrome's sync storage (encrypted by Chrome)
- No data is sent anywhere unless you enable AI auto-tagging
- When AI is enabled, only the snippet code is sent to the configured API endpoint

## Development

No build step required. Edit the source files and reload the extension in Chrome.

```bash
# Clone the repo
git clone https://github.com/jaikanth6/snipai.git

# Load in Chrome
# 1. Go to chrome://extensions/
# 2. Enable Developer mode
# 3. Click "Load unpacked"
# 4. Select the snipai/ directory
```

To test changes, click the refresh icon on the extension card in `chrome://extensions/`.

## License

MIT License. See [LICENSE](LICENSE) for details.
