"use client";
import { FormEvent, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { TOPICS } from "@/lib/topics";
import { buildQuiz, grade, Question } from "@/lib/quiz";
import { useVoice } from "@/lib/voice";

function Learn() {
  const { memories, settings, hydrated } = useStore();
  const params = useSearchParams();
  const [topic, setTopic] = useState<string | null>(null);
  const [qs, setQs] = useState<Question[]>([]); const [i, setI] = useState(0); const [score, setScore] = useState(0);
  const [fb, setFb] = useState<{ ok: boolean; partial: boolean; a: string } | null>(null); const [done, setDone] = useState(false); const [ans, setAns] = useState("");
  const topics = useMemo(() => Object.keys(TOPICS).filter((k) => memories.some((m) => m.topics.includes(k))), [memories]);
  const ansFn = useRef<(a: string) => void>(() => {});
  const voice = useVoice({ lang: settings.lang, speak: settings.speak, rate: settings.rate, onFinal: (t) => ansFn.current(t) });

  const start = (t: string) => { const q = buildQuiz(t, memories); setTopic(t); setQs(q); setI(0); setScore(0); setFb(null); setDone(false); setAns(""); if (q[0]) voice.speak(q[0].q.replace("_____", "blank")); };
  useEffect(() => { const t = params.get("topic"); if (hydrated && t && TOPICS[t] && topic !== t) start(t); /* eslint-disable-next-line */ }, [hydrated, params]);

  const check = (a: string) => { if (!a.trim() || fb || !qs[i]) return; const g = grade(qs[i], a); setFb({ ...g, a }); if (g.ok) setScore((s) => s + 1); voice.speak((g.ok ? "Correct! " : g.partial ? "Partly right. " : "Not quite. ") + qs[i].model); };
  ansFn.current = check;
  const next = () => { if (i >= qs.length - 1) { setDone(true); voice.speak(`Quiz complete. You scored ${score} out of ${qs.length}.`); } else { const n = i + 1; setI(n); setFb(null); setAns(""); voice.speak(qs[n].q.replace("_____", "blank")); } };
  const submit = (e: FormEvent) => { e.preventDefault(); check(ans); };

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-extrabold">Learning mode</h1>
      <p className="text-bark/70">Questions are built only from what you saved, and each one names its source.</p>
      <div className="flex flex-wrap gap-2">{topics.map((t) => <button key={t} className={`chip ${topic === t ? "!bg-sun !text-[#1f1f1f]" : ""}`} onClick={() => start(t)}>{TOPICS[t].label}</button>)}</div>
      {!topic && <div className="card text-bark/70">Pick a topic above, or say “Hey Acorn, quiz me on JavaScript”.</div>}
      {topic && qs.length === 0 && <div className="card">Not enough saved text on this topic to build questions yet. <Link href="/library" className="underline">Save more material</Link>.</div>}
      {topic && qs.length > 0 && done && (
        <div className="card"><p className="text-xl font-bold">Score: {score} / {qs.length} {score === qs.length ? "🎉" : ""}</p>
          <p className="mt-1 text-sm text-bark/70">Review: {[...new Set(qs.map((q) => q.source))].join(" · ")}</p>
          <button className="btn btn-amber mt-3" onClick={() => start(topic)}>Try again</button></div>)}
      {topic && qs.length > 0 && !done && (
        <div className="card flex flex-col gap-3">
          <div className="text-xs text-bark/60">Question {i + 1} of {qs.length} · Score {score}</div>
          <p className="text-lg font-bold">{qs[i].q}</p>
          <div className="flex flex-wrap gap-2"><button className="btn btn-sec" onClick={() => voice.speak(qs[i].q.replace("_____", "blank"))}>🔈 Read aloud</button><button className="btn" disabled={!!fb} onClick={() => (voice.listening ? voice.stop() : voice.start())}>{voice.listening ? "⏹ Stop" : "🎙️ Answer by voice"}</button></div>
          {voice.error && <p role="alert" className="text-sm text-orange-700">{voice.error}</p>}
          <form onSubmit={submit} className="flex gap-2"><input className="input" value={voice.listening ? voice.interim : ans} onChange={(e) => setAns(e.target.value)} disabled={!!fb} placeholder="Type the missing word / your answer" /><button className="btn btn-amber" disabled={!!fb}>Check</button></form>
          {fb && <div className={`rounded-xl p-3 text-sm ${fb.ok ? "bg-green-50" : "bg-orange-50"}`}><b>{fb.ok ? "✓ Correct" : "✗ Not quite"}</b><div>You said: “{fb.a}”</div><div>From your saved notes: {qs[i].model}</div><div className="text-xs text-bark/60">Source: {qs[i].source}</div></div>}
          {fb && <button className="btn self-start" onClick={next}>{i >= qs.length - 1 ? "See score" : "Next question →"}</button>}
        </div>)}
    </div>
  );
}
export default function Page() { return <Suspense fallback={<div className="skel w-full" />}><Learn /></Suspense>; }
