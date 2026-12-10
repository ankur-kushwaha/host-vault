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
  // Never render a page with a password left in the address bar. Credentials in
  // URLs can leak through browser history, logs, and referrer headers.
  if (request.nextUrl.searchParams.has("password")) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete("password");
    return NextResponse.redirect(cleanUrl, 303);
  }

  const password = process.env.APP_PASSWORD;
  if (!password) {
    const response = NextResponse.next();
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }

  const secret = process.env.APP_AUTH_SECRET || password;
  const token = request.cookies.get("hostvault_session")?.value;
  if (token && await validSession(token, password, secret)) {
    const response = NextResponse.next();
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }

  if (request.nextUrl.pathname === "/api/auth/login") {
    const response = NextResponse.next();
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (request.nextUrl.pathname === "/login") {
    const response = NextResponse.next();
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }

  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
