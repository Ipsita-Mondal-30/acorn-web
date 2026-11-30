"use client";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useVoice } from "@/lib/voice";

interface Quiz { topic: string; intro: string; questions: { q: string; ideal: string }[]; sources: string[] }
interface Line { who: "acorn" | "you"; text: string; tone?: "correct" | "partial" | "wrong" }
interface Mail { subject: string; body: string; slots: { label: string; due: number }[] }
type Phase = "idle" | "loading" | "ringing" | "live" | "ended";

export default function CallPage() {
  const { settings, health } = useStore();
  const [phase, setPhase] = useState<Phase>("idle");
  const [topic, setTopic] = useState("");
  const [err, setErr] = useState("");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [mail, setMail] = useState<Mail | null>(null);
  const [booked, setBooked] = useState("");
  const [typed, setTyped] = useState("");
  const [secs, setSecs] = useState(0);
  const live = useRef(false); const idx = useRef(0); const answered = useRef(0); const q = useRef<Quiz | null>(null); const pending = useRef<((t: string) => void) | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const voice = useVoice({ lang: settings.lang, speak: true, rate: 1, whisper: health.whisper, onFinal: (t) => pending.current?.(t) });
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [lines]);
  useEffect(() => { if (phase !== "live") return; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [phase]);
  const say = useCallback(async (text: string, tone?: Line["tone"]) => { setLines((l) => [...l, { who: "acorn", text, tone }]); await voice.speak(text); }, [voice]);
  const hear = useCallback(() => new Promise<string>((res) => { pending.current = (t) => { pending.current = null; res(t); }; setTyped(""); voice.start(); }), [voice]);

  async function api(body: object) { const r = await fetch("/api/call", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); return { ok: r.ok, j: await r.json() }; }

  async function dial() {
    setErr(""); setPhase("loading"); setLines([]); setMail(null); setBooked(""); setScore(0); setI(0); setSecs(0); idx.current = 0; answered.current = 0;
    const { ok, j } = await api({ action: "start", topic: topic.trim() || undefined });
    if (!ok || !j.ok) { setErr(j.error || "Couldn't start the call."); setPhase("idle"); return; }
    q.current = j.quiz; setQuiz(j.quiz); setPhase("ringing");
  }
  async function pickUp() {
    const z = q.current!; live.current = true; setPhase("live");
    await say(z.intro); if (!live.current) return;
    for (let n = 0; n < z.questions.length && live.current; n++) {
      idx.current = n; setI(n);
      await say(`Question ${n + 1}. ${z.questions[n].q}`); if (!live.current) return;
      const said = await hear(); if (!live.current) return;
      setLines((l) => [...l, { who: "you", text: said }]);
      const { j } = await api({ action: "grade", q: z.questions[n].q, ideal: z.questions[n].ideal, said }); if (!live.current) return;
      answered.current = n + 1; if (j.verdict === "correct") setScore((s) => s + 1); else if (j.verdict === "partial") setScore((s) => s + 0.5);
      await say(j.feedback, j.verdict);
    }
    if (live.current) { live.current = false; await say(`That's the quiz on ${z.topic}. Nice work. Talk soon!`); setPhase("ended"); }
  }
  async function hangUp() {
    const done = !live.current; live.current = false; pending.current = null; voice.stop(); voice.stopSpeak();
    const z = q.current; if (!z) return setPhase("idle");
    if (!done && answered.current < z.questions.length) {
      const { j } = await api({ action: "hangup", topic: z.topic, answered: answered.current, total: z.questions.length });
      setMail({ subject: j.draft.subject, body: j.draft.body, slots: j.slots });
    }
    setPhase("ended");
  }
  async function book(label: string, due: number) { const { ok } = await api({ action: "schedule", topic: q.current!.topic, due }); setBooked(ok ? label : "Couldn't schedule that time."); }
  function submit(e: FormEvent) { e.preventDefault(); const t = typed.trim(); if (t && pending.current) { voice.stop(); pending.current(t); setTyped(""); } }
  const total = quiz?.questions.length ?? 0; const mm = String(Math.floor(secs / 60)).padStart(2, "0") + ":" + String(secs % 60).padStart(2, "0");

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <div className="text-center"><span className="tag">Prototype · voice agent</span>
        <h1 className="mt-3 text-4xl sm:text-5xl">Acorn will <span className="hl">call</span> you</h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-bark/70">It picks something you saved, like BFS and DFS, and quizzes you by voice. Hang up early and it prepares an email to reschedule. This runs in your browser; real phone calls come next.</p></div>

      {phase === "idle" || phase === "loading" ? (
        <div className="panel flex flex-col items-center gap-3">
          <input className="input max-w-sm text-center" placeholder="Topic (optional), e.g. BFS and DFS" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Quiz topic" />
          <button className="btn" onClick={dial} disabled={phase === "loading"}>{phase === "loading" ? "Preparing your quiz from your notes…" : "📞 Call me now"}</button>
          {err && <p role="alert" className="text-sm font-semibold text-red-600">{err}</p>}
          {!health.llm && <p className="text-sm text-bark/60">Claude key not set: the quiz needs it to write questions.</p>}
        </div>) : null}

      {phase === "ringing" && quiz && (
        <div className="panel flex flex-col items-center gap-4 text-center">
          <div className="relative grid h-28 w-28 place-items-center"><span className="ring-anim absolute inset-0 rounded-full border-2 border-bark" /><span className="ring-anim absolute inset-0 rounded-full border-2 border-bark [animation-delay:.5s]" /><div className="grid h-24 w-24 place-items-center rounded-full border-2 border-bark bg-sun text-5xl">🌰</div></div>
          <div className="display text-3xl">Acorn is calling…</div>
          <div className="text-sm text-bark/70">Quiz on <b>{quiz.topic}</b> · from {quiz.sources.length} saved {quiz.sources.length === 1 ? "note" : "notes"}</div>
          <div className="flex gap-3"><button className="btn bg-mint" onClick={pickUp}>📞 Pick up</button><button className="btn btn-sec" onClick={() => { setPhase("idle"); q.current = null; }}>Decline</button></div>
        </div>)}

      {(phase === "live" || phase === "ended") && (
        <div className="panel flex flex-col gap-3">
          <div className="flex items-center justify-between text-sm font-semibold"><span>🌰 Acorn · {quiz?.topic}</span><span>{phase === "live" ? `● ${mm}` : "Call ended"} · Q {Math.min(i + 1, total)}/{total}</span></div>
          <div className="flex min-h-[220px] flex-col gap-2" aria-live="polite">
            {lines.map((l, n) => <div key={n} className={`max-w-[88%] rounded-2xl border-2 border-bark px-4 py-2 ${l.who === "you" ? "self-end bg-indigo2" : l.tone === "correct" ? "self-start bg-mint" : l.tone === "wrong" ? "self-start bg-pinky" : "self-start bg-white"}`}><div className="text-[11px] font-bold uppercase tracking-wider opacity-60">{l.who === "you" ? "You" : "Acorn"}{l.tone ? ` · ${l.tone}` : ""}</div>{l.text}</div>)}
            {voice.listening && <div className="self-end rounded-2xl border-2 border-dashed border-bark px-4 py-2 text-bark/70">🎙️ Listening… {voice.interim}</div>}
            <div ref={endRef} />
          </div>
          {phase === "live" && (<>
            <form onSubmit={submit} className="flex gap-2"><input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Speak your answer, or type it here" aria-label="Your answer" /><button className="btn">Send</button></form>
            <button className="btn btn-sec self-center !bg-pinky" onClick={hangUp}>📵 Hang up</button></>)}
          {phase === "ended" && !mail && <div className="text-center"><div className="display text-3xl">Score: {score} / {total}</div><button className="btn mt-3" onClick={() => setPhase("idle")}>Done</button></div>}
        </div>)}

      {mail && (
        <div className="card flex flex-col gap-2" role="region" aria-label="Follow-up email">
          <div className="tag self-start">✉️ Follow-up email (preview)</div>
          <div className="font-bold">{mail.subject}</div>
          <pre className="whitespace-pre-wrap font-sans text-sm text-bark/80">{mail.body}</pre>
          {booked ? <div className="rounded-xl border-2 border-bark bg-mint p-3 font-semibold">✓ Scheduled: {booked}. Acorn will remind you then.</div> :
            <div className="flex flex-wrap gap-2">{mail.slots.map((s) => <button key={s.label} className="chip" onClick={() => book(s.label, s.due)}>{s.label}</button>)}</div>}
          <p className="text-xs text-bark/50">Email sending isn’t connected yet, so this is a preview. Picking a time creates a real Acorn reminder.</p>
        </div>)}
    </div>
  );
}
