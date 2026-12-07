'use client';

import {useEffect, useRef} from 'react';
import {animate} from 'motion';
import {FigmaAsset} from '@/components/ui/FigmaAsset';

// Accent stroke and marker geometry from Vector_33 and Vector_34 in hero-flow.svg.
const route = 'M147.991 790.065C371.631 701.972 424.252 681.244 582.115 619.06C739.978 556.876 712.078 370.312 948.873 277.037';
const marker = 'M586.775 630.9C593.314 628.324 596.527 620.935 593.951 614.396C591.376 607.858 583.987 604.645 577.448 607.22C570.909 609.796 567.696 617.185 570.272 623.724C572.848 630.263 580.236 633.476 586.775 630.9Z';

export function HeroFlow() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const hero = svg?.closest('.hero');
    const path = svg?.querySelector<SVGPathElement>('#hero-accent-route');
    const pulse = svg?.querySelector<SVGGElement>('.hero-flow__pulse');
    if (!svg || !hero || !path || !pulse || !('IntersectionObserver' in window)) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;
    const length = path.getTotalLength();
    let visibleLength = length;
    let inView = false;

    const measure = () => {
      const bounds = svg.getBoundingClientRect();
      if (!bounds.width) return;
      const edge = (hero.getBoundingClientRect().right - bounds.left) * svg.viewBox.baseVal.width / bounds.width;
      // Stop just inside the visible edge when the SVG is cropped by the hero.
      let left = 0;
      let right = length;
      for (let index = 0; index < 12; index++) {
        const middle = (left + right) / 2;
        if (path.getPointAtLength(middle).x < edge - 5) left = middle;
        else right = middle;
      }
      visibleLength = left;
    };

    measure();
    const wave = animate(0, 1, {
      autoplay: false, delay: 1.05, duration: 6.2, repeat: Infinity, ease: 'linear',
      onUpdate(value) {
        const phase = Math.min(value / 0.97, 1);
        const {x, y} = path.getPointAtLength(phase * visibleLength);
        pulse.setAttribute('transform', `translate(${x} ${y})`);
        pulse.setAttribute('opacity', String(Math.max(0, Math.min(phase / 0.16, (1 - phase) / 0.14, 1))));
      }
    });

    const sync = () => {
      const playing = inView && !document.hidden && !reduced.matches;
      svg.dataset.cargoMotion = playing ? 'playing' : 'paused';
      if (playing) wave.play();
      else wave.pause();
    };

    const observer = new IntersectionObserver(([entry]) => {inView = entry.isIntersecting; sync();});
    observer.observe(hero);
    const resize = new ResizeObserver(measure);
    resize.observe(hero);
    resize.observe(svg);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);

    return () => {
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
      wave.stop();
    };
  }, []);

  return (
    <div className="hero-lines" aria-hidden="true">
      <FigmaAsset name="hero-flow" className="hero-flow__static" eager />
      <svg ref={svgRef} className="hero-flow__animated" width="1058" height="1166" viewBox="0 0 1058 1166" fill="none">
        <defs>
          <linearGradient id="hero-route-ink" x1="-69.6515" y1="237.544" x2="798.595" y2="-104.466" gradientUnits="userSpaceOnUse">
            <stop offset=".0384556" stopColor="#4A5335" stopOpacity="0" />
            <stop offset=".317306" stopColor="#4A5335" />
            <stop offset=".730773" stopColor="#4A5335" />
            <stop offset="1" stopColor="#4A5335" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hero-route-fade" x1="131.744" x2="517.531" gradientUnits="userSpaceOnUse">
            <stop stopColor="white" stopOpacity="0" />
            <stop offset="1" stopColor="white" />
          </linearGradient>
          <mask id="hero-route-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1058" height="1166">
            <rect width="1058" height="1166" fill="url(#hero-route-fade)" />
          </mask>
        </defs>
        <image href="/figma/hero-flow-background.svg" width="1058" height="1166" />
        <path id="hero-accent-route" className="hero-flow__route" d={route} pathLength="1" stroke="url(#hero-route-ink)" strokeWidth="3.71858" mask="url(#hero-route-mask)" />
        <path className="hero-flow__marker" d={marker} fill="white" stroke="#4A5335" strokeWidth="3.71858" />
        <g mask="url(#hero-route-mask)">
          <g className="hero-flow__pulse" opacity="0">
            <circle r="14" fill="#B4BE8A" opacity=".42" />
            <circle r="6" fill="#EEF2D6" stroke="#4A5335" strokeWidth="1.5" />
          </g>
        </g>
      </svg>
    </div>
  );
}
