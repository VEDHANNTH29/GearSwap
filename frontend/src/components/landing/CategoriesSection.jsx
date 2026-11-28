import {
  ArrowUpRight,
  BookOpen,
  Calculator,
  Compass,
  Cpu,
  FlaskConical,
  PenTool,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const CATEGORY_CARDS = [
  {
    title: 'Books & Study Materials',
    description: 'Semester textbooks, reference guides, and printed notes from seniors.',
    to: '/marketplace?category=Book',
    icon: BookOpen,
  },
  {
    title: 'Scientific Calculators',
    description: 'Exam-approved scientific and engineering calculators ready to borrow or buy.',
    to: '/marketplace?category=Calculator',
    icon: Calculator,
  },
  {
    title: 'Engineering Instruments',
    description: 'Mini-drafters, drawing boards, scales, and technical drafting kits.',
    to: '/marketplace?category=Other',
    icon: Compass,
  },
  {
    title: 'Lab Equipment',
    description: 'Lab coats, safety goggles, breadboards, and workshop essentials.',
    to: '/marketplace?category=Lab%20Gear',
    icon: FlaskConical,
  },
  {
    title: 'Electronics',
    description: 'Student tools, adapters, microcontrollers, and practical hardware.',
    to: '/marketplace',
    icon: Cpu,
  },
  {
    title: 'Stationery & Other Essentials',
    description: 'Record books, folders, geometry sets, and everyday academic gear.',
    to: '/marketplace?category=Other',
    icon: PenTool,
  },
];

export default function CategoriesSection() {
  return (
    <section className="border-y border-stone-200/60 bg-transparent py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#D58218]">
            Marketplace Categories
          </span>
          <h2 className="font-editorial mt-2 text-2xl font-bold tracking-tight text-[#29236F] sm:text-3xl">
            Everything You Need, Shared by Students
          </h2>
          <p className="mt-2.5 text-sm text-[#555184] sm:text-base">
            Discover useful resources from your campus community.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                to={card.to}
                className="group flex flex-col justify-between rounded-xl border border-stone-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D58218] hover:bg-white hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F1C99B]/55 text-[#29236F] ring-1 ring-inset ring-[#E8E0D5] transition-colors group-hover:bg-[#D58218] group-hover:text-white group-hover:ring-[#D58218]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#555184] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D58218]" />
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-[#29236F] group-hover:text-[#D58218]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#555184]">
                    {card.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
