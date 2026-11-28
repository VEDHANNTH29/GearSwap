import { Link } from 'react-router-dom';
import BrandLogo from '../BrandLogo';

const FOOTER_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Marketplace', to: '/marketplace' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'Sign In', to: '/login' },
  { label: 'Register', to: '/login?mode=register' },
];

export default function LandingFooter() {
  return (
    <footer className="border-t border-stone-200/70 bg-white/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          {/* Left: Official Brand */}
          <div className="max-w-sm space-y-2.5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandLogo className="h-9 w-auto" />
              <span className="border-l border-[#E8E0D5] pl-2.5 text-xs font-medium text-[#555184]">
                Campus Gear &amp; Book Exchange
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-[#555184]">
              Making campus resources easier to discover, share and reuse.
            </p>
          </div>

          {/* Right: Navigation */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.label}
                to={link.to}
                className="text-sm font-medium text-[#555184] transition-colors hover:text-[#D58218]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-8 border-t border-[#E8E0D5] pt-6 text-xs text-[#555184]">
          © 2026 GearSwap. Campus Gear &amp; Book Exchange.
        </div>
      </div>
    </footer>
  );
}
