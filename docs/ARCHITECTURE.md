# Architecture

Margin is a client-side React application. CodeMirror owns the editable text surface; Markdown is parsed with Marked and sanitized with DOMPurify before the preview receives HTML. The same sanitized render is used in the standalone HTML export.

Documents are stored as a versioned JSON array in browser `localStorage`, keyed by a generated ID. Edits update React state immediately and are persisted after a short debounce. The selected document ID and appearance preference are stored separately.

There is no server, account, sync, or remote API. This keeps the project simple to run and private by default, with Markdown file import and export as the portability path.
