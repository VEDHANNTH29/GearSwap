import { AlertCircle, Building2, Loader2, LogOut, Phone, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { DEPARTMENTS } from '../constants/marketplace';
import { useAuth } from '../context/AuthContext';
import { isValidIndianWhatsapp, normalizeIndianWhatsapp } from '../utils/whatsapp';

export default function CompleteProfileModal() {
  const { user, isAuthenticated, profileComplete, completeProfile, logout } = useAuth();

  const [department, setDepartment] = useState(
    user?.department && DEPARTMENTS.some((d) => d.value === user.department)
      ? user.department
      : 'CSE'
  );
  const [whatsappNumber, setWhatsappNumber] = useState(user?.whatsappNumber || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isAuthenticated || profileComplete) {
    return null;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (!DEPARTMENTS.some((d) => d.value === department)) {
      setError('Please select your academic department.');
      return;
    }

    if (!isValidIndianWhatsapp(whatsappNumber)) {
      setError(
        'Please enter a valid 10-digit Indian WhatsApp number starting with 6, 7, 8, or 9.'
      );
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await completeProfile({
        department,
        whatsappNumber: normalizeIndianWhatsapp(whatsappNumber),
      });
    } catch (apiError) {
      setError(apiError.message || 'Could not save your student profile.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-profile-title"
    >
      <div className="fixed inset-0 bg-[#29236F]/55 backdrop-blur-xs" />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[#E8E0D5] bg-white shadow-2xl">
        <div className="border-b border-[#E8E0D5] bg-[#F1C99B]/40 px-6 py-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#10A982]">
            <ShieldCheck className="h-4 w-4" />
            <span>One Last Step</span>
          </div>
          <h2
            id="complete-profile-title"
            className="font-editorial mt-1 text-xl font-bold text-[#29236F]"
          >
            Complete Your Student Profile
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#555184]">
            Add your department and WhatsApp number so fellow students can coordinate
            Approved exchanges safely.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="complete-department"
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#555184]"
            >
              <Building2 className="h-3.5 w-3.5 text-[#D58218]" />
              <span>Department</span>
            </label>
            <select
              id="complete-department"
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                if (error) setError('');
              }}
              className="w-full rounded-lg border border-[#E8E0D5] bg-white px-3 py-2.5 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept.value} value={dept.value}>
                  {dept.shortLabel} — {dept.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="complete-whatsapp"
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#555184]"
            >
              <Phone className="h-3.5 w-3.5 text-[#D58218]" />
              <span>WhatsApp Number</span>
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555184]" />
              <input
                id="complete-whatsapp"
                type="tel"
                inputMode="numeric"
                required
                value={whatsappNumber}
                onChange={(e) => {
                  setWhatsappNumber(e.target.value);
                  if (error) setError('');
                }}
                placeholder="10-digit Indian mobile number"
                className="w-full rounded-lg border border-[#E8E0D5] bg-white py-2.5 pl-10 pr-3 text-sm text-[#29236F] placeholder:text-slate-400 focus:border-[#D58218] focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#555184]">
              10-digit Indian mobile number (kept hidden until a request is approved).
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={logout}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#555184] hover:bg-[#F8F6F1] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D58218] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#B86E10] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isSubmitting ? 'Saving...' : 'Save & Continue'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
