'use client';

import {useLayoutEffect, useRef} from 'react';
import type {DialogKind} from './LeadDialogs';
import {getSmoothScroll} from '@/lib/smooth-scroll';

export function useDialog(kind: DialogKind, opener: HTMLElement | null, onClose: () => void) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    const root = document.documentElement;
    const body = document.body;
    const scrollbar = window.innerWidth - root.clientWidth;
    const originalOverflow = body.style.overflow;
    const originalRootOverflow = root.style.overflowY;
    const originalPadding = body.style.paddingRight;
    const smoother = getSmoothScroll();

    root.dataset.dialogScrollLock = 'active';
    if (smoother) {
      smoother.paused(true);
    } else {
      if (scrollbar > 0) body.style.paddingRight = `${parseFloat(getComputedStyle(body).paddingRight) + scrollbar}px`;
      body.style.overflow = 'hidden';
      root.style.overflowY = 'hidden';
    }

    function handleKeydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !overlay) return;
      const focusable = Array.from(overlay.querySelectorAll<HTMLElement>(
        'button, a[href], input, select, textarea, [tabindex]'
      )).filter((element) => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!overlay.contains(active) || active === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }

    document.addEventListener('keydown', handleKeydown);
    return () => {
      document.removeEventListener('keydown', handleKeydown);
      if (smoother && smoother === getSmoothScroll()) smoother.paused(false);
      delete root.dataset.dialogScrollLock;
      body.style.overflow = originalOverflow;
      body.style.paddingRight = originalPadding;
      root.style.overflowY = originalRootOverflow;
      queueMicrotask(() => {
        if (!overlay?.isConnected) opener?.focus({preventScroll: true});
      });
    };
  }, [onClose, opener]);

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    overlay.scrollTop = 0;
    overlay.querySelector<HTMLButtonElement>('.modal-close')?.focus({preventScroll: true});
  }, [kind]);

  return overlayRef;
}
