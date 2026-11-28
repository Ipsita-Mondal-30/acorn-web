import { NextResponse } from "next/server";
import { health } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ ok: true, ...health() }); }
