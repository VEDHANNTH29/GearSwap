import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import CategoriesSection from '../components/landing/CategoriesSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import LandingCtaSection from '../components/landing/LandingCtaSection';
import LandingFooter from '../components/landing/LandingFooter';
import LandingHero from '../components/landing/LandingHero';
import LandingHighlights from '../components/landing/LandingHighlights';
import WhyGearSwapSection from '../components/landing/WhyGearSwapSection';

export default function LandingPage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const targetId = hash.slice(1);
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash]);

  return (
    <main className="min-h-[calc(100vh-72px)] bg-transparent text-[#29236F]">
      <LandingHero />
      <LandingHighlights />
      <HowItWorksSection />
      <CategoriesSection />
      <WhyGearSwapSection />
      <LandingCtaSection />
      <LandingFooter />
    </main>
  );
}
