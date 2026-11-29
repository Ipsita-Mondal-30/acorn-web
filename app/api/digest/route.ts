import { NextResponse } from "next/server";
import { buildDigest, digestText } from "@/lib/server/digest";
export const dynamic = "force-dynamic";
export async function GET() { const d = buildDigest(); return NextResponse.json({ ...d, text: digestText(d) }); }
