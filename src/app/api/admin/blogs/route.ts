// src/app/api/admin/blogs/route.ts
import { NextResponse } from "next/server";
import {
  getBlogPosts,
  addBlogPost,
  updateBlogPost,
  deleteBlogPost,
  generateSlug,
  type BlogPost,
} from "@/data/blogData";
import { assertSameOrigin, getVerifiedAdminSession } from "@/lib/security/adminAuth";
import { sanitizeSafeUrl, sanitizeText } from "@/lib/security/sanitize";

async function authorize(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return null;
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
  const denied = await authorize(request);
  if (denied) return denied;

  const posts = await getBlogPosts();
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const sanitized = sanitizeBlogPayload(body);
    if (!sanitized.title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    const id = await addBlogPost(sanitized);
    return NextResponse.json({ id, post: { id, ...sanitized } }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/blogs failed:", error);
    return NextResponse.json({ error: "Failed to publish blog post." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = sanitizeText(body.id, 128);
    if (!id) {
      return NextResponse.json({ error: "Post id is required." }, { status: 400 });
    }
    const sanitized = sanitizeBlogPayload(body);
    await updateBlogPost(id, sanitized);
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("PATCH /api/admin/blogs failed:", error);
    return NextResponse.json({ error: "Failed to update blog post." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const id = sanitizeText(searchParams.get("id"), 128);
    if (!id) {
      return NextResponse.json({ error: "Post id is required." }, { status: 400 });
    }
    await deleteBlogPost(id);
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/admin/blogs failed:", error);
    return NextResponse.json({ error: "Failed to delete blog post." }, { status: 500 });
  }
}
