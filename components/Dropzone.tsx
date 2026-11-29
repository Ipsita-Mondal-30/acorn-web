"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";

interface Item { id: number; name: string; state: "reading" | "done" | "error"; title?: string; kind?: string; deadline?: string | null; action?: string; memId?: string; dup?: boolean; msg?: string }
const MAX = 1600;

// Shrink big phone screenshots in the browser so uploads are fast and fit the 5 MB limit.
async function shrink(f: File): Promise<File> {
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return f;
  const bmp = await createImageBitmap(f).catch(() => null); if (!bmp) return f;
  const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height)); if (k === 1 && f.size < 1.5e6) return f;
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.88));
  return blob ? new File([blob], f.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f;
}

export default function Dropzone() {
  const { refresh } = useStore();
  const [items, setItems] = useState<Item[]>([]); const [over, setOver] = useState(false); const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null); const seq = useRef(0);
  const patch = (id: number, p: Partial<Item>) => setItems((a) => a.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const send = useCallback(async (id: number, body: FormData | string) => {
    try {
      const r = await fetch("/api/ingest", typeof body === "string" ? { method: "POST", headers: { "content-type": "application/json" }, body } : { method: "POST", body });
      const j = await r.json(); const x = j.results?.[0];
      if (!r.ok || !x) return patch(id, { state: "error", msg: j.error || "Upload failed" });
      if (!x.ok) return patch(id, { state: "error", msg: x.error });
      patch(id, { state: "done", title: x.memory.title, kind: x.memory.kind, deadline: x.memory.deadline, action: x.memory.action, memId: x.memory.id, dup: x.duplicate, msg: x.note });
      refresh();
    } catch { patch(id, { state: "error", msg: "Couldn't reach the Acorn server." }); }
  }, [refresh]);

  const addFiles = useCallback(async (files: File[]) => {
    for (const f of files) {
      const id = ++seq.current; setItems((a) => [{ id, name: f.name || "pasted image", state: "reading" }, ...a]);
      const fd = new FormData(); fd.append("file", await shrink(f)); await send(id, fd); // one at a time: kind to the API and to Claude's rate limits
    }
  }, [send]);

  useEffect(() => { // paste a screenshot straight from the clipboard
    const h = (e: ClipboardEvent) => { const fs = [...(e.clipboardData?.files ?? [])]; if (fs.length) { e.preventDefault(); addFiles(fs); } };
    window.addEventListener("paste", h); return () => window.removeEventListener("paste", h);
  }, [addFiles]);

  async function addText() { const t = text.trim(); if (!t) return; setText(""); const id = ++seq.current; setItems((a) => [{ id, name: t.slice(0, 40), state: "reading" }, ...a]); await send(id, JSON.stringify(/^https?:\/\/\S+$/.test(t) ? { url: t } : { text: t })); }

  return (
    <div className="flex flex-col gap-4">
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); addFiles([...e.dataTransfer.files]); }}
        onClick={() => input.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && input.current?.click()}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed px-6 py-12 text-center transition ${over ? "border-sun bg-sun/10" : "border-bark/30 hover:border-sun"}`}>
        <div className="text-5xl">🖼️</div>
        <b className="text-xl">Drop screenshots, photos or PDFs here</b>
        <span className="text-sm text-bark/70">…or click to choose many at once, or paste with ⌘V / Ctrl+V. Acorn reads each one, finds deadlines, and files it.</span>
        <input ref={input} type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => { addFiles([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </div>
      <div className="flex gap-2"><input className="input flex-1" placeholder="Paste a link, a LinkedIn post, a WhatsApp message…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addText()} /><button className="btn" onClick={addText}>Save</button></div>
      <ul className="flex flex-col gap-2">
        {items.map((i) => (
          <li key={i.id} className="card flex flex-col gap-0.5">
            {i.state === "reading" && <span className="animate-pulse text-sm">📖 Reading “{i.name}”…</span>}
            {i.state === "error" && <span className="text-sm text-red-400">⚠️ {i.name}: {i.msg}</span>}
            {i.state === "done" && <>
              <div className="flex items-center gap-2 text-xs font-bold"><span className="rounded-full bg-sun px-2 py-0.5 text-[#1f1f1f]">{i.dup ? "already saved" : "saved"}</span>{i.kind && i.kind !== "other" && <span className="rounded-full border border-bark/30 px-2 py-0.5">{i.kind}</span>}</div>
              <Link href={`/library/${i.memId}`} className="font-extrabold underline-offset-2 hover:underline">{i.title}</Link>
              {i.deadline && <span className="text-sm">⏰ Deadline {new Date(i.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} — reminders set</span>}
              {i.action && <span className="text-sm text-bark/80">→ {i.action}</span>}
              {i.msg && <span className="text-xs text-sun">{i.msg}</span>}
            </>}
          </li>))}
      </ul>
    </div>
  );
}
