import {describe, expect, it} from 'vitest';
import {formatUzbekPhone, isUzbekPhone, maskUzbekPhone, normalizePhone} from '@/lib/phone';

describe('Uzbekistan phone helpers', () => {
  it('normalizes common local formats', () => {
    expect(normalizePhone('90 123 45 67')).toBe('+998901234567');
    expect(normalizePhone('+998 (90) 123-45-67')).toBe('+998901234567');
  });

  it('validates the normalized length', () => {
    expect(isUzbekPhone('+998 90 123 45 67')).toBe(true);
    expect(isUzbekPhone('+998 90 123')).toBe(false);
    expect(isUzbekPhone('+998 90 123 45 671')).toBe(false);
    expect(isUzbekPhone('+1 234 567 8900')).toBe(false);
  });

  it('formats a valid normalized value', () => {
    expect(formatUzbekPhone('998901234567')).toBe('+998 90 123 45 67');
  });

  it('groups partial input for the modal without disguising invalid numbers', () => {
    expect(maskUzbekPhone('90123')).toBe('+998 90 123');
    expect(maskUzbekPhone('+998 901234567')).toBe('+998 90 123 45 67');
    expect(maskUzbekPhone('+123')).toBe('+123');
    expect(maskUzbekPhone('')).toBe('');
  });
});
