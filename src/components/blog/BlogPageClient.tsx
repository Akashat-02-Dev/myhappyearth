// src/components/blog/BlogPageClient.tsx
"use client";

import React, { useMemo, useState } from "react";
import BlogCard from "@/components/blog/BlogCard";
import type { BlogPostRecord } from "@/types/commerce";

export default function BlogPageClient({ posts }: { posts: BlogPostRecord[] }) {
  const [activeCategory, setActiveCategory] = useState("All");

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    posts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (activeCategory === "All") return posts;
    return posts.filter(
      (p) => p.category.toLowerCase() === activeCategory.toLowerCase()
    );
  }, [posts, activeCategory]);

  return (
    <>
      {/* Synchronized Category Filter Bar */}
      <div className="w-full bg-[#E4EFE9]/70 border-y border-[#1C3A2F]/10 py-6 px-4 md:px-8">
        <div className="max-w-6xl mx-auto flex items-center justify-center flex-wrap gap-3">
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-[#1C3A2F] text-white shadow-sm"
                    : "bg-white text-[#1C3A2F] border border-[#1C3A2F]/12 hover:border-[#C85A32]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtered Articles Grid */}
      <section className="w-full bg-[#F9F8F4] py-16 px-6 md:px-10 flex-grow">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#1C3A2F]">
              Latest Guides &amp; Editorials
            </h2>
            <p className="text-sm text-[#1C3A2F]/70 tabular-nums">
              Showing {filteredPosts.length} article
              {filteredPosts.length === 1 ? "" : "s"}
              {activeCategory !== "All" ? ` in ${activeCategory}` : ""}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPosts.map((post, idx) => (
              <BlogCard
                key={post.slug}
                slug={post.slug}
                category={post.category}
                image={post.heroImage}
                title={post.title}
                description={
                  post.sections[0]?.paragraphs[0] ||
                  "Read more about sustainable swaps in Australia..."
                }
                authorName={post.authorName}
                authorImage={post.authorImage}
                date={post.date}
                readTime={post.readTime}
                priority={idx < 3}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
