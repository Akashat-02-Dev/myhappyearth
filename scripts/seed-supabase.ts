// scripts/seed-supabase.ts
/**
 * One-time idempotent migration & seed script for My Happy Earth (Phase 1).
 *
 * Reads existing categories from src/data/productsCategoriesData.tsx,
 * curated B2C seed products/reviews/blogs from src/data/catalogSeed.ts,
 * and (when Firebase credentials are available) existing Firestore `products`
 * and `blogs` documents, then upserts them into Supabase PostgreSQL.
 *
 * Usage:
 *   npm run db:seed:dry   # Preview migration counts without writing to Supabase
 *   npm run db:seed       # Upsert into provisioned Supabase project
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { initializeApp, getApps, getApp } from "firebase/app";
import { collection, getDocs, getFirestore } from "firebase/firestore";
import {
  SEED_BLOG_POSTS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from "../src/data/catalogSeed";
import { syncCatalogToSupabase } from "../src/lib/repositories/catalogSync";

function loadDotEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf-8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

async function countLegacyFirebaseData() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!apiKey || !projectId) {
    return { firebaseProductsCount: 0, firebaseBlogsCount: 0 };
  }

  try {
    const app = !getApps().length
      ? initializeApp({
          apiKey,
          authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
          projectId,
          storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
          messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
          appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        })
      : getApp();
    const db = getFirestore(app);

    const [prodSnap, blogSnap] = await Promise.all([
      getDocs(collection(db, "products")),
      getDocs(collection(db, "blogs")),
    ]);

    return {
      firebaseProductsCount: prodSnap.size,
      firebaseBlogsCount: blogSnap.size,
    };
  } catch (err) {
    console.warn("Firebase read skipped (offline or unavailable):", (err as Error).message);
    return { firebaseProductsCount: 0, firebaseBlogsCount: 0 };
  }
}

async function main() {
  loadDotEnvLocal();
  const isDryRun = process.argv.includes("--dry-run");
  const { firebaseProductsCount, firebaseBlogsCount } =
    await countLegacyFirebaseData();

  console.log("=== My Happy Earth Phase 1 Migration Preview ===");
  console.log(`Mode: ${isDryRun ? "DRY RUN (no DB writes)" : "LIVE SUPABASE UPSERT"}`);
  console.log(`Seed categories: ${SEED_CATEGORIES.length}`);
  console.log(`Seed B2C products: ${SEED_PRODUCTS.length}`);
  console.log(`Seed Aussie reviews: ${SEED_REVIEWS.length}`);
  console.log(`Seed blog posts: ${SEED_BLOG_POSTS.length}`);
  console.log(`Legacy Firebase products found: ${firebaseProductsCount}`);
  console.log(`Legacy Firebase blogs found: ${firebaseBlogsCount}`);

  if (isDryRun) {
    console.log("Dry run complete. Exiting without modifying Supabase.");
    process.exit(0);
  }

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceRoleKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "Missing SUPABASE_URL or SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY. Provision Supabase and set .env.local first, or run `npm run db:seed:dry`."
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const summary = await syncCatalogToSupabase(supabase, {
    includeFirebase: true,
  });
  console.log("Migration and seed completed successfully:", summary);
  process.exit(0);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
