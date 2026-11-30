"use client";
import { FormEvent, useState } from "react";
import { useStore } from "@/lib/store";
import { fmtDT } from "@/lib/engine";
import { useVoice } from "@/lib/voice";

export default function Reminders() {
  const { reminders, addReminder, patchReminder, deleteReminder, settings, hydrated } = useStore();
  const [title, setTitle] = useState(""); const [when, setWhen] = useState(""); const [call, setCall] = useState<string | null>(null);
  const voice = useVoice({ lang: settings.lang, speak: settings.speak, rate: settings.rate, onFinal: () => {} });
  const act = reminders.filter((r) => !r.done).sort((a, b) => a.due - b.due); const done = reminders.filter((r) => r.done);
  function add(e: FormEvent) { e.preventDefault(); if (!title.trim() || !when) return; addReminder({ title: title.trim(), due: +new Date(when) }); setTitle(""); setWhen(""); }
  async function demoCall(t: string, due: number) { const msg = `Hello! This is Acorn with a quick reminder: ${t}. It is due ${fmtDT(due)}.`; setCall(msg); await voice.speak(msg); setTimeout(() => setCall(null), 1500); }
  const Row = ({ r }: { r: (typeof reminders)[number] }) => (
    <div className={`card flex flex-wrap items-center justify-between gap-2 ${r.done ? "opacity-50" : ""}`}>
      <div><b className={r.done ? "line-through" : ""}>{r.title}</b><div className="text-xs text-bark/60">{fmtDT(r.due)}{!r.done && r.due < Date.now() && <span className="ml-2 rounded-full bg-orange-100 px-2 font-bold text-orange-800">Overdue</span>}{r.auto && " · from a saved deadline"}</div></div>
      <div className="flex flex-wrap gap-1.5">{r.done ? <button className="btn btn-sec !py-1" onClick={() => patchReminder(r.id, { done: false })}>Undo</button> : <>
        <button className="btn !py-1" onClick={() => patchReminder(r.id, { done: true })}>✓ Done</button>
        <button className="btn btn-sec !py-1" onClick={() => patchReminder(r.id, { due: r.due + 864e5 })}>Snooze 1 day</button>
        <button className="btn btn-sec !py-1" onClick={() => demoCall(r.title, r.due)}>🔊 Speak it</button></>}
        <button className="btn btn-sec !py-1" aria-label="Delete reminder" onClick={() => deleteReminder(r.id)}>🗑</button></div>
    </div>);
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-extrabold">Reminders</h1>
      <form onSubmit={add} className="card flex flex-wrap gap-2"><input className="input flex-1" placeholder="New reminder…" value={title} onChange={(e) => setTitle(e.target.value)} /><input className="input !w-auto" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /><button className="btn btn-amber">Add</button></form>
      {call && <div role="status" className="rounded-xl border-2 border-bark bg-sun p-3">🔊 <b>Acorn says:</b><br />{call}</div>}
      {!hydrated ? <div className="skel w-full" /> : <>
        <h2 className="font-bold">Upcoming ({act.length})</h2>{act.length ? act.map((r) => <Row key={r.id} r={r} />) : <div className="card text-bark/70">No pending reminders. Try “Hey Acorn, remind me to revise SQL tomorrow at 7 pm”.</div>}
        {done.length > 0 && <><h2 className="font-bold">Completed ({done.length})</h2>{done.map((r) => <Row key={r.id} r={r} />)}</>}</>}
      <p className="text-xs text-bark/60">Reminders pop up as desktop notifications from the Acorn browser extension (and from this page if you enable notifications in Settings). Real phone calls need a telephony integration, which is not included.</p>
    </div>
  );
}
