"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";

const items = [["/", "Home"], ["/inbox", "Inbox"], ["/assistant", "Assistant"], ["/call", "Call"], ["/library", "Library"], ["/learn", "Learn"], ["/opportunities", "Opportunities"], ["/reminders", "Reminders"], ["/settings", "Settings"]];
export default function Nav() {
  const p = usePathname(); const { health } = useStore();
  return (
    <header className="sticky top-0 z-10 px-3 pt-3">
      <div className="navpill mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[28px] px-5 py-2.5">
        <Link href="/" className="display flex items-center gap-2 text-2xl"><span aria-hidden>🌰</span><span>acorn</span></Link>
        <nav className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto" aria-label="Main">
          {items.map(([h, l]) => { const on = h === "/" ? p === "/" : p.startsWith(h);
            return <Link key={h} href={h} className={`whitespace-nowrap rounded-full border-2 px-3 py-1 text-[13px] font-semibold ${on ? "border-bark bg-sun" : "border-transparent text-bark/75 hover:text-bark"}`}>{l}</Link>; })}
        </nav>
        <div className="flex gap-1.5 text-[10px] font-semibold uppercase tracking-wider"><span className={`rounded-full border-2 border-bark px-2.5 py-0.5 ${health.whisper ? "bg-mint" : "bg-white"}`} title={health.whisper ? "Speech-to-text by your self-hosted Whisper" : "Using browser speech recognition"}>{health.whisper ? "Whisper" : "Browser STT"}</span><span className={`rounded-full border-2 border-bark px-2.5 py-0.5 ${health.llm ? "bg-mint" : "bg-white"}`}>{health.llm ? "Claude on" : "Claude key not set"}</span></div>
      </div>
    </header>
  );
}
