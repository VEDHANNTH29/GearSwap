import {
  AlertCircle,
  BookOpen,
  Calculator,
  Calendar,
  FlaskConical,
  Loader2,
  MapPin,
  Package,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatItemPrice } from '../constants/marketplace';
import { createRequest } from '../services/requestService';
import { getLocalTodayInputMin } from '../utils/whatsapp';

const LISTING_BADGE_STYLES = {
  Borrow: 'bg-[#D58218] text-white',
  Rent: 'bg-[#29236F] text-white',
  Sell: 'bg-[#B86E10] text-white',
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

export default function RequestModal({ item, token, onClose, onSuccess }) {
  const [message, setMessage] = useState('');
  const [meetupSpot, setMeetupSpot] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [failedImageId, setFailedImageId] = useState(null);

  const minDate = getLocalTodayInputMin();
  const requiresReturnDate =
    item?.listingType === 'Borrow' || item?.listingType === 'Rent';

  useEffect(() => {
    if (!item) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, isSubmitting, onClose]);

  if (!item) return null;

  const imageError = failedImageId === item._id;
  const listingBadgeClass =
    LISTING_BADGE_STYLES[item.listingType] || 'bg-[#D58218] text-white';

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (requiresReturnDate) {
      if (!returnDate) {
        setError('Please choose an expected return date.');
        return;
      }
      if (returnDate < minDate) {
        setError('Expected return date cannot be in the past.');
        return;
      }
    }

    setIsSubmitting(true);
    setError('');

    try {
      const payload = {
        itemId: item._id,
        message: message.trim(),
        meetupSpot: meetupSpot.trim(),
      };
      if (requiresReturnDate) {
        payload.returnDate = returnDate;
      }

      const data = await createRequest(payload, token);
      onSuccess(
        item._id,
        data.message || 'Your request has been sent successfully.'
      );
    } catch (apiError) {
      setError(apiError.message || 'Unable to send request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-modal-title"
    >
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-sm"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      />

      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-[#E8E0D5] bg-[#F1C99B]/35 px-6 py-4">
          <div>
            <h2
              id="request-modal-title"
              className="font-editorial text-lg font-bold text-[#29236F]"
            >
              Request Item
            </h2>
            <p className="text-xs text-[#555184]">
              WhatsApp contact unlocks only after the owner approves.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close request modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E0D5] bg-white text-[#555184] hover:text-[#29236F] disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          <div className="flex items-center gap-3.5 rounded-xl border border-[#E8E0D5] bg-[#F8F6F1] p-3">
            <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E8E0D5] bg-white">
              {item.imageUrl && !imageError ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  onError={() => setFailedImageId(item._id)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#F8F6F1]">
                  <PlaceholderIcon category={item.category} />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-semibold ${listingBadgeClass}`}
                >
                  {item.listingType}
                </span>
                <span className="text-xs font-bold text-[#29236F]">
                  {formatItemPrice(item.listingType, item.price)}
                </span>
              </div>
              <p className="truncate text-sm font-bold text-[#29236F]">
                {item.title}
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {requiresReturnDate && (
            <div>
              <label
                htmlFor="request-return-date"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#555184]"
              >
                <Calendar className="h-3.5 w-3.5 text-[#D58218]" />
                <span>Expected Return Date</span>
              </label>
              <input
                id="request-return-date"
                type="date"
                required
                min={minDate}
                disabled={isSubmitting}
                value={returnDate}
                onChange={(e) => {
                  setReturnDate(e.target.value);
                  if (error) setError('');
                }}
                className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2.5 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20 disabled:bg-[#F8F6F1]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="request-meetup-spot"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#555184]"
            >
              <MapPin className="h-3.5 w-3.5 text-indigo-600" />
              <span>Campus Meetup Spot (Optional)</span>
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-600" />
              <input
                id="request-meetup-spot"
                type="text"
                maxLength={150}
                disabled={isSubmitting}
                value={meetupSpot}
                onChange={(e) => setMeetupSpot(e.target.value)}
                placeholder="e.g., Main Library, IT Block Lobby, Canteen..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="request-message"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#555184]"
            >
              Message to Owner <span className="font-normal lowercase">(optional)</span>
            </label>
            <textarea
              id="request-message"
              rows={3}
              maxLength={500}
              disabled={isSubmitting}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell the owner why you need this item..."
              className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2.5 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20 disabled:bg-[#F8F6F1]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E8E0D5] pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-lg border border-[#E8E0D5] bg-white px-4 py-2 text-sm font-semibold text-[#555184] hover:bg-[#F8F6F1] disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D58218] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B86E10] disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{isSubmitting ? 'Sending...' : 'Send Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
