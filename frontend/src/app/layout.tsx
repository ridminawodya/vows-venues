import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import { CoupleProvider } from "@/context/CoupleContext";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "WeddingLink — Couple Dashboard",
  description: "Plan your perfect wedding with WeddingLink",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F7F4EF]">
        <CoupleProvider>
          <Navbar />
          <main className="max-w-6xl mx-auto px-6 py-8">
            {children}
          </main>
        </CoupleProvider>
      </body>
    </html>
  );
}
