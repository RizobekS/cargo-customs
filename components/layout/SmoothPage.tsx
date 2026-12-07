'use client';

import {useEffect, useRef, type ReactNode} from 'react';
import type {ScrollSmoother} from 'gsap/ScrollSmoother';
import {setSmoothScroll} from '@/lib/smooth-scroll';

const desktopMotion = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

function findAnchor(hash: string) {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

export function SmoothPage({children}: {children: ReactNode}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    if (!wrapper || !content || navigator.maxTouchPoints > 0) return;

    const root = document.documentElement;
    const body = document.body;
    const media = window.matchMedia(desktopMotion);
    let instance: ScrollSmoother | undefined;
    let disposed = false;
    let ignoreFocus = false;
    let originalScrollBehavior: [string, string] | undefined;

    function goTo(target: HTMLElement, smooth: boolean) {
      if (!instance) return;
      const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      instance.scrollTo(Math.max(0, instance.offset(target, 'top top') - padding), smooth);
    }

    function onHashChange() {
      const target = findAnchor(location.hash);
      if (target) goTo(target, false);
    }

    function onClick(event: MouseEvent) {
      if (!instance || instance.paused() || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
      const target = findAnchor(anchor.hash);
      if (!target) return;

      event.preventDefault();
      if (location.hash !== anchor.hash) history.pushState(null, '', anchor.hash);
      if (event.detail === 0) {
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        ignoreFocus = true;
        target.focus({preventScroll: true});
        ignoreFocus = false;
      }
      goTo(target, true);
    }

    function disable() {
      if (!instance || !originalScrollBehavior) return;
      const position = instance.scrollTop();
      instance.kill();
      instance = undefined;
      setSmoothScroll(null);
      delete root.dataset.smoothScroll;
      window.scrollTo({top: position, behavior: 'instant'});
      [root.style.scrollBehavior, body.style.scrollBehavior] = originalScrollBehavior;
    }

    const sync = async () => {
      if (!media.matches) {
        disable();
        return;
      }
      try {
        const [{gsap}, {ScrollTrigger}, {ScrollSmoother}] = await Promise.all([
          import('gsap'), import('gsap/ScrollTrigger'), import('gsap/ScrollSmoother')
        ]);
        if (disposed || !media.matches || instance || root.hasAttribute('data-dialog-scroll-lock')) return;

        originalScrollBehavior = [root.style.scrollBehavior, body.style.scrollBehavior];
        gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
        instance = ScrollSmoother.create({
          wrapper, content, smooth: 2, smoothTouch: false,
          onFocusIn: (_smoother, event) => !ignoreFocus && content.contains(event.target as Node)
        });
        setSmoothScroll(instance);
        root.dataset.smoothScroll = 'active';
        onHashChange();
      } catch {
        disable();
      }
    };

    const modalObserver = new MutationObserver(() => {
      if (!instance && !root.hasAttribute('data-dialog-scroll-lock')) void sync();
    });
    modalObserver.observe(root, {attributes: true, attributeFilter: ['data-dialog-scroll-lock']});
    media.addEventListener('change', sync);
    window.addEventListener('hashchange', onHashChange);
    document.addEventListener('click', onClick);
    void sync();
    return () => {
      disposed = true;
      disable();
      modalObserver.disconnect();
      media.removeEventListener('change', sync);
      window.removeEventListener('hashchange', onHashChange);
      document.removeEventListener('click', onClick);
    };
  }, []);

  return <div id="smooth-wrapper" ref={wrapperRef}><div id="smooth-content" ref={contentRef}>{children}</div></div>;
}
