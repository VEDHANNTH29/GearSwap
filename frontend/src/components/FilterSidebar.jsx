import {
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Tag,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  AVAILABILITY_OPTIONS,
  CATEGORIES,
  DEPARTMENTS,
  LISTING_TYPES,
  SEMESTERS,
} from '../constants/marketplace';

function FilterSection({ title, icon: Icon, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[#E8E0D5] py-3.5 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between text-left cursor-pointer"
      >
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#29236F]">
          <Icon className="h-3.5 w-3.5 text-[#D58218]" />
          <span>{title}</span>
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-[#555184]" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[#555184]" />
        )}
      </button>
      {open && <div className="mt-2.5 space-y-1">{children}</div>}
    </div>
  );
}

function FilterCheckboxRow({ label, checked, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={checked}
      className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors cursor-pointer ${
        checked
          ? 'bg-[#F1C99B]/45 font-semibold text-[#29236F]'
          : 'text-[#555184] hover:bg-[#F8F6F1] hover:text-[#29236F]'
      }`}
    >
      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
          checked
            ? 'border-[#D58218] bg-[#D58218] text-white'
            : 'border-[#D6CCBE] bg-white'
        }`}
      >
        {checked && <Check className="h-3 w-3 stroke-[3]" />}
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}

export default function FilterSidebar({
  filters,
  onToggleFilter,
  onClearAll,
  hasActiveFilters,
  mobileOpen,
  onCloseMobile,
}) {
  const sidebarBody = (
    <div className="rounded-2xl border border-stone-200/80 bg-white/90 px-4 py-2 shadow-sm backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-[#E8E0D5] py-3">
        <h2 className="font-editorial text-base font-bold text-[#29236F]">Filters</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#D58218] hover:text-[#B86E10] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <FilterSection title="Categories" icon={BookOpen} defaultOpen>
        {CATEGORIES.map((cat) => (
          <FilterCheckboxRow
            key={cat.value}
            label={cat.label}
            checked={filters.category === cat.value}
            onClick={() => onToggleFilter('category', cat.value)}
          />
        ))}
      </FilterSection>

      <FilterSection title="Departments" icon={Building2} defaultOpen>
        {DEPARTMENTS.map((dept) => (
          <FilterCheckboxRow
            key={dept.value}
            label={dept.label}
            checked={filters.department === dept.value}
            onClick={() => onToggleFilter('department', dept.value)}
          />
        ))}
      </FilterSection>

      <FilterSection title="Semester" icon={Calendar} defaultOpen={false}>
        {SEMESTERS.map((sem) => (
          <FilterCheckboxRow
            key={sem.value}
            label={sem.label}
            checked={filters.semester === sem.value}
            onClick={() => onToggleFilter('semester', sem.value)}
          />
        ))}
      </FilterSection>

      <FilterSection title="Listing Type" icon={Tag} defaultOpen>
        {LISTING_TYPES.map((type) => (
          <FilterCheckboxRow
            key={type}
            label={type}
            checked={filters.listingType === type}
            onClick={() => onToggleFilter('listingType', type)}
          />
        ))}
      </FilterSection>

      <FilterSection title="Availability" icon={CheckCircle2} defaultOpen>
        {AVAILABILITY_OPTIONS.map((opt) => (
          <FilterCheckboxRow
            key={opt.value}
            label={opt.label}
            checked={filters.availability === opt.value}
            onClick={() => onToggleFilter('availability', opt.value)}
          />
        ))}
      </FilterSection>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block" aria-label="Marketplace filters">
        <div className="sticky top-22">{sidebarBody}</div>
      </aside>

      {/* Mobile Filter Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter listings"
        >
          <div
            className="fixed inset-0 bg-[#29236F]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto bg-[#F8F6F1] p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-editorial text-lg font-bold text-[#29236F]">
                Filter Listings
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close filters"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E0D5] bg-white text-[#555184] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}
