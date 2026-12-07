'use client';

import {useEffect, useRef, type ReactNode} from 'react';
import {inView} from 'motion';

export function AnimatedSequence({as: Tag = 'div', children, className, pauseOffscreen = false, 'aria-hidden': ariaHidden}: {
  as?: 'div' | 'ol';
  children: ReactNode;
  className: string;
  pauseOffscreen?: boolean;
  'aria-hidden'?: true;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    element.dataset.sequence = 'waiting';
    const stop = inView(element, () => {
      element.dataset.sequence = 'playing';
      if (pauseOffscreen) return () => {element.dataset.sequence = 'paused';};
    }, {amount: 0.14});

    return () => {
      stop();
      delete element.dataset.sequence;
    };
  }, [pauseOffscreen]);

  return (
    <Tag className={className} ref={(element: HTMLElement | null) => {ref.current = element;}} aria-hidden={ariaHidden}>
      {children}
    </Tag>
  );
}
