import { NextResponse } from "next/server";
import { startCall, grade, hangup, schedule } from "@/lib/server/call";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!b || typeof b.action !== "string") return NextResponse.json({ error: "action required" }, { status: 400 });
  try {
    if (b.action === "start") { const r = await startCall(typeof b.topic === "string" ? b.topic : undefined); return NextResponse.json(r, { status: r.ok ? 200 : 422 }); }
    if (b.action === "grade") return NextResponse.json(await grade(String(b.q ?? ""), String(b.ideal ?? ""), String(b.said ?? "")));
    if (b.action === "hangup") return NextResponse.json(hangup(String(b.topic ?? ""), Number(b.answered) || 0, Number(b.total) || 0));
    if (b.action === "schedule") { const r = schedule(String(b.topic ?? ""), Number(b.due)); return NextResponse.json(r, { status: r.ok ? 200 : 400 }); }
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message.slice(0, 160) : "failed" }, { status: 502 }); }
  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
