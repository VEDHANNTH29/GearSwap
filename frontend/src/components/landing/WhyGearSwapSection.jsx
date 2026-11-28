import {
  Building2,
  GraduationCap,
  Layers,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';

const FEATURES = [
  {
    title: 'Campus-Focused Marketplace',
    description: 'Find resources shared by students across departments.',
    icon: Building2,
  },
  {
    title: 'Flexible Listings',
    description:
      "Borrow, rent or purchase items depending on the owner's listing type.",
    icon: Layers,
  },
  {
    title: 'Privacy-First Communication',
    description:
      'Owner contact details remain hidden until the request is approved.',
    icon: ShieldCheck,
  },
  {
    title: 'Simple Return Tracking',
    description:
      'Owners can confirm returned Borrow/Rent items through the request workflow.',
    icon: RotateCcw,
  },
  {
    title: 'Department-Based Discovery',
    description: 'Discover resources based on department and semester.',
    icon: GraduationCap,
  },
];

export default function WhyGearSwapSection() {
  return (
    <section id="about" className="scroll-mt-20 bg-transparent py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Summary */}
          <div className="lg:col-span-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#10A982]">
              Why GearSwap
            </span>
            <h2 className="font-editorial mt-2 text-2xl font-bold tracking-tight text-[#29236F] sm:text-3xl">
              Built for Real Campus Exchange
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#555184] sm:text-base">
              Every listing, request, and handover on GearSwap is structured for
              student life—keeping equipment affordable and contact details
              private until both sides agree.
            </p>
          </div>

          {/* Right Compact Feature Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              const isGreen = index % 2 === 1;
              return (
                <div
                  key={feature.title}
                  className={`rounded-xl border border-stone-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md transition-colors hover:border-[#D58218]/60 ${
                    index === FEATURES.length - 1 ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        isGreen
                          ? 'bg-emerald-50 text-[#10A982]'
                          : 'bg-[#F1C99B]/55 text-[#D58218]'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#29236F]">
                        {feature.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#555184]">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
