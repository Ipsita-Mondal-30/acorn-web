"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";

const items = [["/", "Home"], ["/assistant", "Assistant"], ["/library", "Library"], ["/learn", "Learn"], ["/opportunities", "Opportunities"], ["/reminders", "Reminders"], ["/settings", "Settings"]];
export default function Nav() {
  const p = usePathname(); const { llm } = useStore();
  return (
    <header className="sticky top-0 z-10 bg-[#1f1f1f]/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-4 pt-3">
        <Link href="/" className="display flex items-center gap-2 text-3xl"><span aria-hidden>🌰</span><span>A<span className="text-sun">C</span>ORN</span></Link>
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${llm ? "border-mint text-mint" : "border-sun text-sun"}`} title={llm ? "LLM-phrased answers enabled" : "No LLM key configured: rule-based on-device engine"}>{llm ? "LLM ON" : "DEMO ENGINE"}</span>
      </div>
      <nav className="mx-auto flex max-w-5xl justify-start gap-1 overflow-x-auto px-3 py-2 sm:justify-center" aria-label="Main">
        {items.map(([h, l]) => { const on = h === "/" ? p === "/" : p.startsWith(h);
          return <Link key={h} href={h} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${on ? "bg-sun text-[#1f1f1f]" : "text-bark/70 hover:text-bark"}`}>{l}</Link>; })}
      </nav>
    </header>
  );
}
