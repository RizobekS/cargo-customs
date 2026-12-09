import {describe, expect, it} from 'vitest';
import {calculationLeadSchema, modalLeadSchema} from '@/lib/validation';

const common = {
  locale: 'ru' as const,
  phone: '+998 90 123 45 67',
  consent: true,
  pageUrl: 'https://www.cargo-customs.com/ru',
  website: ''
};

describe('lead schemas', () => {
  it('accepts and normalizes a modal lead', () => {
    const result = modalLeadSchema.parse({source: 'modal', fullName: 'Иванов Иван', ...common});
    expect(result.phone).toBe('+998901234567');
    expect(result.consent).toBe(true);
  });

  it('rejects an invalid calculation lead', () => {
    const result = calculationLeadSchema.safeParse({
      source: 'calculation',
      company: 'Cargo LLC',
      contactName: 'Ali Valiyev',
      email: 'not-an-email',
      ...common
    });
    expect(result.success).toBe(false);
  });

  it('limits user-controlled strings', () => {
    const result = modalLeadSchema.safeParse({
      source: 'modal',
      fullName: 'A'.repeat(121),
      ...common
    });
    expect(result.success).toBe(false);
  });
});
