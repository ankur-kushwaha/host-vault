import { NextRequest, NextResponse } from "next/server";

async function validSession(token: string, password: string, secret: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(`hostvault-session:${password}`));
  const expected = Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return token.length === expected.length && token === expected;
}

export async function middleware(request: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return NextResponse.next();

  const secret = process.env.APP_AUTH_SECRET || password;
  const token = request.cookies.get("hostvault_session")?.value;
  if (token && await validSession(token, password, secret)) return NextResponse.next();

  if (request.nextUrl.pathname === "/api/auth/login") return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (request.nextUrl.pathname === "/login") return NextResponse.next();

  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
