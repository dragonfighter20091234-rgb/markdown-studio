# Margin — Markdown Studio

A calm, local-first writing space for Markdown. Draft in a syntax-aware editor, see a safe live preview beside it, and keep documents in your browser without an account or backend.

![Margin Markdown Studio](docs/screenshots/markdown-studio-workspace.png)

## Features

- Split-screen editing with a live rendered preview and responsive single-pane layout.
- CodeMirror Markdown syntax highlighting, line numbers, folding, and active-line focus.
- Multiple local documents with create, search, rename, duplicate, delete, and Markdown import.
- Autosave to browser `localStorage` with a visible save state.
- Export as a portable `.md` file or standalone `.html` page.
- HTML preview and export are sanitized to remove scripts and unsafe attributes.
- Keyboard shortcuts for new, save, export, search, and help.
- Light and dark appearance modes.

## Technology

React, TypeScript, CodeMirror, Tailwind CSS 4, Vite, Marked, DOMPurify, Vitest.

## Run locally

Requirements: Node.js 20.19+.

```sh
npm ci
npm run dev
```

Open <http://localhost:5173>. Documents stay in this browser profile. Export a Markdown file to carry it to another device. No account, server, or API key is needed.

## Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| New document | `⌘ N` / `Ctrl N` |
| Save now | `⌘ S` / `Ctrl S` |
| Export Markdown | `⇧ ⌘ E` / `Ctrl Shift E` |
| Find documents | `/` |
| Show shortcuts | `?` |

## Verification

```sh
npm test
npm run lint
npm run build
```

GitHub Actions runs tests, lint, and the production build for pushes and pull requests.

## Structure

```text
src/App.tsx        Editor workspace and document actions
src/model.ts       Storage, safe rendering, HTML export, word count
src/model.test.ts  Rendering, sanitization, export, and count checks
docs/              Architecture notes and UI screenshots
```

## Contributing

Pull requests are welcome. Keep the browser-only storage model clear, preserve safe HTML rendering, and add tests for document or export behavior. Please run the verification commands before submitting a change.

## License

MIT. See [LICENSE](LICENSE).

