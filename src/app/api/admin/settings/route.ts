// src/app/api/admin/settings/route.ts
import { NextResponse } from "next/server";
import { getShopSettings, saveShopSettings } from "@/data/settingsData";
import { assertSameOrigin, getVerifiedAdminSession } from "@/lib/security/adminAuth";
import { sanitizeText } from "@/lib/security/sanitize";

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

export async function GET(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  const settings = await getShopSettings();
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  try {
    const body = (await request.json()) as {
      categories?: unknown;
      materials?: unknown;
    };

    const categories = Array.isArray(body.categories)
      ? Array.from(
          new Set(body.categories.map((c) => sanitizeText(c, 60)).filter(Boolean))
        )
      : [];
    const materials = Array.isArray(body.materials)
      ? Array.from(
          new Set(body.materials.map((m) => sanitizeText(m, 60)).filter(Boolean))
        )
      : [];

    await saveShopSettings({ categories, materials });
    return NextResponse.json({ saved: true, settings: { categories, materials } });
  } catch (error) {
    console.error("PUT /api/admin/settings failed:", error);
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}
