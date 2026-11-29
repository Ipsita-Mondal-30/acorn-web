"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import MemoryCard, { dlText } from "@/components/MemoryCard";
import { useStore } from "@/lib/store";
import { TOPICS } from "@/lib/topics";

export default function Detail() {
  const { id } = useParams<{ id: string }>(); const router = useRouter();
  const { memories, hydrated, deleteMemory, updateMemory, addReminder, send } = useStore();
  const m = memories.find((x) => x.id === id);
  if (!hydrated) return <div className="skel w-full" />;
  if (!m) return <div className="card text-center">This memory doesn’t exist (it may have been deleted). <Link className="underline" href="/library">Back to library</Link></div>;
  const related = memories.filter((x) => x.id !== m.id && x.topics.some((t) => m.topics.includes(t))).slice(0, 4);
  const remindAt = () => { if (!m.deadline) return; const d = new Date(m.deadline); d.setDate(d.getDate() - 1); d.setHours(9, 0, 0, 0); addReminder({ title: "Apply: " + m.title, due: +d, memoryId: m.id }); router.push("/reminders"); };
  return (
    <div className="flex flex-col gap-4">
      <Link href="/library" className="text-sm underline">← Library</Link>
      <div className="card">
        <div className="text-xs font-bold text-acorn">{m.source} · {m.type} · saved {new Date(m.savedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</div>
        <h1 className="my-1 text-2xl font-extrabold">{m.title}</h1>
        {m.kind && m.kind !== "other" && <span className="mr-2 rounded-full border border-bark/40 px-2 py-0.5 text-xs font-bold">{m.kind}</span>}{m.via && <span className="text-xs text-bark/60">via {m.via}</span>}
        {m.action && <p className="mt-2 font-bold">→ {m.action}</p>}
        {m.fileId && /\.(jpg|png|webp|gif)$/.test(m.fileId) && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/files/${m.fileId}`} alt="Original" className="my-3 max-h-[28rem] rounded-2xl border border-bark/20" />}
        {m.fileId?.endsWith(".pdf") && <a className="my-2 block text-blue-700 underline" href={`/api/files/${m.fileId}`} target="_blank" rel="noreferrer">Open original PDF ↗</a>}
        <p className="text-bark/70">{m.description}</p>
        {m.url && <a className="mt-1 block break-all text-sm text-blue-700 underline" href={m.url} target="_blank" rel="noreferrer">Open original ↗</a>}
        <div className="mt-3 flex flex-wrap gap-2">{m.tags.map((t) => <span key={t} className="rounded-full bg-cream px-2 py-0.5 text-xs">#{t}</span>)}</div>
      </div>
      <div className="card"><h2 className="mb-1 font-bold">Extracted information</h2>
        <dl className="grid gap-1 text-sm sm:grid-cols-2">
          <div><dt className="inline font-semibold">Topics: </dt><dd className="inline">{m.topics.map((t) => TOPICS[t]?.label ?? t).join(", ") || "—"}</dd></div>
          <div><dt className="inline font-semibold">Companies: </dt><dd className="inline">{m.companies.join(", ") || "—"}</dd></div>
          <div><dt className="inline font-semibold">Deadline: </dt><dd className="inline">{m.deadline ? `${new Date(m.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "long" })} (${dlText(m.deadline)})` : "—"}</dd></div>
        </dl>
        <h3 className="mt-3 font-semibold">Key points</h3><ul className="ml-5 list-disc text-sm">{m.points.map((p) => <li key={p}>{p}</li>)}</ul>
        {m.requirements && <><h3 className="mt-3 font-semibold">Requirements</h3><ul className="ml-5 list-disc text-sm">{m.requirements.map((p) => <li key={p}>{p}</li>)}</ul></>}
        <h3 className="mt-3 font-semibold">Saved text</h3><p className="whitespace-pre-wrap text-sm text-bark/80">{m.content}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {m.deadline && <button className="btn btn-amber" onClick={remindAt}>⏰ Remind me a day before</button>}
        {m.deadline && <button className="btn btn-sec" onClick={() => updateMemory(m.id, { status: m.status === "applied" ? "saved" : "applied" })}>{m.status === "applied" ? "Mark as not applied" : "✓ Mark applied"}</button>}
        {m.topics[0] && TOPICS[m.topics[0]] && <Link className="btn btn-sec" href={`/learn?topic=${m.topics[0]}`}>🧠 Quiz on this topic</Link>}
        <button className="btn btn-sec" onClick={() => { send(`explain ${m.title}`); router.push("/assistant"); }}>🎙️ Ask Acorn to explain</button>
        <button className="btn btn-sec text-orange-800" onClick={() => { if (confirm("Delete this memory? This can’t be undone.")) { deleteMemory(m.id); router.push("/library"); } }}>Delete</button>
      </div>
      {related.length > 0 && <section><h2 className="mb-2 font-bold">Related memories</h2><div className="grid gap-3 sm:grid-cols-2">{related.map((r) => <MemoryCard key={r.id} m={r} compact />)}</div></section>}
    </div>
  );
}
