import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import QuickMatchTeaser from "@/components/QuickMatchTeaser";
import HowItWorks from "@/components/HowItWorks";
import Vendors from "@/components/Vendors";
import Features from "@/components/Features";
import Testimonials from "@/components/Testimonials";
import CTABanner from "@/components/CTABanner";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#1a0008]">
      <Navbar />
      <Hero />
      
      {/* Sleek teaser card positioned seamlessly within your scroll map */}
      <QuickMatchTeaser />
      
      <HowItWorks />
      <Vendors />
      <Features />
      <Testimonials />
      <CTABanner />
      <Footer />
    </main>
  );
}