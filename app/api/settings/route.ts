import { NextResponse } from "next/server";
import { db, persist } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export async function PUT(req: Request) {
  const b = await req.json().catch(() => ({})); const s = db().settings;
  if (b.lang === "en-IN" || b.lang === "hi-IN") s.lang = b.lang;
  if (typeof b.speak === "boolean") s.speak = b.speak; if (typeof b.autoListen === "boolean") s.autoListen = b.autoListen;
  if (typeof b.rate === "number" && b.rate >= 0.5 && b.rate <= 2) s.rate = b.rate;
  persist(); return NextResponse.json(s);
}
