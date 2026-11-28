import { ShieldCheck } from 'lucide-react';

export default function CollegeVerifiedBadge({ className = '' }) {
  return (
    <span
      title="Verified with an official .ac.in or .edu.in college email"
      className={`inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#10A982] ${className}`}
    >
      <ShieldCheck className="h-3 w-3 shrink-0" />
      <span>College Verified</span>
    </span>
  );
}
