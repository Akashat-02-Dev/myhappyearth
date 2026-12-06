// src/app/api/admin/auth/session/route.ts
import { NextResponse } from "next/server";
import {
  getVerifiedAdminSession,
  isAdminAuthConfigured,
} from "@/lib/security/adminAuth";

export async function GET() {
  const session = await getVerifiedAdminSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    username: session?.sub || null,
    configured: isAdminAuthConfigured(),
  });
}
