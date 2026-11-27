"use client";
import { useMemo, useState } from "react";
import MemoryCard from "@/components/MemoryCard";
import AddMemory from "@/components/AddMemory";
import { useStore } from "@/lib/store";
import { search } from "@/lib/engine";
import { TOPICS } from "@/lib/topics";

export default function Library() {
  const { memories, hydrated } = useStore();
  const [q, setQ] = useState(""); const [cat, setCat] = useState<string | null>(null); const [src, setSrc] = useState<string | null>(null); const [add, setAdd] = useState(false);
  const list = useMemo(() => {
    let l = [...memories].sort((a, b) => +new Date(b.savedAt) - +new Date(a.savedAt));
    if (q.trim()) { const r = search(q, memories); l = r.length ? r : l.filter((m) => (m.title + m.content).toLowerCase().includes(q.toLowerCase())); }
    if (cat) l = l.filter((m) => m.topics.includes(cat)); if (src) l = l.filter((m) => m.source === src); return l;
  }, [memories, q, cat, src]);
  const sources = [...new Set(memories.map((m) => m.source))];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Memory library <span className="text-base font-normal text-bark/60">({memories.length})</span></h1><button className="btn btn-amber" onClick={() => setAdd(!add)}>＋ Add</button></div>
      {add && <AddMemory onDone={() => setAdd(false)} />}
      <input className="input" placeholder="Search in plain language — “react reel”, “internship deadline”, “pdf”…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search memories" />
      <div className="flex flex-wrap gap-2">{Object.keys(TOPICS).filter((k) => memories.some((m) => m.topics.includes(k))).map((k) => <button key={k} className={`chip ${cat === k ? "!bg-sun !text-[#1f1f1f]" : ""}`} onClick={() => setCat(cat === k ? null : k)}>{TOPICS[k].label}</button>)}</div>
      <div className="flex flex-wrap gap-2">{sources.map((s) => <button key={s} className={`chip ${src === s ? "!bg-sun !text-[#1f1f1f]" : ""}`} onClick={() => setSrc(src === s ? null : s)}>{s}</button>)}</div>
      {!hydrated ? <div className="skel w-full" /> : list.length === 0 ? <div className="card text-center text-bark/70">No memories match. Try different words, or ask Acorn by voice.</div> : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((m) => <MemoryCard key={m.id} m={m} />)}</div>}
    </div>
  );
}
