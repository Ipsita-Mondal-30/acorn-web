"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Memory, Reminder } from "@/lib/types";
import { dlText } from "./MemoryCard";

export default function DigestPanel() {
  const [d, setD] = useState<{ today: Reminder[]; upcoming: Memory[]; forgotten: Memory[] } | null>(null);
  useEffect(() => { const load = () => fetch("/api/digest").then((r) => r.json()).then(setD).catch(() => {}); load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  if (!d || (!d.today.length && !d.upcoming.length && !d.forgotten.length)) return null;
  const Row = ({ m, note }: { m: Memory; note?: string }) => <li><Link href={`/library/${m.id}`} className="font-bold underline-offset-2 hover:underline">{m.title}</Link>{note && <span className="text-sm opacity-75"> — {note}</span>}{m.action && <div className="text-sm opacity-80">→ {m.action}</div>}</li>;
  return (
    <section className="card flex flex-col gap-3 text-left">
      <h2 className="text-2xl">Today <span className="hl">Acorn is holding</span> for you</h2>
      {d.upcoming.length > 0 && <div><h3 className="text-sm font-bold uppercase opacity-70">⏰ Deadlines closing in</h3><ul className="mt-1 flex flex-col gap-1">{d.upcoming.map((m) => <Row key={m.id} m={m} note={dlText(m.deadline!)} />)}</ul></div>}
      {d.today.filter((r) => !d.upcoming.some((m) => m.id === r.memoryId)).length > 0 && <div><h3 className="text-sm font-bold uppercase opacity-70">🔔 Reminders</h3><ul className="mt-1 list-disc pl-5">{d.today.filter((r) => !d.upcoming.some((m) => m.id === r.memoryId)).map((r) => <li key={r.id}>{r.title}</li>)}</ul></div>}
      {d.forgotten.length > 0 && <div><h3 className="text-sm font-bold uppercase opacity-70">💭 Saved a while ago, never revisited</h3><ul className="mt-1 flex flex-col gap-1">{d.forgotten.map((m) => <Row key={m.id} m={m} note={`saved ${new Date(m.savedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`} />)}</ul></div>}
    </section>
  );
}
