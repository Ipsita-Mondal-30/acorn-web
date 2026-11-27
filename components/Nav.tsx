"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";

const items = [["/", "🏠 Home"], ["/assistant", "🎙️ Assistant"], ["/library", "📚 Library"], ["/learn", "🧠 Learn"], ["/opportunities", "💼 Opportunities"], ["/reminders", "⏰ Reminders"], ["/settings", "⚙️ Settings"]];
export default function Nav() {
  const p = usePathname(); const { llm } = useStore();
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold"><span aria-hidden>🌰</span> Acorn</Link>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${llm ? "border-green-300 bg-green-50 text-green-800" : "border-amber-300 bg-amber-50 text-acorn-dark"}`} title={llm ? "LLM-phrased answers enabled" : "No LLM key configured: rule-based on-device engine"}>{llm ? "LLM on" : "DEMO ENGINE"}</span>
      </div>
      <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3" aria-label="Main">
        {items.map(([h, l]) => { const on = h === "/" ? p === "/" : p.startsWith(h);
          return <Link key={h} href={h} className={`whitespace-nowrap border-b-[3px] px-3 py-2 text-sm font-semibold ${on ? "border-acorn text-bark" : "border-transparent text-bark/60 hover:text-bark"}`}>{l}</Link>; })}
      </nav>
    </header>
  );
}
