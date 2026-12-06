// src/app/legal/page.tsx
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Link from "next/link";

export default function LegalPage() {
  return (
    <main className="min-h-screen flex flex-col bg-[#F9F8F4] text-[#1C3A2F]">
      <Navbar invert={true} permanentInvert={true} />

      <div className="flex-grow pt-36 pb-24 px-6 md:px-12 max-w-4xl mx-auto w-full space-y-10">
        <div className="space-y-2">
          <span className="px-3 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-bold uppercase tracking-wider">
            Australian Consumer Law &amp; Policies
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold">
            Privacy, Terms &amp; Environmental Claims
          </h1>
          <p className="text-sm text-[#1C3A2F]/70">
            My Happy Earth Australia • Thornleigh NSW 2120 &amp; Holmview QLD 4207
          </p>
        </div>

        <section className="p-6 md:p-8 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-3">
          <h2 className="text-xl font-bold">1. GST-Inclusive AUD Pricing &amp; Tax Invoices</h2>
          <p className="text-sm text-[#1C3A2F]/80 leading-relaxed">
            All prices displayed across My Happy Earth are in Australian Dollars (A$) and include 10% Goods and Services Tax (GST) in accordance with Australian Consumer Law. Orders of A$82.50 or more automatically include an ATO-compliant Tax Invoice displaying our registered ABN.
          </p>
        </section>

        <section className="p-6 md:p-8 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-3">
          <h2 className="text-xl font-bold">2. 30-Day Love-It Guarantee &amp; Returns</h2>
          <p className="text-sm text-[#1C3A2F]/80 leading-relaxed">
            If an everyday swap doesn&apos;t work in your home, contact{" "}
            <a href="mailto:hello@myhappyearth.com.au" className="underline text-[#C85A32]">
              hello@myhappyearth.com.au
            </a>{" "}
            within 30 days of delivery for a prepaid Australia Post return label and full refund or replacement, alongside your statutory guarantees under the Australian Consumer Law.
          </p>
        </section>

        <section className="p-6 md:p-8 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-3">
          <h2 className="text-xl font-bold">3. ACCC Environmental &amp; Compostability Claims</h2>
          <p className="text-sm text-[#1C3A2F]/80 leading-relaxed">
            We substantiate product sustainability disclosures with explicit material compositions and independent standards (such as AS 5810 Home Compostable, AS 4736 Commercial Compostable, and FSC 100%). Household plastic replacement counts shown in the Cart Drawer and Quiz are estimates based on typical household usage compared against single-use equivalents.
          </p>
          <Link href="/our-impact" className="inline-block text-sm font-bold text-[#C85A32] hover:underline">
            View our full Eco-Proof methodology →
          </Link>
        </section>

        <section className="p-6 md:p-8 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-3">
          <h2 className="text-xl font-bold">4. Privacy Policy</h2>
          <p className="text-sm text-[#1C3A2F]/80 leading-relaxed">
            Personal details collected at checkout or via our Customer Portal are used solely to dispatch orders via Australia Post, manage Subscribe &amp; Save deliveries, process payments securely through Stripe Australia, and send requested service updates. We never sell personal data.
          </p>
        </section>
      </div>

      <Footer />
    </main>
  );
}
