import { describe, expect, it } from 'vitest';
import {
  buildWhatsappLink,
  isValidIndianWhatsapp,
  normalizeIndianWhatsapp,
} from '../utils/whatsapp';

describe('whatsapp utilities', () => {
  it('normalizes +91 and leading 0 prefixes on Indian mobile numbers', () => {
    expect(normalizeIndianWhatsapp('+91 98765-43211')).toBe('9876543211');
    expect(normalizeIndianWhatsapp('09876543211')).toBe('9876543211');
  });

  it('rejects dummy and repeated digits while accepting valid numbers', () => {
    expect(isValidIndianWhatsapp('9876543210')).toBe(false);
    expect(isValidIndianWhatsapp('9999999999')).toBe(false);
    expect(isValidIndianWhatsapp('5123456789')).toBe(false);
    expect(isValidIndianWhatsapp('+91 9812345678')).toBe(true);
  });

  it('builds safe wa.me links with encoded messages', () => {
    expect(buildWhatsappLink('123')).toBeNull();
    expect(buildWhatsappLink('919812345678', 'Hi! Is this available?')).toBe(
      'https://wa.me/919812345678?text=Hi!%20Is%20this%20available%3F'
    );
  });
});
