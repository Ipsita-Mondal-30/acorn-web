"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ChatMsg, Memory, Reminder, Settings } from "./types";
import { seedMemories } from "./seed";
import { Ctx, Effect, Reply, respond } from "./engine";
import { useRouter } from "next/navigation";

const KEY = "acorn.v2";
const DEFAULT_SETTINGS: Settings = { lang: "en-IN", speak: true, rate: 1, autoListen: false };
interface Persisted { memories: Memory[]; reminders: Reminder[]; settings: Settings }
interface Store extends Persisted {
  hydrated: boolean; chat: ChatMsg[]; busy: boolean; llm: boolean;
  addMemory: (m: Memory) => void; updateMemory: (id: string, p: Partial<Memory>) => void; deleteMemory: (id: string) => void;
  addReminder: (r: Omit<Reminder, "id" | "done">) => void; patchReminder: (id: string, p: Partial<Reminder>) => void; deleteReminder: (id: string) => void;
  setSettings: (p: Partial<Settings>) => void; resetAll: () => void; clearMemories: () => void;
  send: (text: string, opts?: { confidence?: number }) => Promise<Reply | null>;
  pushAcorn: (text: string, extra?: Partial<ChatMsg>) => void;
  clearChat: () => void;
}
const Ctx_ = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx_); if (!s) throw new Error("StoreProvider missing"); return s; };

const freshReminders = (mems: Memory[]): Reminder[] =>
  mems.filter((m) => m.deadline).map((m) => { const d = new Date(m.deadline!); d.setDate(d.getDate() - 1); d.setHours(9, 0, 0, 0); return { id: "auto-" + m.id, title: "Apply: " + m.title, due: +d, done: false, memoryId: m.id, auto: true }; });

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [data, setData] = useState<Persisted>({ memories: [], reminders: [], settings: DEFAULT_SETTINGS });
  const [hydrated, setHydrated] = useState(false);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [llm, setLlm] = useState(false);
  const ctxRef = useRef<Ctx>({});
  const dataRef = useRef(data); dataRef.current = data;

  useEffect(() => {
    let d: Persisted | null = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
    if (!d) { const m = seedMemories(); d = { memories: m, reminders: freshReminders(m), settings: DEFAULT_SETTINGS }; }
    setData({ ...d, settings: { ...DEFAULT_SETTINGS, ...d.settings } }); setHydrated(true);
    fetch("/api/assistant").then((r) => r.json()).then((j) => setLlm(!!j.available)).catch(() => {});
  }, []);
  useEffect(() => { if (hydrated) localStorage.setItem(KEY, JSON.stringify(data)); }, [data, hydrated]);

  const up = (f: (d: Persisted) => Persisted) => setData((d) => f(d));
  const addMemory = useCallback((m: Memory) => up((d) => ({ ...d, memories: [m, ...d.memories], reminders: m.deadline ? [...d.reminders, ...freshReminders([m])] : d.reminders })), []);
  const addReminder = useCallback((r: Omit<Reminder, "id" | "done">) => up((d) => ({ ...d, reminders: [...d.reminders, { ...r, id: "r-" + Date.now(), done: false }] })), []);
  const pushAcorn = useCallback((text: string, extra: Partial<ChatMsg> = {}) => setChat((c) => [...c, { id: "a" + Date.now() + Math.random(), role: "acorn", text, ...extra }]), []);

  const applyEffects = useCallback((effects: Effect[] = []) => {
    for (const e of effects) {
      if (e.type === "addReminder") addReminder({ title: e.title, due: e.due, memoryId: e.memoryId });
      else if (e.type === "addMemory") addMemory(e.memory);
      else if (e.type === "navigate") router.push(e.href);
    }
  }, [addMemory, addReminder, router]);

  const send = useCallback(async (text: string, opts?: { confidence?: number }): Promise<Reply | null> => {
    const t = text.trim(); if (!t) return null;
    if (t.startsWith("__nav:")) { router.push(t.slice(6)); return null; }
    setChat((c) => [...c, { id: "u" + Date.now(), role: "user", text: t }]);
    setBusy(true);
    await new Promise((r) => setTimeout(r, 450)); // visible processing state
    try {
      if ((opts?.confidence ?? 1) < 0.6 && !ctxRef.current.pending) {
        ctxRef.current = { ...ctxRef.current, pending: { type: "confirmHeard", text: t } };
        const r: Reply = { text: `I’m not sure I heard that right. Did you say “${t}”? Say yes, repeat it, or edit the text below.`, say: `Did you say ${t}?`, ctx: ctxRef.current, follow: [["Yes, that’s right", "yes"]], listenAfter: true };
        pushAcorn(r.text, { follow: r.follow }); return r;
      }
      const d = dataRef.current;
      let reply = respond(t, ctxRef.current, { memories: d.memories, reminders: d.reminders });
      ctxRef.current = reply.ctx;
      // Optional LLM phrasing, strictly grounded in retrieved memories (server route holds the API key)
      if (llm && reply.cards?.length) {
        try {
          const ms = reply.cards.map((id) => d.memories.find((m) => m.id === id)).filter(Boolean) as Memory[];
          const r = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: t, lang: d.settings.lang, memories: ms.map((m) => ({ title: m.title, source: m.source, savedAt: m.savedAt, deadline: m.deadline, content: m.content.slice(0, 1200) })), draft: reply.text }) });
          const j = await r.json(); if (j.text) reply = { ...reply, text: j.text, say: j.text };
        } catch { /* keep local answer */ }
      }
      pushAcorn(reply.text, { cards: reply.cards, follow: reply.follow, sources: reply.sources });
      applyEffects(reply.effects);
      return reply;
    } catch (e) {
      console.error(e); pushAcorn("Sorry — something went wrong on my side. Please try again.", { error: true }); return null;
    } finally { setBusy(false); }
  }, [applyEffects, llm, pushAcorn, router]);

  const value = useMemo<Store>(() => ({
    ...data, hydrated, chat, busy, llm, addMemory, addReminder, pushAcorn, send,
    updateMemory: (id, p) => up((d) => ({ ...d, memories: d.memories.map((m) => (m.id === id ? { ...m, ...p } : m)) })),
    deleteMemory: (id) => up((d) => ({ ...d, memories: d.memories.filter((m) => m.id !== id), reminders: d.reminders.filter((r) => r.memoryId !== id) })),
    patchReminder: (id, p) => up((d) => ({ ...d, reminders: d.reminders.map((r) => (r.id === id ? { ...r, ...p } : r)) })),
    deleteReminder: (id) => up((d) => ({ ...d, reminders: d.reminders.filter((r) => r.id !== id) })),
    setSettings: (p) => up((d) => ({ ...d, settings: { ...d.settings, ...p } })),
    resetAll: () => { const m = seedMemories(); setData({ memories: m, reminders: freshReminders(m), settings: DEFAULT_SETTINGS }); setChat([]); ctxRef.current = {}; },
    clearMemories: () => up((d) => ({ ...d, memories: [], reminders: [] })),
    clearChat: () => { setChat([]); ctxRef.current = {}; },
  }), [data, hydrated, chat, busy, llm, addMemory, addReminder, pushAcorn, send]);
  return <Ctx_.Provider value={value}>{children}</Ctx_.Provider>;
}
