// src/app/page.tsx
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import BestSellersCarousel from "@/components/home/BestSellersCarousel";
import CategoryPath from "@/components/products/OurJourneySection";
import ImpactStats from "@/components/ImpactStats";
import Testimonials from "@/components/Testimonials";
import Footer from "@/components/Footer";
import { fetchProducts } from "@/lib/repositories/catalog";

export const revalidate = 300;

export default async function Home() {
  const products = await fetchProducts();

  return (
    <main className="min-h-screen bg-[#F9F8F4] font-sans selection:bg-[#E4EFE9] selection:text-[#1C3A2F]">
      <Navbar />

      <div className="flex flex-col gap-y-16 md:gap-y-24 pb-0">
        <Hero />
        <BestSellersCarousel products={products} />
        <CategoryPath />
        <ImpactStats />
        <Testimonials />
      </div>

      <Footer />
    </main>
  );
}
