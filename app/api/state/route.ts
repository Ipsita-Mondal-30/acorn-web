import { NextResponse } from "next/server";
import { db, persist, health } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export async function GET() { const d = db(); return NextResponse.json({ ...d, health: health() }); }
export async function DELETE() { const d = db(); d.memories = []; d.reminders = []; persist(); return NextResponse.json({ ok: true }); }
