import { Compass, MessageCircleCheck, Send } from 'lucide-react';

const STEPS = [
  {
    number: 'STEP 01',
    title: 'Explore the Marketplace',
    lines: [
      'Browse books, calculators, lab coats and engineering equipment.',
      'Filter by category, department, semester and listing type.',
    ],
    icon: Compass,
    accent: 'text-[#D58218] bg-[#F1C99B]/40 border-[#E8E0D5]',
  },
  {
    number: 'STEP 02',
    title: 'Send a Request',
    lines: [
      'Choose an item and send a borrow, rent or purchase request.',
      'The item is temporarily reserved to prevent duplicate requests.',
    ],
    icon: Send,
    accent: 'text-[#10A982] bg-emerald-50 border-emerald-200',
  },
  {
    number: 'STEP 03',
    title: 'Connect & Exchange',
    lines: [
      'Once the owner approves your request, WhatsApp contact becomes available for coordinating the exchange.',
      'For Borrow/Rent items, track the return through GearSwap.',
    ],
    icon: MessageCircleCheck,
    accent: 'text-[#29236F] bg-[#29236F]/10 border-[#E8E0D5]',
  },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-transparent py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#10A982]">
            Simple Workflow
          </span>
          <h2 className="font-editorial mt-2 text-2xl font-bold tracking-tight text-[#29236F] sm:text-3xl">
            How GearSwap Works
          </h2>
          <p className="mt-2.5 text-sm text-[#555184] sm:text-base">
            Getting the campus essentials you need is simple.
          </p>
        </div>

        <div className="relative mt-12">
          {/* Subtle connecting line on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[16.5%] right-[16.5%] top-11 hidden h-px bg-gradient-to-r from-[#E8E0D5] via-[#D58218]/45 to-[#E8E0D5] md:block"
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <article
                  key={step.number}
                  className="relative flex flex-col rounded-2xl border border-stone-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:border-[#D58218]/60 hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border ${step.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-[#F1C99B]/45 px-3 py-1 text-[11px] font-bold tracking-wider text-[#29236F] ring-1 ring-inset ring-[#E8E0D5]">
                      {step.number}
                    </span>
                  </div>

                  <h3 className="mt-5 text-base font-semibold text-[#29236F]">
                    {step.title}
                  </h3>

                  <div className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#555184]">
                    {step.lines.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
