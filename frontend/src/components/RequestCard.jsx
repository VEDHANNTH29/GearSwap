import {
  BookOpen,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  Flag,
  FlaskConical,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Package,
  RotateCcw,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { formatItemPrice, getCategoryLabel } from '../constants/marketplace';
import { buildWhatsappLink, formatDisplayDate } from '../utils/whatsapp';
import CollegeVerifiedBadge from './CollegeVerifiedBadge';

const REPORT_REASONS = [
  'Invalid WhatsApp number',
  'No-show at meetup',
  'Item not returned',
];

const LISTING_BADGE_STYLES = {
  Borrow: 'bg-[#D58218] text-white',
  Rent: 'bg-[#29236F] text-white',
  Sell: 'bg-[#B86E10] text-white',
};

const STATUS_BADGES = {
  Pending: 'border-[#D58218]/40 bg-[#F1C99B]/40 text-[#29236F]',
  Approved: 'border-emerald-200 bg-emerald-50 text-[#10A982]',
  Rejected: 'border-rose-200 bg-rose-50 text-rose-700',
  Returned: 'border-[#E8E0D5] bg-[#F8F6F1] text-[#555184]',
};

const OUTGOING_STATUS_LABELS = {
  Pending: 'Pending Approval',
  Approved: 'Approved',
  Rejected: 'Request Rejected',
  Returned: 'Item Returned',
};

const PlaceholderIcon = ({ category }) => {
  switch (category) {
    case 'Book':
      return <BookOpen className="h-7 w-7 text-[#555184]/60" />;
    case 'Calculator':
      return <Calculator className="h-7 w-7 text-[#555184]/60" />;
    case 'Lab Gear':
      return <FlaskConical className="h-7 w-7 text-[#555184]/60" />;
    default:
      return <Package className="h-7 w-7 text-[#555184]/60" />;
  }
};

const buildRequestWhatsappMessage = ({
  variant,
  personName,
  itemTitle,
  categoryLabel,
  department,
  listingType,
  price,
  rentalPeriod,
  meetupSpot,
  returnDate,
}) => {
  const metaParts = [categoryLabel, department].filter(Boolean).join(' • ');
  const metaSuffix = metaParts ? ` (${metaParts})` : '';
  const intro =
    variant === 'incoming'
      ? `Hi ${personName}, your request for "${itemTitle}"${metaSuffix} on GearSwap has been approved!`
      : `Hi ${personName}, regarding "${itemTitle}"${metaSuffix} on GearSwap:`;

  const numericPrice = Number(price) || 0;
  let rateLine = '• Rate: Free (Borrow)';
  if (listingType === 'Rent') {
    rateLine = `• Rate: ₹${numericPrice}/${rentalPeriod || 'week'}`;
  } else if (listingType === 'Sell') {
    rateLine = `• Selling Price: ₹${numericPrice}`;
  }

  const lines = [intro, `• Type: ${listingType}`, rateLine];

  if ((listingType === 'Borrow' || listingType === 'Rent') && returnDate) {
    lines.push(`• Return Date: ${formatDisplayDate(returnDate)}`);
  }

  lines.push(`• Meetup: ${meetupSpot || 'Campus'}`);
  lines.push('');
  lines.push('When are you free to meet?');

  return lines.join('\n');
};

export default function RequestCard({
  request,
  variant,
  busyActionId,
  onApprove,
  onReject,
  onMarkReturned,
  onReport,
}) {
  const [imageError, setImageError] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState('');
  const [localReported, setLocalReported] = useState(false);

  const item = request.itemId && typeof request.itemId === 'object' ? request.itemId : null;
  const itemTitle = item?.title || 'Item no longer available';
  const listingType = item?.listingType || 'Borrow';
  const category = item?.category || 'Other';
  const priceText = item ? formatItemPrice(item.listingType, item.price) : '';
  const isReturnEligible = listingType === 'Borrow' || listingType === 'Rent';

  const person =
    variant === 'incoming'
      ? request.requesterId && typeof request.requesterId === 'object'
        ? request.requesterId
        : null
      : request.ownerId && typeof request.ownerId === 'object'
        ? request.ownerId
        : null;

  const personName = person?.name || 'Campus Student';
  const personDepartment = person?.department || '';
  const personInitial = personName.trim().charAt(0).toUpperCase() || 'S';

  const status = request.status || 'Pending';
  const statusBadgeClass = STATUS_BADGES[status] || STATUS_BADGES.Pending;
  const statusLabel =
    variant === 'outgoing' ? OUTGOING_STATUS_LABELS[status] || status : status;
  const listingBadgeClass =
    LISTING_BADGE_STYLES[listingType] || 'bg-[#D58218] text-white';

  const isBusy = busyActionId === request._id;
  const isReportable = status === 'Approved' || status === 'Returned';
  const isReported = Boolean(request.reportedByMe || localReported);
  const targetUserId = person?._id ?? person?.id;

  const handleReportSubmit = async (event) => {
    event.preventDefault();
    if (reportSubmitting || !onReport || !targetUserId) return;

    setReportSubmitting(true);
    setReportError('');
    try {
      await onReport({
        requestId: request._id ?? request.id,
        targetUserId,
        reason: reportReason,
        details: reportDetails.trim(),
      });
      setLocalReported(true);
      setReportOpen(false);
      setReportDetails('');
    } catch (err) {
      setReportError(err.message || 'Could not submit report.');
    } finally {
      setReportSubmitting(false);
    }
  };

  const whatsappMessage = buildRequestWhatsappMessage({
    variant,
    personName,
    itemTitle,
    categoryLabel: getCategoryLabel(category),
    department: item?.department || '',
    listingType,
    price: item?.price,
    rentalPeriod: item?.rentalPeriod,
    meetupSpot: (request.meetupSpot || request.meetupLocation || '').trim(),
    returnDate: request.returnDate,
  });

  const whatsappLink =
    status === 'Approved' && person?.whatsappNumber
      ? buildWhatsappLink(person.whatsappNumber, whatsappMessage)
      : null;

  return (
    <article className="rounded-2xl border border-stone-200/80 bg-white/90 p-4 sm:p-5 shadow-sm backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 gap-4">
          <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-[#E8E0D5] bg-[#F8F6F1]">
            {item?.imageUrl && !imageError ? (
              <img
                src={item.imageUrl}
                alt={itemTitle}
                onError={() => setImageError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1">
                <PlaceholderIcon category={category} />
                <span className="text-[10px] text-[#555184]/70">
                  {getCategoryLabel(category)}
                </span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${listingBadgeClass}`}
              >
                {listingType}
              </span>
              {priceText && (
                <span className="text-xs font-bold text-[#29236F]">{priceText}</span>
              )}
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass}`}
              >
                {statusLabel}
              </span>
            </div>

            <h3 className="truncate text-base font-bold text-[#29236F]">
              {itemTitle}
            </h3>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#555184]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#29236F]/10 text-[10px] font-bold text-[#29236F]">
                {personInitial}
              </span>
              <span>
                {variant === 'incoming' ? 'Requested by ' : 'Owner: '}
                <strong className="font-semibold text-[#29236F]">{personName}</strong>
              </span>
              {personDepartment && (
                <span className="rounded bg-[#F1C99B]/45 px-1.5 py-0.5 text-[11px] font-semibold text-[#29236F]">
                  {personDepartment}
                </span>
              )}
              {person?.isCollegeVerified && <CollegeVerifiedBadge />}
            </div>

            {((isReturnEligible && request.returnDate) || request.meetupSpot) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
                {isReturnEligible && request.returnDate && (
                  <p className="inline-flex items-center shrink-0 gap-1.5 text-xs text-[#555184]">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#D58218]" />
                    <span>
                      Expected return:{' '}
                      <strong className="font-medium text-[#29236F]">
                        {formatDisplayDate(request.returnDate)}
                      </strong>
                    </span>
                  </p>
                )}

                {request.meetupSpot && (
                  <div className="inline-flex items-center shrink-0 gap-1.5 rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-700">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>Meetup: {request.meetupSpot}</span>
                  </div>
                )}
              </div>
            )}

            {request.message && (
              <p className="rounded-lg border border-[#E8E0D5] bg-[#F8F6F1] px-3 py-2 text-xs text-[#29236F]">
                &ldquo;{request.message}&rdquo;
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:items-end sm:min-w-52">
          {variant === 'incoming' && status === 'Pending' && (
            <div className="flex flex-wrap gap-2 sm:flex-col sm:w-full">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onApprove(request._id)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#10A982] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D906F] disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>Approve &amp; Share WhatsApp</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onReject(request)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reject</span>
              </button>
            </div>
          )}

          {variant === 'incoming' && status === 'Approved' && (
            <div className="flex w-full flex-col gap-2">
              {person?.whatsappNumber && (
                <p className="text-xs text-[#555184] sm:text-right">
                  WhatsApp:{' '}
                  <strong className="font-semibold text-[#29236F]">
                    {person.whatsappNumber}
                  </strong>
                </p>
              )}

              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#10A982] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D906F] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}

              {isReturnEligible && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onMarkReturned(request)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2 text-xs font-semibold text-[#29236F] hover:border-[#D58218] hover:text-[#D58218] disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" />
                  )}
                  <span>Mark as Returned</span>
                </button>
              )}
            </div>
          )}

          {variant === 'outgoing' && status === 'Pending' && (
            <div className="flex items-center gap-2 rounded-lg border border-[#D58218]/40 bg-[#F1C99B]/35 px-3 py-2 text-xs text-[#29236F] sm:max-w-60">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#D58218]" />
              <span>WhatsApp contact hidden until owner approves.</span>
            </div>
          )}

          {variant === 'outgoing' && status === 'Approved' && (
            <div className="flex w-full flex-col gap-2">
              {person?.whatsappNumber && (
                <p className="text-xs text-[#555184] sm:text-right">
                  Owner WhatsApp:{' '}
                  <strong className="font-semibold text-[#29236F]">
                    {person.whatsappNumber}
                  </strong>
                </p>
              )}

              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#10A982] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D906F] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Message Owner on WhatsApp</span>
                </a>
              )}
            </div>
          )}

          {status === 'Returned' && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#10A982]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Exchange completed</span>
            </span>
          )}

          {isReportable && targetUserId && (
            <div className="pt-0.5 sm:text-right">
              {isReported ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                  <Flag className="h-3 w-3 shrink-0" />
                  <span>Reported</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setReportOpen((prev) => !prev);
                    setReportError('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Report Issue</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {reportOpen && isReportable && !isReported && (
        <form
          onSubmit={handleReportSubmit}
          className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#29236F]">
              Report an exchange issue with {personName}
            </span>
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {reportError && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {reportError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <select
              aria-label="Report reason"
              value={reportReason}
              disabled={reportSubmitting}
              onChange={(e) => setReportReason(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#29236F] focus:border-indigo-500 focus:outline-none sm:col-span-5"
            >
              {REPORT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>

            <input
              type="text"
              maxLength={300}
              disabled={reportSubmitting}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Optional note (up to 300 chars)..."
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#29236F] placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none sm:col-span-5"
            />

            <button
              type="submit"
              disabled={reportSubmitting}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition-colors cursor-pointer sm:col-span-2"
            >
              {reportSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{reportSubmitting ? 'Sending...' : 'Submit'}</span>
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
