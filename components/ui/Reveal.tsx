'use client';

import {useEffect, useRef, type ReactNode} from 'react';

function isOnScreen(element: HTMLElement) {
  const {top, bottom, left, right, height} = element.getBoundingClientRect();
  const visibleHeight = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
  // The entrance starts 12 px below the final position, so leave that much room at the edge.
  return height > 0 && visibleHeight >= Math.min(22, height / 3) && left < window.innerWidth && right > 0;
}

function observeReveals(elements: HTMLElement[], interval: number) {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const pending = new Map<HTMLElement, {timer: number; start: number}>();
  let lastStart = -Infinity;

  function cancel(element: HTMLElement) {
    window.clearTimeout(pending.get(element)?.timer);
    pending.delete(element);
  }

  function show(element: HTMLElement, focused = false) {
    cancel(element);
    if (element.dataset.reveal !== 'waiting' || (!focused && !isOnScreen(element))) return;
    element.dataset.reveal = focused ? 'visible' : 'shown';
    if (!focused) lastStart = performance.now();
    observer.unobserve(element);
  }

  const observer = new IntersectionObserver((entries) => {
    const entering = new Set<HTMLElement>();
    for (const {target, isIntersecting} of entries) {
      const element = target as HTMLElement;
      if (isIntersecting && isOnScreen(element)) entering.add(element);
      else cancel(element);
    }

    const now = performance.now();
    let start = Math.max(now, lastStart + interval, ...Array.from(pending.values(), (item) => item.start + interval));
    for (const element of elements) {
      if (!entering.has(element) || pending.has(element) || element.dataset.reveal !== 'waiting') continue;
      if (start <= now) show(element);
      else pending.set(element, {timer: window.setTimeout(() => show(element), start - now), start});
      start += interval;
    }
  }, {threshold: [0, 0.08, 0.16, 0.25, 0.34]});

  const onFocus = (event: FocusEvent) => show(event.currentTarget as HTMLElement, true);
  for (const element of elements) {
    if (element.contains(document.activeElement)) continue;
    element.dataset.reveal = 'waiting';
    element.addEventListener('focusin', onFocus);
    observer.observe(element);
  }

  return () => {
    observer.disconnect();
    for (const element of elements) {
      cancel(element);
      element.removeEventListener('focusin', onFocus);
      delete element.dataset.reveal;
    }
  };
}

export function Reveal({children, className}: {children: ReactNode; className?: string}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current ? observeReveals([ref.current], 0) : undefined, []);
  return <div ref={ref} className={['reveal', className].filter(Boolean).join(' ')}>{children}</div>;
}

export function RevealGroup({as: Tag = 'div', children, className, interval = 90, role, 'aria-label': label}: {
  as?: 'div' | 'ol';
  children: ReactNode;
  className: string;
  interval?: number;
  role?: 'table';
  'aria-label'?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    return observeReveals(Array.from(ref.current.children).filter((child): child is HTMLElement => child instanceof HTMLElement), interval);
  }, [interval]);

  return <Tag ref={(element: HTMLElement | null) => {ref.current = element;}} className={className} role={role} aria-label={label}>{children}</Tag>;
}
