import { NextResponse } from "next/server";
import { db, persist } from "@/lib/server/db";
export const dynamic = "force-dynamic";
/** Returns reminders that are due and not yet notified, and marks them notified (called by the extension / open web app). */
export async function POST() {
  const now = Date.now(); const due = db().reminders.filter((r) => !r.done && !r.notified && r.due <= now);
  due.forEach((r) => (r.notified = true)); if (due.length) persist(); return NextResponse.json({ due });
}
