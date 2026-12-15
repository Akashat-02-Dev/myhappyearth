// src/components/admin/BlogTab.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { BlogPost } from "@/data/blogData";
import { Edit2, Trash2, Plus, X, Loader2, Upload } from "lucide-react";
import { uploadAdminImage } from "./uploadAdminImage";

export default function BlogTab({
  onUnauthorized,
}: {
  onUnauthorized?: () => void;
}) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    category: "Circular Living",
    heroImage: "",
    authorName: "My Happy Earth",
    readTime: "4 min read",
    content: "",
    linkedinLink: "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingHero, setIsUploadingHero] = useState(false);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/blogs", { credentials: "include" });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = await res.json();
      setPosts(data.posts || []);
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/blogs", { credentials: "include" });
        if (cancelled) return;
        if (res.status === 401) {
          onUnauthorized?.();
          return;
        }
        const data = await res.json();
        if (!cancelled) setPosts(data.posts || []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onUnauthorized]);

  const handleDelete = async (id: string | undefined) => {
    if (!id) return;
    if (!window.confirm("Are you sure you want to delete this blog post?")) return;
    const res = await fetch(`/api/admin/blogs?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.status === 401) {
      onUnauthorized?.();
      return;
    }
    if (res.ok) fetchPosts();
  };

  const openModal = (post: BlogPost | null = null) => {
    setEditingPost(post);
    if (post) {
      const rawContent = post.sections
        .map((s) => s.paragraphs.join("\n\n"))
        .join("\n\n");
      setFormData({
        title: post.title,
        category: post.category,
        heroImage: post.heroImage,
        authorName: post.authorName,
        readTime: post.readTime,
        content: rawContent,
        linkedinLink: post.linkedinLink || "",
      });
    } else {
      setFormData({
        title: "",
        category: "Circular Living",
        heroImage: "",
        authorName: "My Happy Earth",
        readTime: "4 min read",
        content: "",
        linkedinLink: "",
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch("/api/admin/blogs", {
        method: editingPost?.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: editingPost?.id,
          ...formData,
        }),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error("Save failed");
      await fetchPosts();
      setIsModalOpen(false);
    } catch {
      alert("Failed to save blog post.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#1C3A2F]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-extrabold text-[#1C3A2F]">
          Journal Manager
        </h2>
        <button
          type="button"
          onClick={() => openModal()}
          className="flex items-center gap-2 bg-[#C85A32] hover:bg-[#B04A25] text-white px-5 py-2.5 rounded-full font-bold text-sm transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Write New Post
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-xs border border-[#1C3A2F]/10 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[750px]">
          <thead>
            <tr className="bg-[#F9F8F4] text-[#1C3A2F]/65 border-b border-[#1C3A2F]/10 text-xs uppercase">
              <th className="p-4 font-bold">Article Info</th>
              <th className="p-4 font-bold">Category</th>
              <th className="p-4 font-bold">Date</th>
              <th className="p-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id} className="border-b border-[#1C3A2F]/6">
                <td className="p-4 flex items-center gap-3.5">
                  <div className="w-14 h-11 rounded-xl bg-[#F9F8F4] overflow-hidden flex-shrink-0 border border-[#1C3A2F]/10">
                    <img
                      src={post.heroImage || "/images/blog/blog-hero.jpeg"}
                      alt={post.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="font-bold text-[#1C3A2F] max-w-[280px] truncate">
                    {post.title}
                  </div>
                </td>
                <td className="p-4">
                  <span className="bg-[#E4EFE9] text-[#1C3A2F] px-3 py-1 rounded-full text-xs font-bold">
                    {post.category}
                  </span>
                </td>
                <td className="p-4 text-xs text-[#1C3A2F]/70">{post.date}</td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openModal(post)}
                      className="p-2 text-[#1C3A2F] hover:bg-[#E4EFE9] rounded-xl cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id)}
                      className="p-2 text-[#C85A32] hover:bg-red-50 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {posts.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-[#1C3A2F]/50 italic">
                  No blog posts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-[#1C3A2F]/45 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-[#1C3A2F]/10 flex justify-between items-center bg-[#F9F8F4]">
              <h2 className="text-xl font-extrabold text-[#1C3A2F]">
                {editingPost ? "Edit Post" : "Write New Post"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-[#1C3A2F]/60 hover:text-[#C85A32] rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Article Title
                </label>
                <input
                  required
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Category
                </label>
                <input
                  required
                  type="text"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Read Time
                </label>
                <input
                  required
                  type="text"
                  value={formData.readTime}
                  onChange={(e) =>
                    setFormData({ ...formData, readTime: e.target.value })
                  }
                  className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Hero Image URL or Upload
                </label>
                <div className="flex gap-2.5 items-center">
                  <input
                    required
                    type="text"
                    value={formData.heroImage}
                    onChange={(e) =>
                      setFormData({ ...formData, heroImage: e.target.value })
                    }
                    className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                  />
                  <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-xs font-bold text-[#1C3A2F] hover:bg-[#E4EFE9] cursor-pointer shrink-0">
                    {isUploadingHero ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {isUploadingHero ? "Uploading..." : "Upload"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={isUploadingHero}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setIsUploadingHero(true);
                        try {
                          const url = await uploadAdminImage(
                            file,
                            "blogs",
                            onUnauthorized
                          );
                          if (url) {
                            setFormData((prev) => ({ ...prev, heroImage: url }));
                          }
                        } catch (err) {
                          alert(
                            err instanceof Error
                              ? err.message
                              : "Failed to upload image."
                          );
                        } finally {
                          setIsUploadingHero(false);
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Article Content
                </label>
                <textarea
                  required
                  rows={8}
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                />
              </div>
              <div className="md:col-span-2 flex justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-full text-sm font-bold text-[#1C3A2F]/70 hover:bg-[#F9F8F4] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-full text-sm font-bold text-white bg-[#C85A32] hover:bg-[#B04A25] disabled:opacity-70 cursor-pointer"
                >
                  {isSaving ? "Publishing..." : "Publish Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
