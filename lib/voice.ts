"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceState = "idle" | "listening" | "processing" | "speaking" | "error";
/* eslint-disable @typescript-eslint/no-explicit-any */
const getSR = (): any => (typeof window === "undefined" ? null : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

export function useVoice(opts: { lang: string; speak: boolean; rate: number; whisper?: boolean; onFinal: (text: string, confidence: number) => void }) {
  const [supported, setSupported] = useState(true);
  const [ttsSupported, setTts] = useState(true);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [noisy, setNoisy] = useState(false);
  const [level, setLevel] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const recRef = useRef<any>(null);
  const wRef = useRef<{ stop: () => void } | null>(null);
  const meter = useRef<{ stop: () => void } | null>(null);
  const cb = useRef(opts.onFinal); cb.current = opts.onFinal;
  const o = useRef(opts); o.current = opts;

  useEffect(() => { setSupported(!!getSR()); setTts("speechSynthesis" in window); if ("speechSynthesis" in window) speechSynthesis.getVoices(); }, []);

  const stopMeter = useCallback(() => { meter.current?.stop(); meter.current = null; setLevel(0); setNoisy(false); }, []);
  const startMeter = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true } });
      const ac = new AudioContext(); const an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize); let floor = 1, stopped = false; const t0 = performance.now();
      const loop = () => { if (stopped) return; an.getByteTimeDomainData(buf); let s = 0; for (const b of buf) { const x = (b - 128) / 128; s += x * x; }
        const rms = Math.sqrt(s / buf.length); floor = Math.min(floor, rms + 1e-4); setLevel(Math.min(rms * 4, 1)); if (performance.now() - t0 > 1500) setNoisy(floor > 0.06); requestAnimationFrame(loop); };
      loop(); meter.current = { stop: () => { stopped = true; stream.getTracks().forEach((t) => t.stop()); ac.close().catch(() => {}); } };
    } catch { /* permission errors surface via recognition.onerror */ }
  }, []);

  const stopSpeak = useCallback(() => { if ("speechSynthesis" in window) speechSynthesis.cancel(); setSpeaking(false); }, []);
  const speak = useCallback((text: string) => new Promise<void>((res) => {
    if (!o.current.speak || !("speechSynthesis" in window)) return res();
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text);
    const hi = /[ऀ-ॿ]/.test(text); u.lang = hi ? "hi-IN" : "en-IN"; u.rate = o.current.rate;
    const v = speechSynthesis.getVoices(); const pick = v.find((x) => x.lang.replace("_", "-") === u.lang) || v.find((x) => x.lang.startsWith(u.lang.slice(0, 2)));
    if (pick) u.voice = pick; u.onend = u.onerror = () => { setSpeaking(false); res(); }; setSpeaking(true); speechSynthesis.speak(u);
  }), []);


  /** Whisper path: record with MediaRecorder, stop on silence (or manual stop), upload to /api/transcribe. */
  const startWhisper = useCallback(async () => {
    setError(null); stopSpeak();
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true } }); }
    catch { setError("Microphone is blocked. Allow mic access in your browser’s address bar, or type instead."); return; }
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); const chunks: Blob[] = [];
    const ac = new AudioContext(); const an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize); const t0 = performance.now(); let heard = false, lastVoice = t0, floor = 1, done = false, cancelled = false;
    const finish = () => { if (done) return; done = true; if (rec.state !== "inactive") rec.stop(); };
    const loop = () => { if (done) return; an.getByteTimeDomainData(buf); let sum = 0; for (const b of buf) { const x = (b - 128) / 128; sum += x * x; }
      const rms = Math.sqrt(sum / buf.length); const now = performance.now(); floor = Math.min(floor, rms + 1e-4); setLevel(Math.min(rms * 4, 1)); if (now - t0 > 1500) setNoisy(floor > 0.06);
      const thr = Math.max(0.025, floor * 3); if (rms > thr) { heard = true; lastVoice = now; }
      if ((heard && now - lastVoice > 1300) || now - t0 > 30000 || (!heard && now - t0 > 9000)) return finish();
      requestAnimationFrame(loop); };
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop()); ac.close().catch(() => {}); setListening(false); setLevel(0); setNoisy(false); wRef.current = null;
      if (cancelled) return; if (!heard) { setError("I didn’t hear anything. Tap the mic and try again."); return; }
      setTranscribing(true);
      try {
        const fd = new FormData(); fd.append("audio", new Blob(chunks, { type: rec.mimeType || "audio/webm" }), "audio.webm");
        const r = await fetch("/api/transcribe", { method: "POST", body: fd }); const j = await r.json();
        if (!r.ok) setError(j.error || "Transcription failed. Try again."); else if (!j.text) setError("I couldn’t make that out. Please say it again."); else { setInterim(""); cb.current(j.text, 1); }
      } catch { setError("Couldn’t reach the Whisper service. Check your connection."); } finally { setTranscribing(false); }
    };
    wRef.current = { stop: () => { cancelled = false; finish(); } }; rec.start(); setListening(true); loop();
  }, [setError, stopSpeak]);

  const start = useCallback(() => {
    if (o.current.whisper) { startWhisper(); return; }
    const SR = getSR(); setError(null);
    if (!SR) { setError("This browser has no speech recognition. Use Chrome or Edge, or type instead."); return; }
    stopSpeak(); try { recRef.current?.abort(); } catch {}
    const r = new SR(); recRef.current = r; r.lang = o.current.lang; r.interimResults = true; r.maxAlternatives = 3; r.continuous = false;
    let fin = "", conf = 1, failed = false;
    r.onstart = () => { setListening(true); setInterim(""); startMeter(); };
    r.onresult = (e: any) => { let it = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) { fin += x[0].transcript; conf = x[0].confidence || 1; } else it += x[0].transcript; } setInterim((fin + it).trim()); };
    r.onerror = (e: any) => { failed = true; const m: Record<string, string | null> = { "not-allowed": "Microphone is blocked. Allow mic access in your browser’s address bar, or type instead.", "service-not-allowed": "Microphone is blocked. Allow mic access, or type instead.", "no-speech": "I didn’t hear anything. Tap the mic and try again.", "audio-capture": "No microphone found. Check your input device.", network: "The speech service is unreachable (offline?). Type instead.", aborted: null, "language-not-supported": "Your browser doesn’t support this speech language." }; const msg = m[e.error]; if (msg !== null) setError(msg ?? "Speech error: " + e.error); };
    r.onend = () => { setListening(false); stopMeter(); recRef.current = null; if (!failed && fin.trim()) { const t = fin.trim(); setInterim(""); cb.current(t, conf); } else if (!failed) { setInterim(""); setError("I couldn’t make that out. Please say it again."); } };
    try { r.start(); } catch { setError("Couldn’t start the microphone. Try again."); }
  }, [startMeter, stopMeter, stopSpeak, startWhisper]);
  const stop = useCallback(() => { wRef.current?.stop(); try { recRef.current?.stop(); } catch {} }, []);
  useEffect(() => () => { try { recRef.current?.abort(); } catch {} stopMeter(); if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel(); }, [stopMeter]);
  return { transcribing, supported: supported || !!opts.whisper, ttsSupported, listening, speaking, interim, error, setError, noisy, level, start, stop, speak, stopSpeak };
}
