// src/app/api/enquiry/route.ts
import { NextResponse } from "next/server";
import { submitEnquiry } from "@/data/enquiryData";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { isValidEmail, sanitizeText } from "@/lib/security/sanitize";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`enquiry:${ip}`, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many enquiries sent. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const enquiryType = body.enquiryType === "Business" ? "Business" : "Individual";
    const companyName = sanitizeText(body.companyName, 120);
    const firstName = sanitizeText(body.firstName, 80);
    const lastName = sanitizeText(body.lastName, 80);
    const email = sanitizeText(body.email, 254);
    const phone = sanitizeText(body.phone, 40);
    const reference = sanitizeText(body.reference, 200);
    const message = sanitizeText(body.message, 3000);

    if (!firstName || !lastName || !isValidEmail(email) || !message) {
      return NextResponse.json(
        { error: "First name, last name, valid email, and message are required." },
        { status: 400 }
      );
    }

    const id = await submitEnquiry({
      enquiryType,
      companyName,
      firstName,
      lastName,
      email,
      phone,
      reference,
      message,
    });

    return NextResponse.json({ submitted: true, id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/enquiry failed:", error);
    return NextResponse.json({ error: "Failed to submit enquiry." }, { status: 500 });
  }
}
