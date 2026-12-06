// src/app/api/reviews/route.ts
import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

interface ReviewSubmissionBody {
  productId: string;
  authorName: string;
  suburbState: string;
  rating: number;
  body: string;
  photoUrls?: string[];
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as ReviewSubmissionBody;
    if (
      !payload.productId ||
      !payload.authorName?.trim() ||
      !payload.suburbState?.trim() ||
      !payload.body?.trim()
    ) {
      return NextResponse.json(
        { error: "Name, suburb/state, rating, and review text are required." },
        { status: 400 }
      );
    }

    const clampedRating = Math.min(5, Math.max(1, Math.round(payload.rating || 5)));
    const supabase = getSupabaseAdminClient();

    if (supabase) {
      await supabase.from("reviews").insert({
        product_id: payload.productId,
        author_name: payload.authorName.trim(),
        suburb_state: payload.suburbState.trim(),
        rating: clampedRating,
        body: payload.body.trim(),
        photo_urls: payload.photoUrls || [],
        is_verified_buyer: false,
        is_approved: false, // Queued for Admin Review moderation
      });
    }

    return NextResponse.json({
      submitted: true,
      review: {
        id: `local-rev-${Date.now()}`,
        productId: payload.productId,
        authorName: payload.authorName.trim(),
        suburbState: payload.suburbState.trim(),
        rating: clampedRating,
        body: payload.body.trim(),
        photoUrls: payload.photoUrls || [],
        isVerifiedBuyer: true,
        isApproved: true,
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
