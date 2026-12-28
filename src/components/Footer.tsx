// src/components/Footer.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, Phone, MapPin, ShieldCheck, CheckCircle2 } from "lucide-react";

interface FooterLinkItem {
  label: string;
  href: string;
}

const SHOP_LINKS: FooterLinkItem[] = [
  { label: "Shop All Swaps", href: "/products/shop?path=personal" },
  { label: "Build a Swap Kit (-25%)", href: "/products/bundle" },
  { label: "Everyday Earth (Home)", href: "/products/personal" },
  { label: "Earth at Scale (B2B)", href: "/products/commercial" },
];

const EXPLORE_LINKS: FooterLinkItem[] = [
  { label: "Eco-Proof & Methodology", href: "/our-impact" },
  { label: "Journal & Guides", href: "/impact" },
  { label: "My Subscriptions & Orders", href: "/account" },
  { label: "Wholesale Enquiry", href: "/enquiry?type=wholesale" },
];

const SUPPORT_LINKS: FooterLinkItem[] = [
  { label: "FAQs", href: "/contact?view=faq" },
  { label: "Contact Us", href: "/contact" },
  { label: "30-Day Free Returns", href: "/legal" },
  { label: "Privacy & Terms", href: "/legal" },
];

function FooterLinkColumn({
  title,
  links,
}: {
  title: string;
  links: FooterLinkItem[];
}) {
  return (
    <div className="flex flex-col gap-5">
      <h4 className="text-xs font-bold uppercase tracking-widest text-[#E4EFE9]">
        {title}
      </h4>
      <div className="flex flex-col gap-3">
        {links.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="group relative text-[#F9F8F4]/75 hover:text-[#F9F8F4] text-sm transition-colors duration-200 w-fit"
          >
            <span className="relative py-0.5">
              {item.label}
              <span className="block h-[1px] w-0 group-hover:w-full bg-[#C85A32] transition-all duration-300" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Footer() {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  return (
    <footer className="w-full bg-[#1C3A2F] text-[#F9F8F4] pt-16 pb-8 px-6 md:px-12 lg:px-20 font-sans border-t border-white/10 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[460px] h-[460px] bg-[#E4EFE9]/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 mb-14">
          {/* Brand & Australian Warehouses */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div>
              <Link
                href="/"
                className="flex items-center text-[#F9F8F4] font-extrabold text-xl group w-fit mb-4"
              >
                <Image
                  src="/logo.png"
                  alt="My Happy Earth Logo"
                  width={160}
                  height={48}
                  loading="lazy"
                  className="w-auto h-12 object-contain"
                />
                <span className="font-serif italic ml-3 text-2xl tracking-wide">
                  my happy earth
                </span>
              </Link>

              <p className="text-[#F9F8F4]/75 text-sm leading-relaxed max-w-sm">
                Botanical, plastic-free household swaps designed for Australian homes. Dispatched same-day from Sydney NSW &amp; Brisbane QLD.
              </p>
            </div>

            <div className="flex flex-col gap-3 text-sm text-[#F9F8F4]/80">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E4EFE9] shrink-0 mt-1" />
                <span className="leading-relaxed text-xs sm:text-sm">
                  Sydney Hub: Thornleigh NSW 2120
                  <br />
                  Brisbane Hub: Holmview QLD 4207
                </span>
              </div>
              <a
                href="mailto:hello@myhappyearth.com.au"
                className="flex items-center gap-2.5 hover:text-[#E4EFE9] transition-colors w-fit text-xs sm:text-sm"
              >
                <Mail className="w-4 h-4 text-[#E4EFE9] shrink-0" />
                <span>hello@myhappyearth.com.au</span>
              </a>
              <a
                href="tel:+61469746076"
                className="flex items-center gap-2.5 hover:text-[#E4EFE9] transition-colors w-fit text-xs sm:text-sm tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#E4EFE9] shrink-0" />
                <span>+61 (0)469 746 076</span>
              </a>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://www.linkedin.com/company/greenwave-enterprises/posts/?feedView=all"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-[#C85A32] text-xs font-semibold transition-colors"
              >
                LinkedIn
              </a>
              <Link
                href="/enquiry?type=wholesale"
                className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-[#C85A32] text-xs font-semibold transition-colors"
              >
                B2B Partner Portal
              </Link>
            </div>
          </div>

          {/* Shop Column */}
          <div className="lg:col-span-2">
            <FooterLinkColumn title="Shop" links={SHOP_LINKS} />
          </div>

          {/* Explore Column */}
          <div className="lg:col-span-2">
            <FooterLinkColumn title="Explore" links={EXPLORE_LINKS} />
          </div>

          {/* Support Column */}
          <div className="lg:col-span-2">
            <FooterLinkColumn title="Support" links={SUPPORT_LINKS} />
          </div>

          {/* Newsletter Column */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#E4EFE9]">
              Join Aussie Swappers
            </h4>
            <p className="text-[#F9F8F4]/75 text-xs leading-relaxed">
              Get seasonal swap guides, AS 5810 tips, and 10% off your first bundle.
            </p>

            <form
              className="flex flex-col gap-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newsletterEmail.trim()) return;
                setNewsletterSubscribed(true);
                setNewsletterEmail("");
              }}
            >
              <div className="relative">
                <input
                  type="email"
                  placeholder="Email address"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  suppressHydrationWarning={true}
                  className="w-full bg-white/10 border border-white/15 px-4 py-3 pr-12 rounded-2xl text-xs text-[#F9F8F4] placeholder:text-[#F9F8F4]/45 focus:border-[#E4EFE9] outline-none"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1.5 bottom-1.5 aspect-square bg-[#C85A32] hover:bg-[#B04A25] text-white rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Subscribe to newsletter"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {newsletterSubscribed && (
                <p className="text-[11px] font-semibold text-[#E4EFE9] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Subscribed! Welcome to My Happy Earth.
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Australian Trust & Payment Strip */}
        <div className="py-4 px-5 rounded-2xl bg-white/5 border border-white/10 mb-8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#E4EFE9]">
          <span className="inline-flex items-center gap-2 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            GST-Inclusive AUD Pricing • 30-Day Love-It Free Australian Returns
          </span>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="px-2.5 py-1 rounded-full bg-white/10">AusPost Carbon-Neutral</span>
            <span className="px-2.5 py-1 rounded-full bg-[#B2FCE4] text-[#1C3A2F]">Afterpay</span>
            <span className="px-2.5 py-1 rounded-full bg-white/10">Apple Pay</span>
            <span className="px-2.5 py-1 rounded-full bg-white/10">Google Pay</span>
            <span className="px-2.5 py-1 rounded-full bg-white/10">Zip</span>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-[#F9F8F4]/60">
          <span>
            © {new Date().getFullYear()} My Happy Earth Australia. All rights reserved.
          </span>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <Link href="/legal" className="hover:text-[#F9F8F4] transition-colors">
              Privacy Policy
            </Link>
            <Link href="/legal" className="hover:text-[#F9F8F4] transition-colors">
              Terms &amp; ACL
            </Link>
            <Link href="/contact" className="hover:text-[#F9F8F4] transition-colors">
              Contact
            </Link>
            <Link href="/admin" className="hover:text-[#F9F8F4] transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
