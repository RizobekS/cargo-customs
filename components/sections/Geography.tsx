import {useTranslations} from 'next-intl';
import type {CSSProperties} from 'react';
import {FigmaAsset} from '@/components/ui/FigmaAsset';
import {AnimatedSequence} from '@/components/ui/AnimatedSequence';
import {Reveal} from '@/components/ui/Reveal';

const routeArt = '/figma/geography-rings-and-routes.svg';

// Centres of the Figma marker layers, relative to the 784 × 646 route art.
const markers = [
  {x: 345.53, y: 59.4, label: 'above'},
  {x: 533.71, y: 95.98, label: 'right'},
  {x: 636.32, y: 214.02, label: 'right'},
  {x: 656.84, y: 360.03, label: 'right'},
  {x: 556.65, y: 533.57, label: 'right'},
  {x: 266.41, y: 558.97, label: 'left'},
  {x: 140.64, y: 414.29, label: 'left'},
  {x: 147.64, y: 214.02, label: 'left'}
] as const;

export function Geography() {
  const t = useTranslations();
  const countries = t.raw('geography.countries') as string[];
  const destinations = t.raw('geography.destinations') as string[];
  return (
    <section className="section section--beige geography" aria-labelledby="geography-title">
      <FigmaAsset name="geography-world-map" className="geography__background" />
      <div className="shell geography__grid">
        <Reveal className="geography__copy">
          <h2 id="geography-title">{t('geography.title')}</h2>
          <p>{t('geography.description')}</p>
          <ul className="geography__countries">
            {countries.map((country) => <li key={country}>{country}</li>)}
          </ul>
        </Reveal>
        <AnimatedSequence className="geography-map" aria-hidden pauseOffscreen>
          <FigmaAsset name="geography-rings-and-routes" className="geography-map__art geography-map__static" />
          <svg className="geography-map__art geography-map__animated" viewBox="0 0 784 646" width="784" height="646" fill="none">
            <defs>
              {markers.map((_, index) => (
                <clipPath id={`geography-clip-${index}`} key={index}>
                  <circle className="geography-map__clip" cx="392" cy="322.824" r="284" style={{'--route-order': index} as CSSProperties} />
                </clipPath>
              ))}
            </defs>
            <use href={`${routeArt}#Vector`} />
            <use href={`${routeArt}#Vector_2`} />
            {markers.map((_, index) => (
              <g clipPath={`url(#geography-clip-${index})`} key={index}>
                <use href={`${routeArt}#Vector_${3 + index * 2}`} />
                <use href={`${routeArt}#Vector_${4 + index * 2}`} />
              </g>
            ))}
            <circle className="geography-map__orbiter" cx="392" cy="55.3412" r="4.4" fill="#899762" stroke="#F6F4EB" strokeWidth="1.6" />
          </svg>
          <div className="geography-map__center">{t('geography.center')}</div>
          {markers.map(({x, y, label}, index) => (
            <span className={`geography-marker geography-marker--${label}`} key={index} style={{'--route-order': index, left: `${x / 7.84}%`, top: `${y / 6.46}%`} as CSSProperties}>
              <span className="country-chip">{destinations[index]}</span>
            </span>
          ))}
        </AnimatedSequence>
      </div>
    </section>
  );
}
