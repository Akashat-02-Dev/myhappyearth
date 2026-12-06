// src/app/impact/page.tsx
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BlogHero from "@/components/blog/BlogHero";
import BlogPageClient from "@/components/blog/BlogPageClient";
import { fetchBlogPosts } from "@/lib/repositories/catalog";

export const revalidate = 300;

export default async function BlogPage() {
  const posts = await fetchBlogPosts();

  return (
    <main className="relative w-full bg-[#F9F8F4] min-h-screen flex flex-col">
      <Navbar invert={false} />
      <BlogHero />
      <BlogPageClient posts={posts} />
      <Footer />
    </main>
  );
}
