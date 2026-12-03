import DOMPurify from "dompurify";
import { marked } from "marked";

export type StudioDocument = {
  id: string;
  title: string;
  markdown: string;
  updatedAt: string;
};

export const STORAGE_KEY = "margin:documents:v1";
export const ACTIVE_KEY = "margin:active-document:v1";

export const starterMarkdown = `# A quieter way to write

Good writing begins with room to think. **Margin** keeps the tools out of the way so the words can take the lead.

## A small working agreement

- Start with one clear idea.
- Give the page enough *space* to breathe.
- Use structure when it makes the next step easier.

> “Simplicity boils down to two steps: identify the essential. Eliminate the rest.”
>
> — Leo Babauta

### A note on momentum

Write a rough first draft, then revise with intention. A short checklist can help:

1. Name the reader and the outcome.
2. Put the useful point near the top.
3. Remove anything that does not help.

\`\`\`ts
const draft = {
  idea: "keep it useful",
  status: "in progress",
};

export default draft;
\`\`\`

| Pass | Focus | Result |
| :--- | :--- | :--- |
| 01 | Shape | A readable outline |
| 02 | Refine | Clear, useful copy |

---

*A good draft is a conversation with the next version of itself.*
`;

export function createDocument(title = "Untitled document", markdown = "# Untitled document\n\nStart writing…") : StudioDocument {
  return { id: crypto.randomUUID(), title, markdown, updatedAt: new Date().toISOString() };
}

export function loadDocuments(): StudioDocument[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every(isStudioDocument)) return parsed;
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  const initial = [createDocument("A quieter way to write", starterMarkdown)];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function isStudioDocument(value: unknown): value is StudioDocument {
  return typeof value === "object" && value !== null && "id" in value && "title" in value && "markdown" in value && "updatedAt" in value &&
    typeof value.id === "string" && typeof value.title === "string" && typeof value.markdown === "string" && typeof value.updatedAt === "string";
}

export function renderMarkdown(source: string): string {
  const rawHtml = marked.parse(source, { gfm: true, breaks: false, async: false }) as string;
  return DOMPurify.sanitize(rawHtml, { USE_PROFILES: { html: true } });
}

export function exportHtml(document: StudioDocument): string {
  const safeBody = renderMarkdown(document.markdown);
  const safeTitle = document.title.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle}</title><style>body{font:16px/1.7 system-ui,sans-serif;max-width:760px;margin:56px auto;padding:0 24px;color:#252b29}h1,h2,h3{line-height:1.2}pre{padding:18px;overflow:auto;background:#f1f1ed;border-radius:10px}code{font-family:ui-monospace,monospace}blockquote{border-left:3px solid #6e8f7b;margin-left:0;padding-left:18px;color:#606b65}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left}</style></head><body><main>${safeBody}</main></body></html>`;
}

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}
