export const UZBEK_PHONE_PREFIX = '+998';
const nationalLength = 9;

export function normalizePhone(value: string): string {
  let digits = value.replace(/\D/g, '');
  const explicitCountryCode = /^\s*(?:\+|00)/.test(value);

  if (digits.startsWith('00')) digits = digits.slice(2);
  if (!explicitCountryCode) {
    if (digits.startsWith('0')) digits = digits.slice(1);
    if (digits.length <= 9 || !digits.startsWith('998')) digits = `998${digits}`;
  }

  return `+${digits}`;
}

export function isUzbekPhone(value: string): boolean {
  return /^\+?[\d\s().-]+$/.test(value.trim()) && /^\+998\d{9}$/.test(normalizePhone(value));
}

export function formatUzbekPhone(value: string): string {
  const normalized = normalizePhone(value);
  const match = normalized.match(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/);
  return match ? `+998 ${match[1]} ${match[2]} ${match[3]} ${match[4]}` : value;
}

export function maskUzbekPhone(value: string): string {
  if (!/^\+?[\d\s().-]+$/.test(value)) return value;
  const normalized = normalizePhone(value);
  if (!normalized.startsWith('+998') || normalized.length > 13) return value;

  const local = normalized.slice(4);
  return ['+998', local.slice(0, 2), local.slice(2, 5), local.slice(5, 7), local.slice(7, 9)]
    .filter(Boolean)
    .join(' ');
}

function splitPhoneInput(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('00998') && (value.trimStart().startsWith('00') && digits.length >= 14)) {
    return {digits: digits.slice(5), prefixLength: 5};
  }
  if (digits.startsWith('998') && (value.trimStart().startsWith('+') || digits.length >= 12)) {
    return {digits: digits.slice(3), prefixLength: 3};
  }
  return {digits, prefixLength: 0};
}

export function readUzbekNationalDigits(value: string): string {
  return splitPhoneInput(value).digits.slice(0, nationalLength);
}

export function maskUzbekNationalNumber(value: string): string {
  const digits = readUzbekNationalDigits(value);
  if (digits.length <= 2) return digits;

  const groups = [digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return `(${digits.slice(0, 2)}) ${groups.join('-')}`;
}

export function countPhoneDigits(value: string): number {
  return value.replace(/\D/g, '').length;
}

export function editUzbekNationalDigits(current: string, start: number, end: number, insertion: string) {
  const before = current.slice(0, start);
  const after = current.slice(end);
  const inserted = readUzbekNationalDigits(insertion).slice(0, nationalLength - before.length - after.length);
  return {digits: before + inserted + after, caret: before.length + inserted.length};
}

export function readUzbekPhoneEdit(value: string, cursor: number) {
  const {digits, prefixLength} = splitPhoneInput(value);
  const before = Math.max(0, countPhoneDigits(value.slice(0, cursor)) - prefixLength);
  if (prefixLength) return {digits: digits.slice(0, nationalLength), caret: Math.min(before, nationalLength)};

  // Keep the digits after the caret when an insertion exceeds the limit.
  const after = digits.slice(before, before + nationalLength);
  const leading = digits.slice(0, Math.min(before, nationalLength - after.length));
  return {digits: leading + after, caret: leading.length};
}

export function phoneCaretPosition(mask: string, digitOffset: number): number {
  if (digitOffset === 0) return 0;
  for (let index = 0; index < mask.length; index++) {
    if (/\d/.test(mask[index]) && --digitOffset === 0) return index + 1;
  }
  return mask.length;
}
