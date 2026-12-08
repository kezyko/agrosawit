import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { WhyAgrosawitBento } from "@/components/WhyAgrosawitBento";
import { ScrollExplainerVideo } from "@/components/ScrollExplainerVideo";
import { ProductSpotlight } from "@/components/ProductSpotlight";
import { PartnershipSection } from "@/components/PartnershipSection";
import { FaqAccordion } from "@/components/FaqAccordion";
import { Footer } from "@/components/Footer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="konten-utama" className="flex-1">
        <HeroSection />
        <WhyAgrosawitBento />
        <ScrollExplainerVideo />
        <ProductSpotlight />
        <PartnershipSection />
        <FaqAccordion />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
