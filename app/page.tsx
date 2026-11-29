"use client";
import Link from "next/link";
import { useState } from "react";
import Assistant from "@/components/Assistant";
import MemoryCard from "@/components/MemoryCard";
import AddMemory from "@/components/AddMemory";
import DigestPanel from "@/components/DigestPanel";
import { useStore } from "@/lib/store";

export default function Home() {
  const { memories, reminders, hydrated } = useStore();
  const [adding, setAdding] = useState(false);
  const recent = [...memories].sort((a, b) => +new Date(b.savedAt) - +new Date(a.savedAt)).slice(0, 4);
  const upcoming = memories.filter((m) => m.deadline && +new Date(m.deadline) > Date.now()).length;
  const pending = reminders.filter((r) => !r.done).length;
  return (
    <div className="flex flex-col gap-8">
      <section className="relative text-center">
        <span className="floaty absolute left-2 top-2 text-5xl sm:left-10" aria-hidden>✏️</span>
        <span className="floaty absolute right-2 top-0 text-5xl [animation-delay:1s] sm:right-10" aria-hidden>🚀</span>
        <h1 className="mx-auto max-w-3xl text-5xl sm:text-7xl">Say <span className="text-sun">“Hey Acorn”</span><br />and <span className="hl">remember</span> everything</h1>
        <p className="mx-auto mt-3 max-w-xl text-bark/70">Ask for anything you saved — in English, हिन्दी or Hinglish.</p>
        <div className="panel mt-6"><Assistant /></div>
      </section>
      <DigestPanel />
      <section>
        <h2 className="mb-3 text-3xl sm:text-4xl">Jump <span className="sticker bg-mint text-[#1f1f1f]">straight</span> in</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          {[["/inbox", "🖼️", "Inbox", "Drop screenshots & posts", "bg-sun"], ["/assistant", "🎙️", "Voice assistant", "Talk to your memory", "bg-pinky"], ["/learn", "🎓", "Quiz me", "Revise saved notes", "bg-indigo2 !text-white"], ["/opportunities", "💼", `${upcoming} open deadlines`, "Internships & more", "bg-mint"]].map(([h, i, l, d, c]) => (
            <Link key={h} href={h} className={`flex flex-col gap-1 rounded-3xl p-4 text-[#1f1f1f] transition hover:-translate-y-1 hover:rotate-1 ${c}`}><div className="text-5xl drop-shadow">{i}</div><b className="text-lg leading-tight">{l}</b><span className="text-sm opacity-80">{d}</span></Link>))}
        </div>
      </section>
      <section>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-3xl">Recent <span className="hl">memories</span></h2>
          <div className="flex gap-2"><button className="btn btn-sec" onClick={() => setAdding(!adding)}>＋ Save something</button><Link className="btn btn-sec" href="/library">See all</Link></div></div>
        {adding && <div className="mb-3"><AddMemory onDone={() => setAdding(false)} /></div>}
        {!hydrated ? <div className="skel w-full" /> : recent.length === 0 ? <div className="card text-center text-bark/70">Nothing saved yet. Tap “Save something”, or say “Save a note: …”.</div> :
          <div className="grid gap-3 sm:grid-cols-2">{recent.map((m) => <MemoryCard key={m.id} m={m} />)}</div>}
      </section>
    </div>
  );
}
