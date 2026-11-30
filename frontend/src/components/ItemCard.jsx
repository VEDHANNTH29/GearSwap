import {
  BookOpen,
  Calculator,
  Eye,
  FlaskConical,
  Loader2,
  Package,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { formatItemPrice, getCategoryLabel } from '../constants/marketplace';
import CollegeVerifiedBadge from './CollegeVerifiedBadge';

const AVAILABILITY_DOT_STYLES = {
  Available: 'bg-[#10A982]',
  Requested: 'bg-[#D58218]',
  'Handed Over': 'bg-slate-400',
};

const CategoryPlaceholderIcon = ({ category }) => {
  switch (category) {
    case 'Book':
      return <BookOpen className="h-9 w-9 text-[#555184]/60" />;
    case 'Calculator':
      return <Calculator className="h-9 w-9 text-[#555184]/60" />;
    case 'Lab Gear':
      return <FlaskConical className="h-9 w-9 text-[#555184]/60" />;
    default:
      return <Package className="h-9 w-9 text-[#555184]/60" />;
  }
};

export default function ItemCard({
  item,
  currentUserId,
  showRequestButton = false,
  onSelect,
  onRequest,
  onDelete,
  isDeleting = false,
}) {
  const [imageError, setImageError] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const populatedOwner =
    item.ownerId && typeof item.ownerId === 'object' ? item.ownerId : null;
  const itemOwnerId = populatedOwner?._id ?? item.ownerId;
  const ownerName = populatedOwner?.name || 'Campus Student';
  const ownerInitial = ownerName.trim().charAt(0).toUpperCase() || 'S';

  const isOwnListing =
    Boolean(currentUserId) &&
    Boolean(itemOwnerId) &&
    String(itemOwnerId) === String(currentUserId);

  const statusText = item.status || 'Available';
  const dotClass = AVAILABILITY_DOT_STYLES[statusText] || 'bg-slate-400';

  const handleOpenDetails = () => {
    if (onSelect) {
      onSelect(item);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white/90 shadow-sm backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D58218]/60 hover:shadow-md">
      {/* 4:3 Image Container */}
      <div
        onClick={handleOpenDetails}
        role={onSelect ? 'button' : undefined}
        tabIndex={onSelect ? 0 : undefined}
        onKeyDown={(e) => {
          if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleOpenDetails();
          }
        }}
        className={`relative aspect-4/3 w-full overflow-hidden bg-[#F8F6F1] ${
          onSelect ? 'cursor-pointer' : ''
        }`}
      >
        {item.imageUrl && !imageError ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            loading="lazy"
            decoding="async"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[#F8F6F1] text-[#555184]/70">
            <CategoryPlaceholderIcon category={item.category} />
            <span className="text-[11px] font-medium">
              {getCategoryLabel(item.category)}
            </span>
          </div>
        )}

        {item.isUrgent && (
          <span className="absolute left-3 top-3 inline-flex items-center justify-center rounded-full border border-[#E5E2DC] bg-[#F7F5F0] px-3.5 py-1 text-xs font-semibold text-[#1E1B4B] shadow-xs">
            Exam Ready
          </span>
        )}

        <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-stone-950/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">
          {item.listingType} &middot; {formatItemPrice(item.listingType, item.price)}
        </span>
      </div>

      {/* Product Body */}
      <div className="flex flex-1 flex-col justify-between p-4 space-y-3.5">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3
              onClick={handleOpenDetails}
              className={`line-clamp-1 text-[15px] font-bold text-[#29236F] ${
                onSelect ? 'cursor-pointer hover:text-[#D58218] transition-colors' : ''
              }`}
            >
              {item.title}
            </h3>
            <span
              className={`shrink-0 text-sm font-bold ${
                item.listingType === 'Borrow' ? 'text-[#10A982]' : 'text-[#29236F]'
              }`}
            >
              {formatItemPrice(item.listingType, item.price)}
            </span>
          </div>

          <p className="line-clamp-2 text-xs leading-relaxed text-[#555184]">
            {item.description}
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="rounded-md bg-[#F1C99B]/40 px-2 py-0.5 text-[11px] font-semibold text-[#29236F]">
              {item.department}
            </span>
            <span className="rounded-md bg-[#F8F6F1] px-2 py-0.5 text-[11px] font-medium text-[#555184] border border-[#E8E0D5]">
              {getCategoryLabel(item.category)}
            </span>
            <span className="rounded-md bg-[#F8F6F1] px-2 py-0.5 text-[11px] font-medium text-[#555184] border border-[#E8E0D5]">
              {item.semester}
            </span>
          </div>
        </div>

        {/* Owner + Availability Footer */}
        <div className="space-y-3 border-t border-[#E8E0D5] pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#29236F]/10 text-[11px] font-bold text-[#29236F]">
                {ownerInitial}
              </span>
              <span className="truncate text-xs font-medium text-[#29236F]">
                {ownerName}
              </span>
              {populatedOwner?.isCollegeVerified && (
                <CollegeVerifiedBadge className="shrink-0" />
              )}
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold ${
                statusText === 'Available' ? 'text-[#10A982]' : 'text-[#555184]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${dotClass}`} />
              <span>{statusText}</span>
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {onSelect && (
              <button
                type="button"
                onClick={handleOpenDetails}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E8E0D5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#29236F] hover:border-[#29236F] transition-colors cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Details</span>
              </button>
            )}

            {showRequestButton && !isOwnListing && statusText === 'Available' && (
              <button
                type="button"
                onClick={() => onRequest && onRequest(item)}
                className="flex-1 rounded-lg bg-[#D58218] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B86E10] transition-colors cursor-pointer"
              >
                Request Item
              </button>
            )}

            {showRequestButton && isOwnListing && (
              <span className="ml-auto rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-[#10A982]">
                Your listing
              </span>
            )}
          </div>

          {onDelete && isOwnListing && (
            <div>
              {confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => onDelete(item._id)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setConfirmingDelete(false)}
                    className="rounded-lg border border-[#E8E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#555184] hover:bg-[#F8F6F1] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmingDelete(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Listing</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
