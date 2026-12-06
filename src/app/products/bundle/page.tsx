// src/app/products/bundle/page.tsx
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BundleBuilderClient from "@/components/bundle/BundleBuilderClient";
import { fetchProducts } from "@/lib/repositories/catalog";

export const revalidate = 300;

export default async function BundleBuilderPage() {
  const products = await fetchProducts();

  return (
    <main className="min-h-screen flex flex-col bg-[#F9F8F4]">
      <Navbar invert={true} permanentInvert={true} />
      <BundleBuilderClient products={products} />
      <Footer />
    </main>
  );
}
