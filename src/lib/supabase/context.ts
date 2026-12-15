// src/lib/supabase/context.ts
import { createServerClient } from "@supabase/ssr";
import { fromSupabaseUrl, type AuthModeWithKey, type SupabaseContext, type SupabaseEnv } from "@supabase/server";
import { createAdminClient, createContextClient, verifyCredentials } from "@supabase/server/core";
import { cookies } from "next/headers";
import {
  getSupabaseJwksUrl,
  getSupabasePublishableKey,
  getSupabaseSecretKey,
  getSupabaseUrl,
} from "@/lib/env";

function resolveSupabaseServerEnv(): Partial<SupabaseEnv> {
  const url = getSupabaseUrl();
  const publishableKey = getSupabasePublishableKey();
  const secretKey = getSupabaseSecretKey();
  const jwksUrl = getSupabaseJwksUrl();

  let jwks: SupabaseEnv["jwks"] = null;
  if (process.env.SUPABASE_JWKS) {
    try {
      const parsed = JSON.parse(process.env.SUPABASE_JWKS);
      jwks = Array.isArray(parsed) ? { keys: parsed } : parsed;
    } catch {
      jwks = null;
    }
  } else if (jwksUrl && jwksUrl.startsWith("https://")) {
    jwks = new URL(jwksUrl);
  }

  return {
    url: url ?? undefined,
    publishableKeys: publishableKey ? { default: publishableKey } : {},
    secretKeys: secretKey ? { default: secretKey } : {},
    jwks,
  };
}

/**
 * Composes @supabase/ssr session cookies with @supabase/server JWT verification
 * (JWKS + project issuer pinning) and RLS-scoped / admin clients for Server
 * Components and Route Handlers.
 */
export async function createSupabaseServerContext(
  options: { auth?: AuthModeWithKey | AuthModeWithKey[] } = { auth: "user" }
): Promise<
  { data: SupabaseContext; error: null } | { data: null; error: Error }
> {
  const env = resolveSupabaseServerEnv();

  if (!env.url || !env.publishableKeys?.default) {
    return {
      data: null,
      error: new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY"),
    };
  }

  const cookieStore = await cookies();
  const ssrClient = createServerClient(env.url, env.publishableKeys.default, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options: cookieOpts }) =>
            cookieStore.set(name, value, cookieOpts)
          );
        } catch {
          // Server Components cannot mutate cookies; proxy refreshes sessions.
        }
      },
    },
  });

  const {
    data: { session },
  } = await ssrClient.auth.getSession();
  const token = session?.access_token ?? null;

  const { data: auth, error } = await verifyCredentials(
    { token, apikey: null },
    {
      auth: options.auth ?? "user",
      issuer: fromSupabaseUrl(env.url),
      env,
    }
  );

  if (error || !auth) {
    return {
      data: null,
      error: error ?? new Error("Supabase credential verification failed"),
    };
  }

  const supabase = createContextClient({
    auth: { token: auth.token },
    env,
  });

  const supabaseAdmin = env.secretKeys?.default
    ? createAdminClient({ env })
    : (null as unknown as ReturnType<typeof createAdminClient>);

  return {
    data: {
      supabase,
      supabaseAdmin,
      userClaims: auth.userClaims,
      jwtClaims: auth.jwtClaims,
      authMode: auth.authMode,
    },
    error: null,
  };
}
