import type {ScrollSmoother} from 'gsap/ScrollSmoother';

let current: ScrollSmoother | null = null;

export function getSmoothScroll() {
  return current;
}

export function setSmoothScroll(smoother: ScrollSmoother | null) {
  current = smoother;
}
