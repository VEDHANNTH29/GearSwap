import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function LandingCtaSection() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="bg-transparent py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-[#29236F]/20 bg-[#F1C99B] px-6 py-12 text-center shadow-2xs sm:px-12 sm:py-14">
          <div
            aria-hidden="true"
            className="mx-auto mb-4 h-1 w-12 rounded-full bg-[#10A982]"
          />

          <h2 className="font-banner text-2xl font-extrabold uppercase tracking-wide text-[#29236F] sm:text-3xl">
            Make Campus Sharing Simple.
          </h2>

          <p className="font-editorial mx-auto mt-3 max-w-xl text-base font-semibold leading-relaxed text-[#29236F]/90 sm:text-lg">
            Find what you need. Share what you have. Build a better campus
            community with GearSwap.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/marketplace"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#29236F]/80 bg-[#D58218] px-6 py-3 text-sm font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B86E10] sm:w-auto"
            >
              <span>Explore Marketplace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              to={isAuthenticated ? '/post-item' : '/login?mode=register'}
              className="inline-flex w-full items-center justify-center rounded-xl border border-[#29236F]/40 bg-white px-6 py-3 text-sm font-semibold text-[#29236F] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#29236F] hover:bg-[#F8F6F1] sm:w-auto"
            >
              <span>{isAuthenticated ? 'List Your Gear' : 'Join GearSwap'}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
