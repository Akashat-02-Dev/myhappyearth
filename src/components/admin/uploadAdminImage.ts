// src/components/admin/uploadAdminImage.ts

export async function uploadAdminImage(
  file: File,
  folder: "products" | "blogs",
  onUnauthorized?: () => void
): Promise<string | null> {
  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);

  const res = await fetch("/api/admin/upload", {
    method: "POST",
    credentials: "include",
    body,
  });

  if (res.status === 401) {
    onUnauthorized?.();
    return null;
  }

  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };
  if (!res.ok || !data.url) {
    throw new Error(data.error || "Image upload failed.");
  }

  return data.url;
}
