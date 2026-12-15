// src/app/api/reviews/route.ts
import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { isValidUuid, sanitizeSafeUrl, sanitizeText } from "@/lib/security/sanitize";

interface ReviewSubmissionBody {
  productId: string;
  authorName: string;
  suburbState: string;
  rating: number;
  body: string;
  photoUrls?: string[];
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`review:${ip}`, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many review submissions. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const payload = (await request.json()) as ReviewSubmissionBody;
    const productId = sanitizeText(payload.productId, 128);
    const authorName = sanitizeText(payload.authorName, 80);
    const suburbState = sanitizeText(payload.suburbState, 80);
    const reviewBody = sanitizeText(payload.body, 1500);
    const photoUrls = Array.isArray(payload.photoUrls)
      ? payload.photoUrls.slice(0, 4).map((u) => sanitizeSafeUrl(u, "")).filter(Boolean)
      : [];

    if (!productId || !authorName || !suburbState || !reviewBody) {
      return NextResponse.json(
        { error: "Name, suburb/state, rating, and review text are required." },
        { status: 400 }
      );
    }

    const clampedRating = Math.min(5, Math.max(1, Math.round(Number(payload.rating) || 5)));
    const supabase = getSupabaseAdminClient();

    if (supabase && isValidUuid(productId)) {
      const { error: insertError } = await supabase.from("reviews").insert({
        product_id: productId,
        author_name: authorName,
        suburb_state: suburbState,
        rating: clampedRating,
        body: reviewBody,
        photo_urls: photoUrls,
        is_verified_buyer: false,
        is_approved: false,
      });
      if (insertError) {
        console.error("Supabase review insert warning:", insertError.message);
      }
    }

    return NextResponse.json({
      submitted: true,
      review: {
        id: `local-rev-${Date.now()}`,
        productId,
        authorName,
        suburbState,
        rating: clampedRating,
        body: reviewBody,
        photoUrls,
        isVerifiedBuyer: false,
        isApproved: false,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("POST /api/reviews failed:", error);
    return NextResponse.json(
      { error: "Failed to submit review." },
      { status: 500 }
    );
  }
}
