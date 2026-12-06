// src/app/impact/[slug]/page.tsx
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BlogDetailHeader from "@/components/blog/detail/BlogDetailHeader";
import BlogDetailHero from "@/components/blog/detail/BlogDetailHero";
import BlogDetailBody from "@/components/blog/detail/BlogDetailBody";
import RelatedArticles from "@/components/blog/detail/RelatedArticle";
import {
  fetchBlogPostBySlug,
  fetchRelatedBlogPosts,
} from "@/lib/repositories/catalog";

export const revalidate = 300;

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, relatedPosts] = await Promise.all([
    fetchBlogPostBySlug(slug),
    fetchRelatedBlogPosts(slug),
  ]);

  if (!post) {
    return (
      <main className="w-full min-h-screen bg-[#F9F8F4] flex flex-col text-[#1C3A2F]">
        <Navbar invert={true} permanentInvert={true} />
        <div className="flex-grow flex flex-col items-center justify-center text-center px-6 pt-36 pb-20">
          <h1 className="text-4xl font-extrabold mb-4">Article Not Found</h1>
          <p className="text-[#1C3A2F]/70 mb-8">
            We couldn&apos;t find the guide you&apos;re looking for.
          </p>
          <Link
            href="/impact"
            className="px-7 py-3.5 bg-[#C85A32] hover:bg-[#B04A25] text-white rounded-full font-bold text-sm transition"
          >
            Back to Journal
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="relative w-full bg-[#F9F8F4] min-h-screen flex flex-col">
      <Navbar invert={true} permanentInvert={true} />

      <div className="flex-grow pt-36 pb-16 px-4 md:px-10 lg:px-16 flex flex-col items-center">
        <div className="max-w-[1100px] w-full">
          <div className="w-full flex justify-start mb-8">
            <Link
              href="/impact"
              className="inline-flex items-center gap-2 text-[#1C3A2F] hover:text-[#C85A32] font-bold text-sm transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 transform group-hover:-translate-x-1 transition-transform" />
              Back to Journal
            </Link>
          </div>

          <BlogDetailHeader
            category={post.category}
            title={post.title}
            authorName={post.authorName}
            authorImage={post.authorImage}
            date={post.date}
            readTime={post.readTime}
          />
          <BlogDetailHero image={post.heroImage} title={post.title} />
          <BlogDetailBody sections={post.sections} />
          <RelatedArticles articles={relatedPosts} />
        </div>
      </div>
      <Footer />
    </main>
  );
}
