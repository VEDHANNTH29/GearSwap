import { Repeat, ShoppingBag, Users } from 'lucide-react';

const HIGHLIGHTS = [
  {
    title: 'Borrow & Rent',
    description: 'Share essential campus equipment without purchasing everything.',
    icon: Repeat,
    accentClass: 'bg-[#F1C99B]/45 text-[#D58218]',
  },
  {
    title: 'Buy & Sell',
    description: 'Find affordable second-hand books and useful student resources.',
    icon: ShoppingBag,
    accentClass: 'bg-emerald-50 text-[#10A982]',
  },
  {
    title: 'Student Community',
    description: 'Connect with students across departments.',
    icon: Users,
    accentClass: 'bg-[#29236F]/10 text-[#29236F]',
  },
];

export default function LandingHighlights() {
  return (
    <section
      aria-label="Platform highlights"
      className="border-y border-stone-200/60 bg-transparent"
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-xl border border-stone-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md transition-all duration-200 hover:border-[#D58218]/60 hover:bg-white hover:shadow-md"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${item.accentClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#29236F]">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#555184]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
