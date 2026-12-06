// src/lib/supabase/server.ts
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/env";

/**
 * Creates a server-side Supabase client with the service role key for trusted
 * API routes, webhooks, and migration scripts. Returns null if unconfigured.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}

/**
 * Creates a server-side read client using the anon key when service role is absent.
 */
export function getSupabaseServerReadClient(): SupabaseClient | null {
  if (isSupabaseAdminConfigured()) {
    return getSupabaseAdminClient();
  }
  if (!isSupabaseConfigured()) {
    return null;
  }

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
