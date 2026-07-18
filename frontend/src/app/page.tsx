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
    <main className="relative min-h-screen bg-gradient-to-b from-[#fff4fb] via-[#fff0f7] to-[#fde8f1]">
      <div className="pointer-events-none fixed inset-0 z-[4] vv-home-petals" aria-hidden="true">
        <span className="vv-home-petal h1" />
        <span className="vv-home-petal h2" />
        <span className="vv-home-petal h3" />
        <span className="vv-home-petal h4" />
        <span className="vv-home-petal h5" />
        <span className="vv-home-petal h6" />
      </div>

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