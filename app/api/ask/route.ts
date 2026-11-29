import { NextResponse } from "next/server";
import { runAsk, AskInput } from "@/lib/server/ask";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let b: Partial<AskInput>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Bad JSON" }, { status: 400 }); }
  if (!b.text?.toString().trim()) return NextResponse.json({ error: "text required" }, { status: 400 });
  return NextResponse.json(await runAsk({ text: b.text.toString(), ctx: b.ctx, page: b.page, screenshot: b.screenshot }));
}
