import { NextRequest, NextResponse } from "next/server";
// Optional protection: set ACORN_TOKEN and every page/API needs it (cookie from /login, or header x-acorn-token / Bearer).
const OPEN = ["/login", "/api/login", "/api/health", "/manifest.webmanifest", "/sw.js", "/icon-192.png", "/icon-512.png"];
export function middleware(req: NextRequest) {
  const token = process.env.ACORN_TOKEN; if (!token) return NextResponse.next();
  const p = req.nextUrl.pathname; if (OPEN.includes(p)) return NextResponse.next();
  const got = req.cookies.get("acorn_token")?.value || req.headers.get("x-acorn-token") || req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  let diff = got.length ^ token.length; for (let i = 0; i < token.length; i++) diff |= (got.charCodeAt(i) || 0) ^ token.charCodeAt(i);
  if (diff === 0) return NextResponse.next();
  if (p.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized — set the Acorn token" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
