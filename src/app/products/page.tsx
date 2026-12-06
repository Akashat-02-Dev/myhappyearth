"use client";

// Global Components
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

// Modular Products Components
import ProductsHero from '@/components/products/ProductsHero';
import OurJourneySection from '@/components/products/OurJourneySection';

export default function ProductsPage() {
  return (
    <main className="relative w-full bg-[#F9F8F4] min-h-screen flex flex-col">
      <Navbar invert={false} />

      {/* Component 1: Products Hero Section */}
      <ProductsHero />

      {/* Component 3: Split CTA Journey Section */}
      <OurJourneySection />
      


      {/* Component 4: Standard Footer */}
      <Footer />

    </main>
  );
}