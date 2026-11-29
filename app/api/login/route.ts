import { NextResponse } from "next/server";
export async function POST(req: Request) {
  const { token } = await req.json().catch(() => ({ token: "" }));
  if (!process.env.ACORN_TOKEN || token !== process.env.ACORN_TOKEN) return NextResponse.json({ error: "Wrong token" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set("acorn_token", token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
