'use client';

import type {ComponentProps} from 'react';
import {
  countPhoneDigits,
  editUzbekNationalDigits,
  maskUzbekNationalNumber,
  phoneCaretPosition,
  readUzbekNationalDigits,
  readUzbekPhoneEdit,
  UZBEK_PHONE_PREFIX
} from '@/lib/phone';

type PhoneInputProps = Pick<ComponentProps<'input'>, 'name' | 'ref' | 'onBlur' | 'placeholder'> & {
  value: string;
  onChange: (digits: string) => void;
  invalid: boolean;
  errorId: string;
};

export function UzbekPhoneInput({value, onChange, invalid, errorId, ...inputProps}: PhoneInputProps) {
  const prefixId = `${errorId}-prefix`;

  function commit(input: HTMLInputElement, {digits, caret}: {digits: string; caret: number}) {
    const mask = maskUzbekNationalNumber(digits);
    const offset = phoneCaretPosition(mask, caret);
    input.value = mask;
    input.setSelectionRange(offset, offset);
    onChange(digits);
  }

  return (
    <span className="phone-field">
      <span className="phone-field__prefix" id={prefixId} aria-hidden="true">{UZBEK_PHONE_PREFIX}</span>
      <input
        {...inputProps}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        dir="ltr"
        value={maskUzbekNationalNumber(value)}
        aria-invalid={invalid}
        aria-describedby={`${prefixId} ${errorId}`}
        onChange={(event) => {
          const input = event.currentTarget;
          commit(input, readUzbekPhoneEdit(input.value, input.selectionStart ?? input.value.length));
        }}
        onPaste={(event) => {
          event.preventDefault();
          const input = event.currentTarget;
          const digits = readUzbekNationalDigits(event.clipboardData.getData('text'));
          if (digits) {
            const start = countPhoneDigits(input.value.slice(0, input.selectionStart ?? 0));
            const end = countPhoneDigits(input.value.slice(0, input.selectionEnd ?? input.value.length));
            commit(input, editUzbekNationalDigits(value, start, end, digits));
          }
        }}
        onKeyDown={(event) => {
          const input = event.currentTarget;
          const position = input.selectionStart;
          if (event.altKey || event.ctrlKey || event.metaKey || position === null || position !== input.selectionEnd) return;
          if (event.key !== 'Backspace' && event.key !== 'Delete') return;

          // Delete the nearest digit even when the caret is beside a mask separator.
          const offset = countPhoneDigits(input.value.slice(0, position)) - (event.key === 'Backspace' ? 1 : 0);
          if (offset < 0 || offset >= value.length) return;
          event.preventDefault();
          commit(input, editUzbekNationalDigits(value, offset, offset + 1, ''));
        }}
      />
    </span>
  );
}
