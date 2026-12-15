// src/components/Navbar.tsx
"use client";

import Link from "next/link";
import { useState, useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import { Menu, X, ShoppingBag, Sparkles, User } from "lucide-react";
import AnnouncementBar from "@/components/AnnouncementBar";
import { useCartStore, computeCartSummary } from "@/store/useCartStore";

const emptySubscribe = () => () => {};

export default function Navbar({
  invert = false,
  forceScrolledState = false,
  permanentInvert = false,
  isLockedDark = false,
}: {
  invert?: boolean;
  forceScrolledState?: boolean;
  permanentInvert?: boolean;
  isLockedDark?: boolean;
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const { items, quizKitDiscountApplied, openCart, openQuiz } = useCartStore();
  const summary = computeCartSummary(items, quizKitDiscountApplied);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const activeScrolled = isScrolled || forceScrolledState;

  const isOverlayDark =
    !activeScrolled && !invert && !permanentInvert && !isLockedDark;

  const navBarClasses = isLockedDark
    ? "bg-[#1C3A2F]/90 backdrop-blur-md text-[#F9F8F4] border-b border-white/10 shadow-sm"
    : isOverlayDark
      ? "bg-[#1C3A2F]/25 backdrop-blur-md text-[#F9F8F4] border-b border-white/10"
      : "glass-panel text-[#1C3A2F] shadow-xs";

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50">
        <AnnouncementBar />
        <nav
          className={`flex items-center justify-between py-3.5 px-5 md:px-10 lg:px-16 transition-all duration-300 ${
            isMobileMenuOpen ? "bg-[#F9F8F4] text-[#1C3A2F]" : navBarClasses
          }`}
        >
          {/* Logo */}
          <Link
            href="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-2.5 flex-shrink-0 relative z-50"
          >
            <Image
              src="/logo.png"
              alt="My Happy Earth Logo"
              width={96}
              height={96}
              quality={100}
              priority
              className="w-auto h-8 md:h-10 object-contain"
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-7 text-sm font-semibold">
            <Link
              href="/products/shop?path=personal"
              className="hover:text-[#C85A32] transition-colors"
            >
              Shop Swaps
            </Link>
            <Link
              href="/products/bundle"
              className="hover:text-[#C85A32] transition-colors"
            >
              Build a Bundle
            </Link>
            <Link
              href="/our-impact"
              className="hover:text-[#C85A32] transition-colors"
            >
              Eco-Proof &amp; Impact
            </Link>
            <Link
              href="/products/commercial"
              className="hover:text-[#C85A32] transition-colors opacity-85"
            >
              Commercial (B2B)
            </Link>
            <Link
              href="/impact"
              className="hover:text-[#C85A32] transition-colors opacity-85"
            >
              Journal
            </Link>
          </div>

          {/* Right CTAs: Quiz + Account + Cart Badge */}
          <div className="flex items-center gap-2.5 sm:gap-3 relative z-50">
            <button
              type="button"
              onClick={openQuiz}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white text-xs md:text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Find Your Swap
            </button>

            <Link
              href="/account"
              className={`hidden md:inline-flex p-2 rounded-full transition-colors ${
                isOverlayDark && !isMobileMenuOpen
                  ? "hover:bg-white/15 text-[#F9F8F4]"
                  : "hover:bg-[#1C3A2F]/10 text-[#1C3A2F]"
              }`}
              aria-label="My Account and Subscriptions"
            >
              <User className="w-5 h-5" />
            </Link>

            <button
              type="button"
              onClick={openCart}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-semibold text-sm transition-colors cursor-pointer ${
                isOverlayDark && !isMobileMenuOpen
                  ? "bg-white/15 hover:bg-white/25 text-white border border-white/20"
                  : "bg-[#E4EFE9] hover:bg-[#1C3A2F] hover:text-white text-[#1C3A2F]"
              }`}
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#C85A32] text-white text-[11px] font-bold tabular-nums">
                {mounted ? summary.totalQuantity : 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 rounded-full focus:outline-none cursor-pointer"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Full-Screen Menu */}
      <div
        className={`fixed inset-0 z-40 bg-[#F9F8F4]/98 backdrop-blur-xl flex flex-col items-center justify-center transition-all duration-300 lg:hidden ${
          isMobileMenuOpen
            ? "opacity-100 visible"
            : "opacity-0 invisible pointer-events-none"
        }`}
      >
        <div className="flex flex-col items-center gap-5 w-full px-6 pt-24 pb-12 text-[#1C3A2F]">
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              openQuiz();
            }}
            className="w-full max-w-xs py-3.5 rounded-full bg-[#C85A32] text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Take 60s Swap Quiz (-20%)
          </button>

          <Link
            href="/products/shop?path=personal"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-2xl font-bold"
          >
            Shop Swaps
          </Link>
          <Link
            href="/products/bundle"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-2xl font-bold"
          >
            Build a Bundle (Up to 25% Off)
          </Link>
          <Link
            href="/our-impact"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-xl font-semibold"
          >
            Eco-Proof &amp; Impact
          </Link>
          <Link
            href="/account"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-xl font-semibold"
          >
            My Subscriptions &amp; Orders
          </Link>
          <Link
            href="/products/commercial"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-lg font-medium text-[#1C3A2F]/75 pt-3 border-t border-[#1C3A2F]/10"
          >
            Commercial / B2B (Earth at Scale)
          </Link>
          <Link
            href="/contact"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-lg font-medium text-[#1C3A2F]/75"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </>
  );
}
