"use client";
import { FormEvent, useState } from "react";
import { useStore } from "@/lib/store";
import { buildMemory } from "@/lib/extract";
import { ContentType } from "@/lib/types";

export default function AddMemory({ onDone }: { onDone?: () => void }) {
  const { addMemory } = useStore();
  const [title, setTitle] = useState(""); const [content, setContent] = useState(""); const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null); const [msg, setMsg] = useState<string | null>(null); const [err, setErr] = useState<string | null>(null);

  async function onFile(f: File | null) {
    setFile(f); setErr(null); if (!f) return;
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
    if (/^text\//.test(f.type) || /\.(md|txt)$/i.test(f.name)) setContent(await f.text());
  }
  function submit(e: FormEvent) {
    e.preventDefault(); setErr(null);
    if (url && !/^https?:\/\/\S+$/i.test(url.trim())) return setErr("That link doesn’t look valid — it should start with http:// or https://");
    if (!content.trim() && !url.trim() && !file) return setErr("Add a note, a link, or a file first.");
    const type: ContentType | undefined = file ? (file.type.startsWith("image/") ? "image" : file.type === "application/pdf" ? "pdf" : "text") : undefined;
    const m = buildMemory({ title, content: content || (file ? `File: ${file.name}` : url), url: url.trim() || undefined, type, source: file ? (type === "pdf" ? "PDF" : type === "image" ? "Screenshot" : "Note") : undefined });
    addMemory(m); setMsg(`Saved “${m.title}”${m.deadline ? ` · deadline detected: ${new Date(m.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}` : ""}`);
    setTitle(""); setContent(""); setUrl(""); setFile(null); onDone?.();
  }
  return (
    <form onSubmit={submit} className="card flex flex-col gap-2">
      <h3 className="font-bold">Save to memory</h3>
      <input className="input" placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea className="input min-h-24" placeholder="Paste text, write a note, or paste the text of a post / PDF…" value={content} onChange={(e) => setContent(e.target.value)} />
      <input className="input" placeholder="Link (Instagram, LinkedIn, article…) — optional" value={url} onChange={(e) => setUrl(e.target.value)} />
      <label className="text-sm text-bark/70">Image / PDF / text file: <input type="file" accept="image/*,application/pdf,.txt,.md" onChange={(e) => onFile(e.target.files?.[0] ?? null)} /></label>
      {file && !/^text\//.test(file.type) && <p className="text-xs text-bark/60">This build stores the file’s name and your description only. Automatic text extraction from images (OCR) and PDFs needs the server integration described in the README — paste the key text above so Acorn can search it.</p>}
      {err && <p role="alert" className="text-sm font-semibold text-orange-700">{err}</p>}
      {msg && <p className="text-sm font-semibold text-leaf">{msg}</p>}
      <button className="btn btn-amber self-start">Save</button>
    </form>
  );
}
