const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const DUMMY_MOBILE_NUMBERS = new Set([
  '9876543210',
  '6789012345',
  '7890123456',
  '8901234567',
]);

export const normalizeWhatsappDigits = (rawNumber) => {
  if (typeof rawNumber !== 'string' && typeof rawNumber !== 'number') {
    return '';
  }
  return String(rawNumber).replace(/[^\d]/g, '');
};

export const normalizeIndianWhatsapp = (rawNumber) => {
  if (typeof rawNumber !== 'string' && typeof rawNumber !== 'number') {
    return '';
  }
  let cleaned = String(rawNumber).trim().replace(/[\s\-().]+/g, '');
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  }
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.length === 11 && cleaned.startsWith('0')) {
    cleaned = cleaned.slice(1);
  }
  return cleaned;
};

export const isValidIndianWhatsapp = (rawNumber) => {
  const normalized = normalizeIndianWhatsapp(rawNumber);
  if (!INDIAN_MOBILE_REGEX.test(normalized)) {
    return false;
  }
  if (new Set(normalized.split('')).size === 1) {
    return false;
  }
  return !DUMMY_MOBILE_NUMBERS.has(normalized);
};

export const isValidWhatsappNumber = (rawNumber) => {
  const digits = normalizeWhatsappDigits(rawNumber);
  return digits.length >= 7 && digits.length <= 15;
};

export const buildWhatsappLink = (rawNumber, message = '') => {
  const digits = normalizeWhatsappDigits(rawNumber);
  if (digits.length < 7 || digits.length > 15) {
    return null;
  }

  const base = `https://wa.me/${digits}`;
  if (!message || !message.trim()) {
    return base;
  }

  return `${base}?text=${encodeURIComponent(message.trim())}`;
};

export const formatDisplayDate = (dateValue) => {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const getLocalTodayInputMin = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
