// src/app/api/contact/route.ts
import { NextResponse } from "next/server";
import { submitContactInquiry } from "@/data/contactData";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { isValidEmail, sanitizeText } from "@/lib/security/sanitize";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`contact:${ip}`, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many messages sent. Please wait before trying again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const name = sanitizeText(body.name, 100);
    const email = sanitizeText(body.email, 254);
    const subject = sanitizeText(body.subject, 160);
    const message = sanitizeText(body.message, 3000);

    if (!name || !isValidEmail(email) || !subject || !message) {
      return NextResponse.json(
        { error: "Valid name, email, subject, and message are required." },
        { status: 400 }
      );
    }

    const id = await submitContactInquiry({ name, email, subject, message });
    return NextResponse.json({ submitted: true, id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/contact failed:", error);
    return NextResponse.json({ error: "Failed to submit contact form." }, { status: 500 });
  }
}
