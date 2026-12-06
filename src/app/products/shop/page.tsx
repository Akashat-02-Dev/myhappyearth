// src/app/products/shop/page.tsx
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ShopContent from "@/components/shop/ShopContent";
import { fetchCategories, fetchProducts } from "@/lib/repositories/catalog";

export const revalidate = 300;

export default async function ShopPage() {
  const [products, categories] = await Promise.all([
    fetchProducts(),
    fetchCategories(),
  ]);

  return (
    <main className="relative w-full bg-[#F9F8F4] min-h-screen flex flex-col">
      <Navbar invert={true} permanentInvert={true} />
      <Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center pt-36 text-[#1C3A2F] font-semibold">
            Loading sustainable collection...
          </div>
        }
      >
        <ShopContent
          initialProducts={products}
          initialCategories={categories}
        />
      </Suspense>
      <Footer />
    </main>
  );
}
