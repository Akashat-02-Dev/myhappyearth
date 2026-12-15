// src/lib/security/adminAuth.ts
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "mhe_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

interface AdminSessionPayload {
  sub: string;
  role: "admin";
  iat: number;
  exp: number;
  jti: string;
}

function getSessionSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;

  // Derive ephemeral server-only fallback from server secret if ADMIN_PASSWORD is set
  const adminPass = process.env.ADMIN_PASSWORD?.trim();
  if (adminPass && process.env.NODE_ENV !== "production") {
    return createHash("sha256")
      .update(`mhe-dev-session::${adminPass}`)
      .digest("hex");
  }
  return null;
}

/**
 * Returns true when server-side admin authentication env vars are configured.
 * Fails closed when credentials are missing.
 */
export function isAdminAuthConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_PASSWORD?.trim() && getSessionSecret()
  );
}

function sha256TimingEqual(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

/**
 * Constant-time credential verification against server-only env vars.
 */
export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUser = (process.env.ADMIN_USERNAME || "admin").trim();
  const expectedPass = process.env.ADMIN_PASSWORD?.trim();
  if (!expectedPass) return false;

  const userOk = sha256TimingEqual(username.trim(), expectedUser);
  const passOk = sha256TimingEqual(password, expectedPass);
  return userOk && passOk;
}

/**
 * Signs an HMAC-SHA256 admin session token.
 */
export function createAdminSessionToken(username: string): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    sub: username.trim(),
    role: "admin",
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
    jti: randomBytes(12).toString("hex"),
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

/**
 * Verifies an HMAC-SHA256 admin session token using constant-time comparison.
 */
export function verifyAdminSessionToken(token: string | undefined): AdminSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const secret = getSessionSecret();
  if (!secret) return null;

  const [encodedPayload, providedSig] = token.split(".");
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  const sigBufA = Buffer.from(providedSig);
  const sigBufB = Buffer.from(expectedSig);
  if (sigBufA.length !== sigBufB.length || !timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.role !== "admin" || typeof parsed.exp !== "number" || parsed.exp <= nowSec) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Reads and verifies the current HttpOnly admin session cookie from Next.js cookies().
 */
export async function getVerifiedAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

/**
 * CSRF protection: enforces that mutating requests originate from the same host.
 */
export function assertSameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const host = request.headers.get("host");
  const origin = request.headers.get("origin");
  if (!host) return false;

  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }

  return false;
}

export function getAdminCookieOptions() {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

/**
 * Shared guard for Admin API routes: enforces same-origin CSRF check on
 * mutating methods and verifies the HttpOnly HMAC admin session cookie.
 */
export async function requireAdminRequest(
  request: Request
): Promise<NextResponse | null> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return null;
}
