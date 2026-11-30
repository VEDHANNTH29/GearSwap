import {
  BookOpen,
  Building2,
  Calculator,
  Calendar,
  FlaskConical,
  Package,
  Tag,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatItemPrice,
  getCategoryLabel,
  getDepartmentLabel,
} from '../constants/marketplace';
import CollegeVerifiedBadge from './CollegeVerifiedBadge';

const STATUS_BADGE_STYLES = {
  Available: 'bg-emerald-50 text-[#10A982] border-emerald-200',
  Requested: 'bg-[#F1C99B]/45 text-[#29236F] border-[#D58218]/40',
  'Handed Over': 'bg-[#F8F6F1] text-[#555184] border-[#E8E0D5]',
};

const LISTING_BADGE_STYLES = {
  Borrow: 'bg-[#D58218] text-white',
  Rent: 'bg-[#29236F] text-white',
  Sell: 'bg-[#B86E10] text-white',
};

const PlaceholderIcon = ({ category }) => {
  switch (category) {
    case 'Book':
      return <BookOpen className="h-12 w-12 text-[#555184]/60" />;
    case 'Calculator':
      return <Calculator className="h-12 w-12 text-[#555184]/60" />;
    case 'Lab Gear':
      return <FlaskConical className="h-12 w-12 text-[#555184]/60" />;
    default:
      return <Package className="h-12 w-12 text-[#555184]/60" />;
  }
};

export default function ItemDetailsModal({
  item,
  currentUserId,
  onClose,
  onRequest,
}) {
  const [failedImageItemId, setFailedImageItemId] = useState(null);
  const imageError = Boolean(item?._id) && failedImageItemId === item._id;

  useEffect(() => {
    if (!item) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const populatedOwner =
    item.ownerId && typeof item.ownerId === 'object' ? item.ownerId : null;
  const itemOwnerId = populatedOwner?._id ?? item.ownerId;
  const ownerName = populatedOwner?.name || 'Campus Student';
  const ownerDepartment = populatedOwner?.department || item.department;
  const ownerInitial = ownerName.trim().charAt(0).toUpperCase() || 'S';

  const isOwnListing =
    Boolean(currentUserId) &&
    Boolean(itemOwnerId) &&
    String(itemOwnerId) === String(currentUserId);

  const statusText = item.status || 'Available';
  const statusBadge =
    STATUS_BADGE_STYLES[statusText] || 'bg-[#F8F6F1] text-[#555184] border-[#E8E0D5]';
  const listingBadge =
    LISTING_BADGE_STYLES[item.listingType] || 'bg-[#D58218] text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-details-title"
    >
      <div
        className="fixed inset-0 bg-[#29236F]/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E8E0D5] bg-white shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close item details"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E0D5] bg-white/95 text-[#555184] shadow-xs hover:text-[#29236F] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative aspect-4/3 w-full bg-[#F8F6F1] md:aspect-auto md:min-h-80">
            {item.imageUrl && !imageError ? (
              <img
                src={item.imageUrl}
                alt={item.title}
                onError={() => setFailedImageItemId(item._id)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-60 w-full flex-col items-center justify-center gap-2 bg-[#F8F6F1] text-[#555184]/70">
                <PlaceholderIcon category={item.category} />
                <span className="text-xs font-medium">
                  {getCategoryLabel(item.category)}
                </span>
              </div>
            )}
            <span
              className={`absolute left-3 top-3 rounded-md px-2.5 py-1 text-xs font-semibold shadow-xs ${listingBadge}`}
            >
              {item.listingType}
            </span>
          </div>

          <div className="flex flex-col justify-between p-6 space-y-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge}`}
                >
                  {statusText}
                </span>
                {item.isUrgent && (
                  <span className="inline-flex items-center justify-center rounded-full border border-[#E5E2DC] bg-[#F7F5F0] px-3.5 py-1 text-xs font-semibold text-[#1E1B4B]">
                    Exam Ready
                  </span>
                )}
              </div>

              <div>
                <h2
                  id="item-details-title"
                  className="font-editorial text-xl font-bold text-[#29236F]"
                >
                  {item.title}
                </h2>
                <p
                  className={`mt-1 text-lg font-bold ${
                    item.listingType === 'Borrow' ? 'text-[#10A982]' : 'text-[#D58218]'
                  }`}
                >
                  {formatItemPrice(item.listingType, item.price)}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-[#555184]">
                {item.description}
              </p>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#E8E0D5] bg-[#F8F6F1] p-3.5 text-xs">
                <div className="space-y-0.5">
                  <dt className="flex items-center gap-1 font-medium text-[#555184]">
                    <Tag className="h-3.5 w-3.5 text-[#D58218]" />
                    <span>Category</span>
                  </dt>
                  <dd className="font-semibold text-[#29236F]">
                    {getCategoryLabel(item.category)}
                  </dd>
                </div>

                <div className="space-y-0.5">
                  <dt className="flex items-center gap-1 font-medium text-[#555184]">
                    <Calendar className="h-3.5 w-3.5 text-[#D58218]" />
                    <span>Semester</span>
                  </dt>
                  <dd className="font-semibold text-[#29236F]">{item.semester}</dd>
                </div>

                <div className="col-span-2 space-y-0.5">
                  <dt className="flex items-center gap-1 font-medium text-[#555184]">
                    <Building2 className="h-3.5 w-3.5 text-[#D58218]" />
                    <span>Department</span>
                  </dt>
                  <dd className="font-semibold text-[#29236F]">
                    {getDepartmentLabel(item.department)} ({item.department})
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-3 border-t border-[#E8E0D5] pt-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#29236F]/10 text-xs font-bold text-[#29236F]">
                  {ownerInitial}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#29236F]">{ownerName}</p>
                    {populatedOwner?.isCollegeVerified && <CollegeVerifiedBadge />}
                  </div>
                  <p className="text-xs text-[#555184]">
                    {getDepartmentLabel(ownerDepartment)}
                  </p>
                </div>
              </div>

              {!isOwnListing && statusText === 'Available' && onRequest ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequest(item);
                  }}
                  className="w-full rounded-lg bg-[#D58218] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B86E10] transition-colors cursor-pointer"
                >
                  Request Item
                </button>
              ) : !isOwnListing ? (
                <p className="rounded-lg border border-[#E8E0D5] bg-[#F8F6F1] px-3 py-2 text-center text-xs font-medium text-[#555184]">
                  Currently {statusText}
                </p>
              ) : (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-center text-xs font-semibold text-[#10A982]">
                  This is your listing
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
