"use client";
import Link from "next/link";
import { useState } from "react";
import Assistant from "@/components/Assistant";
import MemoryCard from "@/components/MemoryCard";
import AddMemory from "@/components/AddMemory";
import { useStore } from "@/lib/store";

export default function Home() {
  const { memories, reminders, hydrated } = useStore();
  const [adding, setAdding] = useState(false);
  const recent = [...memories].sort((a, b) => +new Date(b.savedAt) - +new Date(a.savedAt)).slice(0, 4);
  const upcoming = memories.filter((m) => m.deadline && +new Date(m.deadline) > Date.now()).length;
  const pending = reminders.filter((r) => !r.done).length;
  return (
    <div className="flex flex-col gap-8">
      <section className="text-center">
        <h1 className="text-3xl font-extrabold">Hey Acorn…</h1>
        <p className="text-bark/70">Ask for anything you saved — in English, हिन्दी or Hinglish.</p>
        <div className="mt-3"><Assistant /></div>
      </section>
      <section className="grid gap-3 sm:grid-cols-4">
        {[["/assistant", "🎙️", "Open assistant"], ["/learn", "🧠", "Quiz me"], ["/opportunities", "💼", `${upcoming} open deadlines`], ["/reminders", "⏰", `${pending} reminders`]].map(([h, i, l]) => (
          <Link key={h} href={h} className="card text-center font-semibold hover:border-acorn"><div className="text-2xl">{i}</div>{l}</Link>))}
      </section>
      <section>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-xl font-bold">Recent memories</h2>
          <div className="flex gap-2"><button className="btn btn-sec" onClick={() => setAdding(!adding)}>＋ Save something</button><Link className="btn btn-sec" href="/library">See all</Link></div></div>
        {adding && <div className="mb-3"><AddMemory onDone={() => setAdding(false)} /></div>}
        {!hydrated ? <div className="skel w-full" /> : recent.length === 0 ? <div className="card text-center text-bark/70">Nothing saved yet. Tap “Save something”, or say “Save a note: …”.</div> :
          <div className="grid gap-3 sm:grid-cols-2">{recent.map((m) => <MemoryCard key={m.id} m={m} />)}</div>}
      </section>
    </div>
  );
}
