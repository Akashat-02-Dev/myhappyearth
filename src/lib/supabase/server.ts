// src/lib/supabase/server.ts
import { createServerClient } from "@supabase/ssr";
import { createAdminClient } from "@supabase/server/core";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  getSupabasePublishableKey,
  getSupabaseSecretKey,
  getSupabaseUrl,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

/**
 * Creates a server-side Supabase client with the secret/service-role key for trusted
 * API routes, webhooks, and migration scripts. Returns null if unconfigured.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  const url = getSupabaseUrl()!;
  const secretKey = getSupabaseSecretKey()!;

  return createAdminClient({
    env: {
      url,
      secretKeys: { default: secretKey },
    },
  });
}

/**
 * Creates a cookie-less server-side read client using the publishable/anon key
 * when secret/service-role is absent (safe for static generation and cached reads).
 */
export function getSupabaseServerReadClient(): SupabaseClient | null {
  if (isSupabaseAdminConfigured()) {
    return getSupabaseAdminClient();
  }
  if (!isSupabaseConfigured()) {
    return null;
  }

  return createSupabaseClient(
    getSupabaseUrl()!,
    getSupabasePublishableKey()!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}

/**
 * Creates a cookie-aware SSR Supabase client for Server Components, Route Handlers,
 * and Server Actions that read or mutate authenticated user sessions.
 */
export async function createSupabaseServerClient(
  cookieStore?: Awaited<ReturnType<typeof cookies>>
): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const store = cookieStore ?? (await cookies());

  return createServerClient(
    getSupabaseUrl()!,
    getSupabasePublishableKey()!,
    {
      cookies: {
        getAll() {
          return store.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              store.set(name, value, options)
            );
          } catch {
            // Ignored when called from a Server Component; proxy refreshes sessions.
          }
        },
      },
    }
  );
}
