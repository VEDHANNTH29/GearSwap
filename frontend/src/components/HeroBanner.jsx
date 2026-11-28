import { ChevronRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HeroBanner({ onBrowseClick }) {
  const { isAuthenticated } = useAuth();

  return (
    <section
      aria-label="GearSwap Campus Hero"
      className="relative overflow-hidden rounded-2xl border border-[#E8E0D5] bg-[#F1C99B] px-5 py-7 shadow-2xs sm:px-8 sm:py-9 lg:px-10"
    >
      <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        {/* Left: Brand Logo, Editorial Headline, Description & Interactive CTAs */}
        <div className="space-y-4 lg:col-span-7">
          <div className="inline-flex items-center gap-2.5 rounded-xl border border-[#E8E0D5] bg-white/95 px-3 py-1.5 shadow-2xs">
            <img
              src="/gearswap-logo.png"
              alt="GearSwap"
              className="h-7 w-auto object-contain"
            />
          </div>

          <h1 className="font-banner text-2xl font-extrabold uppercase leading-tight tracking-wide text-[#29236F] sm:text-3xl lg:text-[2.15rem]">
            BORROW &amp; SWAP
            <span className="block font-banner font-extrabold uppercase tracking-wide text-[#29236F]">
              THE CAMPUS GEARS
            </span>
          </h1>

          <p className="font-editorial max-w-xl text-base font-semibold leading-relaxed text-[#29236F]/90 sm:text-lg">
            Find Scientific Calculators, Drafters, Lab Coats, and Semester Books
            from seniors or colleagues across departments.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onBrowseClick}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#29236F]/80 bg-[#D58218] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#B86E10] transition-colors cursor-pointer"
            >
              <span>Browse Gear</span>
              <ChevronRight className="h-4 w-4" />
            </button>

            <Link
              to={isAuthenticated ? '/post-item' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#29236F]/80 bg-[#D58218] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#B86E10] transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>List items</span>
            </Link>
          </div>
        </div>

        {/* Right: Supplied Academic Illustrations */}
        <div className="relative flex flex-col items-center justify-center gap-3 lg:col-span-5">
          <div className="flex items-center justify-center gap-4">
            <img
              src="/illustrations/calculator.png"
              alt="Scientific calculator illustration"
              className="h-36 w-auto object-contain drop-shadow-sm sm:h-44 lg:h-48"
            />
            <img
              src="/illustrations/gears.png"
              alt="Engineering gears illustration"
              className="hidden h-28 w-auto object-contain opacity-95 sm:block lg:h-32"
            />
          </div>

          <div className="flex items-end justify-center gap-5 pt-1">
            <img
              src="/illustrations/drafting-tools.png"
              alt="Drafting ruler, pencil, and gear illustration"
              className="h-20 w-auto object-contain drop-shadow-2xs sm:h-24"
            />
            <img
              src="/illustrations/open-book.png"
              alt="Open textbook illustration"
              className="h-22 w-auto object-contain drop-shadow-2xs sm:h-28"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
