// src/app/api/admin/auth/login/route.ts
import { NextResponse } from "next/server";
import {
  assertSameOrigin,
  createAdminSessionToken,
  getAdminCookieOptions,
  isAdminAuthConfigured,
  verifyAdminCredentials,
} from "@/lib/security/adminAuth";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { sanitizeText } from "@/lib/security/sanitize";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`admin-login:${ip}`, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000, // 5 attempts per 15 minutes
  });

  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many login attempts. Please retry in ${Math.ceil(limit.retryAfterSeconds / 60)} minute(s).`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  if (!isAdminAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "Server admin credentials are not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD, and ADMIN_SESSION_SECRET in .env.local.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };
    const username = sanitizeText(body.username, 64);
    const password = typeof body.password === "string" ? body.password.slice(0, 128) : "";

    if (!username || !password || !verifyAdminCredentials(username, password)) {
      return NextResponse.json(
        { error: "Invalid Admin ID or Password." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(username);
    if (!token) {
      return NextResponse.json(
        { error: "Unable to issue admin session token." },
        { status: 500 }
      );
    }

    const response = NextResponse.json({
      authenticated: true,
      username,
    });
    const cookieOpts = getAdminCookieOptions();
    response.cookies.set(cookieOpts.name, token, cookieOpts);
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid login request." }, { status: 400 });
  }
}
