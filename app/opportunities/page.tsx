"use client";
import MemoryCard from "@/components/MemoryCard";
import { useStore } from "@/lib/store";

export default function Opportunities() {
  const { memories, updateMemory, hydrated } = useStore();
  const ops = memories.filter((m) => m.topics.includes("internship") || m.topics.includes("scholarship") || m.deadline);
  const now = Date.now();
  const sorted = [...ops].sort((a, b) => +new Date(a.deadline ?? "2999-01-01") - +new Date(b.deadline ?? "2999-01-01"));
  const open = sorted.filter((m) => m.status !== "applied" && (!m.deadline || +new Date(m.deadline) >= now - 864e5));
  const applied = sorted.filter((m) => m.status === "applied"); const closed = sorted.filter((m) => m.status !== "applied" && m.deadline && +new Date(m.deadline) < now - 864e5);
  const Row = ({ m }: { m: (typeof ops)[number] }) => (<div className="flex flex-col gap-1"><MemoryCard m={m} compact />{m.deadline && <button className="self-start text-xs underline" onClick={() => updateMemory(m.id, { status: m.status === "applied" ? "saved" : "applied" })}>{m.status === "applied" ? "Undo applied" : "Mark as applied"}</button>}</div>);
  if (!hydrated) return <div className="skel w-full" />;
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-extrabold">Opportunities</h1>
      <p className="text-bark/70">Internships, jobs and scholarships found in your saved items, soonest deadline first. Deadlines are extracted only when the saved text states one.</p>
      <section><h2 className="mb-2 font-bold">Open ({open.length})</h2>{open.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{open.map((m) => <Row key={m.id} m={m} />)}</div> : <div className="card text-bark/70">No open opportunities. Save a job post and Acorn will track its deadline.</div>}</section>
      {applied.length > 0 && <section><h2 className="mb-2 font-bold">Applied ({applied.length})</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{applied.map((m) => <Row key={m.id} m={m} />)}</div></section>}
      {closed.length > 0 && <section><h2 className="mb-2 font-bold">Closed ({closed.length})</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{closed.map((m) => <Row key={m.id} m={m} />)}</div></section>}
    </div>
  );
}
