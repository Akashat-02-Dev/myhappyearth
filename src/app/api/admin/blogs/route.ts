// src/app/api/admin/blogs/route.ts
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  addBlogPost,
  deleteBlogPost,
  generateSlug,
  updateBlogPost,
  type BlogPost,
} from "@/data/blogData";
import { isFirebaseConfigured } from "@/lib/env";
import { fetchBlogPosts } from "@/lib/repositories/catalog";
import { requireAdminRequest } from "@/lib/security/adminAuth";
import {
  isValidUuid,
  sanitizeSafeUrl,
  sanitizeText,
} from "@/lib/security/sanitize";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

function revalidateBlogPaths(slug?: string) {
  revalidatePath("/impact");
  if (slug) {
    revalidatePath(`/impact/${slug}`);
  }
}

function sanitizeBlogPayload(raw: Record<string, unknown>): Omit<BlogPost, "id"> {
  const title = sanitizeText(raw.title, 180);
  const content = typeof raw.content === "string" ? raw.content : "";
  const paragraphs = content
    .split("\n")
    .map((p) => sanitizeText(p, 4000))
    .filter(Boolean);

  return {
    title,
    slug: generateSlug(title),
    category: sanitizeText(raw.category, 60) || "Circular Living",
    heroImage: sanitizeSafeUrl(raw.heroImage, "/images/blog/blog-hero.jpeg"),
    authorName: sanitizeText(raw.authorName, 80) || "My Happy Earth",
    authorImage: "/logo.png",
    date: new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    readTime: sanitizeText(raw.readTime, 40) || "4 min read",
    linkedinLink: raw.linkedinLink ? sanitizeSafeUrl(raw.linkedinLink, "") : "",
    sections:
      Array.isArray(raw.sections) && raw.sections.length > 0
        ? (raw.sections as BlogPost["sections"])
        : [{ heading: "Article Content", paragraphs }],
  };
}

export async function GET(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const posts = await fetchBlogPosts();
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const sanitized = sanitizeBlogPayload(body);
    if (!sanitized.title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }

    let firebaseId: string | undefined;
    if (isFirebaseConfigured()) {
      try {
        firebaseId = await addBlogPost(sanitized);
      } catch (err) {
        console.warn("Firebase addBlogPost skipped:", err);
      }
    }

    let createdId = firebaseId || `blog-${Date.now()}`;
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("blog_posts")
        .upsert(
          {
            slug: sanitized.slug || `post-${Date.now()}`,
            legacy_firebase_id: firebaseId ?? null,
            category: sanitized.category,
            title: sanitized.title,
            hero_image: sanitized.heroImage,
            author_name: sanitized.authorName,
            author_image: sanitized.authorImage,
            linkedin_link: sanitized.linkedinLink || null,
            published_date: new Date().toISOString().slice(0, 10),
            read_time: sanitized.readTime,
            sections: sanitized.sections,
            is_published: true,
          },
          { onConflict: "slug" }
        )
        .select("id")
        .single();
      if (error) throw error;
      createdId = data.id as string;
    }

    revalidateBlogPaths(sanitized.slug);
    return NextResponse.json(
      { id: createdId, post: { id: createdId, ...sanitized } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/blogs failed:", error);
    return NextResponse.json(
      { error: "Failed to publish blog post." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = sanitizeText(body.id, 128);
    if (!id) {
      return NextResponse.json({ error: "Post id is required." }, { status: 400 });
    }

    const sanitized = sanitizeBlogPayload(body);
    const supabase = getSupabaseAdminClient();
    let legacyFbId = !id.startsWith("blog-") && !isValidUuid(id) ? id : "";

    if (supabase) {
      const lookupCol = isValidUuid(id) ? "id" : "legacy_firebase_id";
      const { data: existing } = await supabase
        .from("blog_posts")
        .select("id, slug, legacy_firebase_id")
        .eq(lookupCol, id)
        .maybeSingle();

      if (existing) {
        legacyFbId = legacyFbId || (existing.legacy_firebase_id as string) || "";
        const { error } = await supabase
          .from("blog_posts")
          .update({
            category: sanitized.category,
            title: sanitized.title,
            hero_image: sanitized.heroImage,
            author_name: sanitized.authorName,
            linkedin_link: sanitized.linkedinLink || null,
            read_time: sanitized.readTime,
            sections: sanitized.sections,
          })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("blog_posts").upsert(
          {
            slug: sanitized.slug || `post-${Date.now()}`,
            legacy_firebase_id: legacyFbId || null,
            category: sanitized.category,
            title: sanitized.title,
            hero_image: sanitized.heroImage,
            author_name: sanitized.authorName,
            author_image: sanitized.authorImage,
            linkedin_link: sanitized.linkedinLink || null,
            published_date: new Date().toISOString().slice(0, 10),
            read_time: sanitized.readTime,
            sections: sanitized.sections,
            is_published: true,
          },
          { onConflict: "slug" }
        );
        if (error) throw error;
      }
    }

    if (legacyFbId && isFirebaseConfigured()) {
      try {
        await updateBlogPost(legacyFbId, sanitized);
      } catch (err) {
        console.warn("Firebase updateBlogPost skipped:", err);
      }
    }

    revalidateBlogPaths(sanitized.slug);
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("PATCH /api/admin/blogs failed:", error);
    return NextResponse.json(
      { error: "Failed to update blog post." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const id = sanitizeText(searchParams.get("id"), 128);
    if (!id) {
      return NextResponse.json({ error: "Post id is required." }, { status: 400 });
    }

    let legacyFbId = !id.startsWith("blog-") && !isValidUuid(id) ? id : "";
    let slug: string | undefined;

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const lookupCol = isValidUuid(id) ? "id" : "legacy_firebase_id";
      const { data: existing } = await supabase
        .from("blog_posts")
        .select("id, slug, legacy_firebase_id")
        .eq(lookupCol, id)
        .maybeSingle();

      if (existing) {
        slug = existing.slug as string;
        legacyFbId = legacyFbId || (existing.legacy_firebase_id as string) || "";
        await supabase.from("blog_posts").delete().eq("id", existing.id);
      }
    }

    if (legacyFbId && isFirebaseConfigured()) {
      try {
        await deleteBlogPost(legacyFbId);
      } catch (err) {
        console.warn("Firebase deleteBlogPost skipped:", err);
      }
    }

    revalidateBlogPaths(slug);
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/admin/blogs failed:", error);
    return NextResponse.json(
      { error: "Failed to delete blog post." },
      { status: 500 }
    );
  }
}
