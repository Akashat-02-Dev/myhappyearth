// src/app/api/admin/upload/route.ts
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/security/adminAuth";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const BUCKET_NAME = "product-images";
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

function matchesImageMagicBytes(buf: Uint8Array, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mime === "image/webp") {
    return (
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    );
  }
  if (mime === "image/avif") {
    return (
      buf[4] === 0x66 &&
      buf[5] === 0x74 &&
      buf[6] === 0x79 &&
      buf[7] === 0x70
    );
  }
  return false;
}

export async function POST(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase secret key is not configured on the server. Set SUPABASE_SECRET_KEY to upload images.",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");
    const folder = folderRaw === "blogs" ? "blogs" : "products";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_IMAGE_TYPES.get(file.type);
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, WebP, and AVIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Image file must be under 5 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    if (!matchesImageMagicBytes(bytes, file.type)) {
      return NextResponse.json(
        { error: "Invalid image file contents." },
        { status: 400 }
      );
    }

    // Ensure the public Storage bucket exists before uploading
    const { data: bucket } = await supabase.storage.getBucket(BUCKET_NAME);
    if (!bucket) {
      const { error: bucketErr } = await supabase.storage.createBucket(
        BUCKET_NAME,
        {
          public: true,
          fileSizeLimit: MAX_FILE_BYTES,
          allowedMimeTypes: Array.from(ALLOWED_IMAGE_TYPES.keys()),
        }
      );
      if (bucketErr && !bucketErr.message.toLowerCase().includes("already")) {
        throw bucketErr;
      }
    }

    const filePath = `${folder}/${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, bytes, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadErr) {
      throw uploadErr;
    }

    const { data: publicUrlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return NextResponse.json(
      {
        url: publicUrlData.publicUrl,
        path: filePath,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/upload failed:", error);
    return NextResponse.json(
      { error: "Failed to upload image to Supabase Storage." },
      { status: 500 }
    );
  }
}
