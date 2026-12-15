// src/lib/security/sanitize.ts

/**
 * Strips ASCII control characters, trims whitespace, and enforces max length.
 */
export function sanitizeText(value: unknown, maxLength = 500): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Escapes HTML special characters to prevent HTML/script injection in emails.
 */
export function escapeHtml(value: unknown): string {
  const str = typeof value === "string" ? value : String(value ?? "");
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Validates that an image/redirect URL uses only http(s) or a root-relative path.
 * Blocks javascript:, data:, vbscript:, and protocol-relative // URLs.
 */
export function sanitizeSafeUrl(
  value: unknown,
  fallback = "/products/organic-living.jpg"
): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Reject malformed URLs
  }

  return fallback;
}

/** Basic RFC-style email format check with length cap. */
export function isValidEmail(email: unknown): email is string {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  return (
    trimmed.length >= 5 &&
    trimmed.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
  );
}

/** Validates a 4-digit Australian postcode. */
export function isValidAuPostcode(postcode: unknown): boolean {
  if (typeof postcode !== "string") return false;
  return /^\d{4}$/.test(postcode.trim());
}

/** Validates standard UUID v1-v5 strings before querying UUID database columns. */
export function isValidUuid(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value.trim()
  );
}

/**
 * Safely serializes JSON-LD payloads inside <script type="application/ld+json">
 * by escaping '<' to prevent closing-tag XSS injection.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
