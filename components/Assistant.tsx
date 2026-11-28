"use client";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useVoice } from "@/lib/voice";
import MemoryCard from "./MemoryCard";

let greeted = false;
const GREETING = "Hey! I’m Acorn. What would you like to remember today?";

export default function Assistant({ full }: { full?: boolean }) {
  const { chat, busy, send, settings, memories, pushAcorn, clearChat, hydrated, health, offline } = useStore();
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<() => void>(() => {});
  const handle = useCallback(async (t: string, confidence = 1) => {
    const r = await send(t, { confidence });
    if (r) { await voice.speak(r.say ?? r.text); if (r.listenAfter || settings.autoListen) startRef.current(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [send, settings.autoListen]);
  const voice = useVoice({ lang: settings.lang, speak: settings.speak, rate: settings.rate, whisper: health.whisper, onFinal: (t, c) => handle(t, c) });
  startRef.current = voice.start;
  useEffect(() => { if (voice.interim) setText(voice.interim); }, [voice.interim]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [chat, busy]);

  const state = voice.listening ? "listening" : busy || voice.transcribing ? "processing" : voice.speaking ? "speaking" : voice.error ? "error" : "idle";
  const label = { idle: "Tap the mic and speak", listening: "Listening…", processing: voice.transcribing ? "Transcribing with Whisper…" : "Thinking…", speaking: "Speaking… (tap to stop)", error: "Something went wrong" }[state];

  async function onOrb() {
    if (voice.listening) return voice.stop();
    if (voice.speaking) return voice.stopSpeak();
    if (busy) return;
    if (!voice.supported) { voice.setError("This browser has no speech recognition. Use Chrome or Edge, or type below."); return; }
    if (!greeted && chat.length === 0) { greeted = true; pushAcorn(GREETING); await voice.speak(GREETING); }
    voice.start();
  }
  function submit(e: FormEvent) { e.preventDefault(); const t = text.trim(); if (!t) return; setText(""); handle(t); }
  const lastUser = [...chat].reverse().find((m) => m.role === "user");

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative grid h-40 w-40 place-items-center">
        {(state === "listening" || state === "speaking") && <><span className="ring-anim absolute inset-5 rounded-full border-2 border-acorn" /><span className="ring-anim absolute inset-5 rounded-full border-2 border-acorn [animation-delay:.45s]" /></>}
        <button onClick={onOrb} aria-label={label}
          style={{ transform: voice.listening ? `scale(${1 + voice.level * 0.25})` : undefined }}
          className={`relative z-[1] h-28 w-28 rounded-full text-5xl text-white shadow-xl focus-visible:outline focus-visible:outline-4 focus-visible:outline-blue-500 ${state === "idle" ? "breathe" : ""} ${state === "listening" ? "bg-leaf" : state === "speaking" ? "bg-blue-500" : state === "error" ? "bg-orange-700" : "bg-gradient-to-br from-acorn-light to-acorn"} ${state === "processing" ? "animate-spin" : ""}`}>
          {state === "listening" ? "⏹" : state === "processing" ? "⏳" : state === "speaking" ? "🔈" : "🎙️"}
        </button>
      </div>
      <div className="font-bold" aria-live="polite">{label}</div>
      {voice.noisy && <div className="text-sm font-semibold text-orange-700">It’s noisy around you — move closer to the mic or speak a little slower.</div>}
      {voice.error && <div role="alert" className="flex max-w-xl flex-wrap items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-sm text-orange-900">{voice.error}<button className="btn btn-sec !py-1" onClick={() => { voice.setError(null); voice.start(); }}>Try again</button></div>}
      {offline && <div role="alert" className="max-w-xl rounded-xl border border-orange-300 bg-orange-50 px-3 py-2 text-sm text-orange-900">Can’t reach the Acorn server.</div>}
      {!voice.supported && <div className="max-w-xl rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900">Voice input isn’t available in this browser (use Chrome or Edge). Typing and the example prompts below work everywhere.</div>}
      <form onSubmit={submit} className="flex w-full max-w-xl gap-2">
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Your words appear here — edit if I misheard, then Send" aria-label="Transcription (editable)" />
        <button className="btn" disabled={busy}>Send</button>
      </form>
      {chat.length === 0 && hydrated && <p className="max-w-xl text-center text-sm text-bark/60">{memories.length === 0 ? "Your memory is empty. Save something with the Acorn browser extension (say “save this post” on LinkedIn, YouTube or Instagram), or type “save a note: …” here." : "Try: “did I save any internships?”, “anything I need to remember today?”, “quiz me on SQL”."}</p>}
      {(full || chat.length > 0) && (
        <div className="mt-2 flex w-full max-w-3xl flex-col gap-3" aria-live="polite">
          {chat.map((m) => (
            <div key={m.id} className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 ${m.role === "user" ? "self-end rounded-br-sm bg-indigo2 text-white" : `self-start rounded-bl-sm border ${m.error ? "border-orange-300 bg-orange-50" : "border-line bg-[#2b2b2b]"}`}`}>
              <div className={`text-xs font-bold ${m.role === "user" ? "text-white/80" : "text-acorn"}`}>{m.role === "user" ? "You" : "Acorn"}</div>
              {m.text}
              {m.role === "user" && m.id === lastUser?.id && <button className="ml-2 text-xs underline opacity-70" onClick={() => setText(m.text)}>✏️ fix</button>}
              {m.cards && m.cards.length > 0 && <div className="mt-2 grid gap-2 text-bark sm:grid-cols-2">{m.cards.map((id) => { const mm = memories.find((x) => x.id === id); return mm ? <MemoryCard key={id} m={mm} compact /> : null; })}</div>}
              {m.sources && m.sources.length > 0 && <div className="mt-2 text-xs text-bark/60">Sources: {m.sources.join(" · ")}</div>}
              {m.follow && <div className="mt-2 flex flex-wrap gap-1.5 text-bark">{m.follow.map(([l, q]) => <button key={l} className="chip !py-1" disabled={busy} onClick={() => handle(q)}>{l}</button>)}</div>}
            </div>
          ))}
          {busy && <div className="max-w-[92%] self-start rounded-2xl border border-line bg-[#2b2b2b] px-4 py-3"><div className="skel w-64" /><div className="skel mt-2 w-40" /></div>}
          <div ref={endRef} />
          {chat.length > 0 && <button className="self-center text-xs text-bark/50 underline" onClick={clearChat}>Clear conversation</button>}
        </div>
      )}
    </div>
  );
}
