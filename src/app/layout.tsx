// src/app/layout.tsx
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif, Inter } from "next/font/google";
import "@/app/globals.css";
import StorefrontProviders from "@/components/providers/StorefrontProviders";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "My Happy Earth | Australian Sustainable Home & Everyday Plastic Swaps",
  description:
    "Botanical, plastic-free everyday essentials dispatched same-day from Sydney NSW & Brisbane QLD. Certified home-compostable swaps with Subscribe & Save.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-AU">
      <body
        className={`${jakartaSans.variable} ${instrumentSerif.variable} ${inter.variable} antialiased bg-[#F9F8F4] text-[#1C3A2F]`}
      >
        <StorefrontProviders>{children}</StorefrontProviders>
      </body>
    </html>
  );
}
