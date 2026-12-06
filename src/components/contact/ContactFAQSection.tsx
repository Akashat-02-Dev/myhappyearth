// src/components/contact/ContactFAQSection.tsx
import React, { useState } from "react";
import Link from "next/link";
import FAQList from "./FAQList";
import { faqData } from "@/data/faqData";

const ContactFAQSection: React.FC = () => {
  const [expandedId, setExpandedId] = useState<number | null>(1);

  const handleFAQToggle = (id: number) => {
    setExpandedId((prevId) => (prevId === id ? null : id));
  };

  return (
    <section className="w-full bg-[#F9F8F4] py-8 px-6 md:px-12 lg:px-24 flex flex-col items-center">
      <div className="max-w-5xl w-full flex flex-col items-center">
        <div className="text-center mb-12 space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-bold uppercase tracking-wider">
            Support &amp; Dispatch Answers
          </span>
          <h2 className="font-extrabold text-[#1C3A2F] text-3xl md:text-5xl tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="bg-[#1C3A2F] rounded-3xl border border-[#1C3A2F]/10 p-6 md:p-10 lg:p-12 w-full shadow-xl">
          <FAQList
            data={faqData}
            expandedId={expandedId}
            onToggle={handleFAQToggle}
          />
        </div>

        <div className="text-center mt-14 flex flex-col items-center gap-4">
          <p className="font-medium text-base text-[#1C3A2F]/80">
            Still have questions? Our Sydney &amp; Brisbane team responds within 8 business hours.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/contact"
              className="bg-[#C85A32] hover:bg-[#B04A25] text-white text-sm font-bold px-8 py-3.5 rounded-full shadow-sm transition-colors"
            >
              Send Us a Message
            </Link>
            <Link
              href="/products/shop?path=personal"
              className="bg-[#E4EFE9] hover:bg-[#1C3A2F] hover:text-white text-[#1C3A2F] text-sm font-bold px-8 py-3.5 rounded-full transition-colors"
            >
              Browse Sustainable Swaps
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactFAQSection;
