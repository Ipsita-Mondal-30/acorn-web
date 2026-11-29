import { NextResponse } from "next/server";
import { pairing, tgConfigured } from "@/lib/server/telegram";
import { llmOn } from "@/lib/server/claude";
export const dynamic = "force-dynamic";
export async function GET() {
  const t = tgConfigured() ? pairing() : null;
  return NextResponse.json({ llm: llmOn(), digestHour: +(process.env.DIGEST_HOUR ?? 9), telegram: t ? { configured: true, paired: t.paired, username: t.username ?? null, code: t.paired ? null : t.code } : { configured: false } });
}
