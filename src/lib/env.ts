// src/lib/env.ts

function cleanEnv(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim().replace(/^["']|["']$/g, "").trim();
  return trimmed || undefined;
}

/** Returns the Supabase project URL when configured (supports public or server-only env). */
export function getSupabaseUrl(): string | undefined {
  return cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL);
}

/** Returns the public Supabase publishable/anon key when configured. */
export function getSupabasePublishableKey(): string | undefined {
  return cleanEnv(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/** Server-only secret/service-role key (never exposed to browser bundles). */
export function getSupabaseSecretKey(): string | undefined {
  return cleanEnv(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

/** Returns the Supabase JWKS URL for asymmetric JWT verification. */
export function getSupabaseJwksUrl(): string | undefined {
  const explicit = cleanEnv(process.env.SUPABASE_JWKS_URL);
  if (explicit) {
    return explicit;
  }
  const url = getSupabaseUrl();
  return url ? `${url.replace(/\/+$/, "")}/auth/v1/.well-known/jwks.json` : undefined;
}

/** Returns true when public Supabase credentials are configured. */
export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabasePublishableKey());
}

/** Returns true when server-side Supabase secret/service-role credentials are configured. */
export function isSupabaseAdminConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseSecretKey());
}

/** Returns true when Stripe Australia secret key is configured. */
export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** Returns true when Stripe webhook signing secret is configured. */
export function isStripeWebhookConfigured(): boolean {
  return Boolean(process.env.STRIPE_WEBHOOK_SECRET);
}

/** Returns true when Firebase client credentials are configured. */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
}

/** Returns the canonical base URL for redirects and metadata. */
export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001";
}
