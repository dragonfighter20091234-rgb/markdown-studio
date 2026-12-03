import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
const CodeMirror = lazy(() => import("@uiw/react-codemirror"));
import { markdown } from "@codemirror/lang-markdown";
import { ArrowDownToLine, ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Command, Copy, FileText, Keyboard, Moon, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings2, Sparkles, Sun, Trash2, Upload, X } from "lucide-react";
import { ACTIVE_KEY, createDocument, exportHtml, loadDocuments, renderMarkdown, wordCount, type StudioDocument } from "./model";

const relativeTime = (date: string) => {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60_000));
  return minutes < 1 ? "Just now" : minutes < 60 ? `${minutes} min ago` : `${Math.floor(minutes / 60)} hr ago`;
};

export default function App() {
  const [documents, setDocuments] = useState<StudioDocument[]>(() => loadDocuments());
  const [activeId, setActiveId] = useState(() => localStorage.getItem(ACTIVE_KEY) ?? "");
  const [query, setQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [dark, setDark] = useState(() => localStorage.getItem("margin:theme") === "dark");
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [notice, setNotice] = useState("");
  const [showShortcuts, setShowShortcuts] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const active = documents.find((document) => document.id === activeId) ?? documents[0];
  const filtered = useMemo(() => documents.filter((document) => document.title.toLowerCase().includes(query.toLowerCase())), [documents, query]);
  const extensions = useMemo(() => [markdown()], []);
  const wordTotal = active ? wordCount(active.markdown) : 0;
  const readingMinutes = Math.max(1, Math.ceil(wordTotal / 220));
  const keyboardActions = useRef({ newDocument, saveNow, download, active });
  keyboardActions.current = { newDocument, saveNow, download, active };

  useEffect(() => {
    if (!active && documents.length) setActiveId(documents[0].id);
    if (active) localStorage.setItem(ACTIVE_KEY, active.id);
  }, [active, documents]);

  useEffect(() => {
    setSaveStatus("Saving…");
    const timer = window.setTimeout(() => {
      localStorage.setItem("margin:documents:v1", JSON.stringify(documents));
      setSaveStatus("Saved");
    }, 420);
    return () => window.clearTimeout(timer);
  }, [documents]);

  useEffect(() => {
    localStorage.setItem("margin:theme", dark ? "dark" : "light");
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const actions = keyboardActions.current;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "n") { event.preventDefault(); actions.newDocument(); }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") { event.preventDefault(); actions.saveNow(); }
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "e") { event.preventDefault(); if (actions.active) actions.download("markdown"); }
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !(event.target instanceof HTMLInputElement)) { event.preventDefault(); searchRef.current?.focus(); }
      if (event.key === "?" && !(event.target instanceof HTMLInputElement)) setShowShortcuts(true);
      if (event.key === "Escape") { setExportOpen(false); setMoreOpen(false); setShowShortcuts(false); setDeleteTarget(null); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [active, documents]);

  function updateActive(patch: Partial<StudioDocument>) {
    if (!active) return;
    setDocuments((current) => current.map((item) => item.id === active.id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item));
  }

  function saveNow() {
    localStorage.setItem("margin:documents:v1", JSON.stringify(documents));
    setSaveStatus("Saved");
    notify("All changes saved");
  }

  function newDocument() {
    const doc = createDocument("Untitled document", `# Untitled document

Start with a thought…
`);
    setDocuments((items) => [doc, ...items]);
    setActiveId(doc.id);
    setQuery("");
    notify("New document created");
  }

  function duplicateDocument() {
    if (!active) return;
    const duplicate = createDocument(`${active.title} copy`, active.markdown);
    setDocuments((items) => [duplicate, ...items]);
    setActiveId(duplicate.id);
    setMoreOpen(false);
    notify("Document duplicated");
  }

  function deleteDocument(id: string) {
    const remaining = documents.filter((item) => item.id !== id);
    if (remaining.length === 0) {
      const fallback = createDocument();
      setDocuments([fallback]);
      setActiveId(fallback.id);
    } else {
      setDocuments(remaining);
      if (id === activeId) setActiveId(remaining[0].id);
    }
    setDeleteTarget(null);
    setMoreOpen(false);
    notify("Document deleted");
  }

  function download(format: "markdown" | "html") {
    if (!active) return;
    const safeName = active.title.trim().replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "document";
    const blob = new Blob([format === "markdown" ? active.markdown : exportHtml(active)], { type: format === "markdown" ? "text/markdown;charset=utf-8" : "text/html;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${safeName}.${format === "markdown" ? "md" : "html"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    setExportOpen(false);
    notify(`Exported ${format === "markdown" ? "Markdown" : "HTML"}`);
  }

  function importFile(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const markdownText = String(reader.result ?? "");
      const title = file.name.replace(/\.(md|markdown|txt)$/i, "").replace(/[-_]/g, " ") || "Imported document";
      const imported = createDocument(title, markdownText);
      setDocuments((items) => [imported, ...items]);
      setActiveId(imported.id);
      notify("Markdown file imported");
    };
    reader.readAsText(file);
  }

  function notify(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2400);
  }

  if (!active) return null;

  return (
    <div className="studio-shell">
      {sidebarOpen && <aside className="sidebar">
        <div className="brand-row"><a className="brand" href="#home" aria-label="Margin Markdown Studio home"><span className="brand-mark"><span /></span><span>margin<span className="brand-dot">.</span></span></a><button className="icon-button quiet" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)}><PanelLeftClose size={17} /></button></div>
        <div className="workspace-label"><span>WORKSPACE</span><button className="icon-button quiet" aria-label="Workspace options" onClick={() => setShowShortcuts(true)}><Settings2 size={15} /></button></div>
        <button className="workspace-card" onClick={() => setQuery("")}><span className="workspace-icon"><BookOpen size={16} /></span><span><b>Personal space</b><small>Local library · {documents.length} docs</small></span><ChevronDown size={14} /></button>
        <div className="library-heading"><span>YOUR DOCUMENTS</span><button className="icon-button quiet" aria-label="New document" onClick={newDocument}><Plus size={16} /></button></div>
        <label className="library-search"><Search size={15} /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a document" aria-label="Find a document" /><kbd>/</kbd></label>
        <div className="document-list">
          <div className="list-label">RECENT</div>
          {filtered.length === 0 && <p className="no-documents">No documents match that search.</p>}
          {filtered.map((item) => <button key={item.id} className={`document-item ${item.id === active.id ? "selected" : ""}`} onClick={() => setActiveId(item.id)}><FileText size={16} /><span><b>{item.title || "Untitled document"}</b><small>{relativeTime(item.updatedAt)}</small></span></button>)}
        </div>
        <div className="sidebar-footer"><div className="storage-note"><span className="status-dot" /><span><b>Stored on this device</b><small>Your drafts stay in this browser</small></span></div><button className="theme-row" onClick={() => setDark(!dark)}>{dark ? <Sun size={16} /> : <Moon size={16} />}<span>{dark ? "Light appearance" : "Dark appearance"}</span><kbd>⌘ J</kbd></button></div>
      </aside>}

      <main className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">{!sidebarOpen && <button className="icon-button" aria-label="Open sidebar" onClick={() => setSidebarOpen(true)}><PanelLeftOpen size={17} /></button>}<span className="crumb-muted">WORKSPACE</span><span className="crumb-slash">/</span><span>Writing desk</span><ChevronDown size={13} className="crumb-chevron" /></div>
          <div className="top-actions"><span className="save-indicator"><span className={`status-dot ${saveStatus !== "Saved" ? "saving" : ""}`} />{saveStatus}</span><button className="icon-button top-shortcut" aria-label="Keyboard shortcuts" onClick={() => setShowShortcuts(true)}><Keyboard size={17} /></button><button className="icon-button" aria-label="Toggle theme" onClick={() => setDark(!dark)}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button><span className="avatar">AM</span></div>
        </header>

        <div className="document-toolbar">
          <div className="title-and-save"><div className="doc-icon"><FileText size={17} /></div><input className="title-input" aria-label="Document title" value={active.title} onChange={(event) => updateActive({ title: event.target.value })} onFocus={(event) => event.currentTarget.select()} /><span className="saved-time"><Check size={13} /> {saveStatus === "Saved" ? "Saved locally" : "Saving"}</span></div>
          <div className="toolbar-actions"><button className="outline-button" onClick={() => importRef.current?.click()}><Upload size={15} /><span>Import</span></button><input ref={importRef} className="visually-hidden" type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" onChange={(event) => { importFile(event.target.files?.[0]); event.currentTarget.value = ""; }} /><div className="menu-anchor"><button className="primary-button" onClick={() => { setExportOpen(!exportOpen); setMoreOpen(false); }}><ArrowDownToLine size={15} /> Export <ChevronDown size={14} /></button>{exportOpen && <div className="popover export-menu"><button onClick={() => download("markdown")}><FileText size={16} /><span><b>Markdown</b><small>Portable .md file</small></span><kbd>⇧⌘E</kbd></button><button onClick={() => download("html")}><BookOpen size={16} /><span><b>HTML document</b><small>Standalone web page</small></span></button></div>}</div><div className="menu-anchor"><button className="icon-button outline-icon" aria-label="More document actions" onClick={() => { setMoreOpen(!moreOpen); setExportOpen(false); }}><MoreHorizontal size={18} /></button>{moreOpen && <div className="popover more-menu"><button onClick={duplicateDocument}><Copy size={15} /> Duplicate document</button><button className="danger-action" onClick={() => { setDeleteTarget(active.id); setMoreOpen(false); }}><Trash2 size={15} /> Delete document</button></div>}</div></div>
        </div>

        <div className={`editor-toolbar ${previewOpen ? "" : "preview-hidden"}`}><div className="mode-label"><span className="mode-pill active"><span className="mode-dot" /> MARKDOWN</span><span className="toolbar-divider" /><span className="hint-label">EDIT · PREVIEW</span></div><div className="editor-controls"><span className="autosave-hint">{relativeTime(active.updatedAt)}</span><button className="view-button" onClick={() => setPreviewOpen(!previewOpen)}><span>{previewOpen ? "Hide preview" : "Show preview"}</span>{previewOpen ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}</button></div></div>

        <section className={`workspace ${previewOpen ? "split-view" : "edit-view"}`} aria-label="Markdown editor and live preview">
          <div className="editor-pane"><div className="pane-topline"><span>EDITOR</span><span>.MD</span></div><div className="code-editor"><Suspense fallback={<div className="editor-loading">Opening editor…</div>}><CodeMirror value={active.markdown} height="100%" extensions={extensions} onChange={(value) => updateActive({ markdown: value })} basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true, highlightSelectionMatches: true }} aria-label="Markdown source editor" /></Suspense></div><div className="pane-footer"><span><Command size={12} /> S to save</span><span>{active.markdown.length.toLocaleString()} characters</span></div></div>
          {previewOpen && <div className="preview-pane"><div className="pane-topline"><span>LIVE PREVIEW</span><span><span className="preview-live-dot" /> UP TO DATE</span></div><article className="preview-content" dangerouslySetInnerHTML={{ __html: renderMarkdown(active.markdown) }} /><div className="preview-footer"><span><Sparkles size={13} /> A clear page starts with a clear thought.</span><button onClick={() => setShowShortcuts(true)}>Shortcuts <kbd>?</kbd></button></div></div>}
        </section>

        <footer className="statusbar"><div className="status-left"><span><b>{wordTotal.toLocaleString()}</b> words</span><span className="status-sep">·</span><span>{active.markdown.length.toLocaleString()} characters</span><span className="status-sep">·</span><span>{readingMinutes} min read</span></div><div className="status-right"><span className="markdown-type">Markdown</span><span className="status-sep">·</span><span><span className="status-dot" /> Autosave on</span></div></footer>
      </main>

      {notice && <div className="toast"><span className="toast-check"><Check size={14} /></span>{notice}</div>}
      {showShortcuts && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowShortcuts(false); }}><section className="dialog shortcuts-dialog" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title"><div className="dialog-head"><div><span className="eyebrow">QUICK REFERENCE</span><h2 id="shortcuts-title">Keyboard shortcuts</h2></div><button className="icon-button" aria-label="Close shortcuts" onClick={() => setShowShortcuts(false)}><X size={17} /></button></div><div className="shortcut-list"><div><span>New document</span><kbd>⌘ N</kbd></div><div><span>Save now</span><kbd>⌘ S</kbd></div><div><span>Export Markdown</span><kbd>⇧ ⌘ E</kbd></div><div><span>Find documents</span><kbd>/</kbd></div><div><span>Close menu or dialog</span><kbd>Esc</kbd></div></div><div className="dialog-footer"><span>Shortcuts use ⌘ on Mac and Ctrl on Windows.</span><button className="primary-button" onClick={() => setShowShortcuts(false)}>Got it</button></div></section></div>}
      {deleteTarget && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null); }}><section className="dialog confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-title"><div className="dialog-head"><div><span className="eyebrow">DOCUMENT MANAGEMENT</span><h2 id="delete-title">Delete this document?</h2></div><button className="icon-button" aria-label="Close dialog" onClick={() => setDeleteTarget(null)}><X size={17} /></button></div><p>“{documents.find((item) => item.id === deleteTarget)?.title}” will be removed from this browser's local library.</p><div className="dialog-footer"><button className="outline-button" onClick={() => setDeleteTarget(null)}>Keep document</button><button className="danger-button" onClick={() => deleteDocument(deleteTarget)}>Delete document</button></div></section></div>}
    </div>
  );
}
