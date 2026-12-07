import {useTranslations} from 'next-intl';
import {ArrowIcon} from '@/components/ui/Icons';
import {HeroFlow} from './HeroFlow';

type Stat = {value: string; label: string};
type Commodity = {code: string; label: string};

export function Hero() {
  const t = useTranslations();
  const stats = t.raw('hero.stats') as Stat[];
  const ticker = t.raw('hero.ticker') as Commodity[];
  const titleLines = t.raw('hero.titleLines') as string[];

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="shell hero__inner">
        <div className="hero__copy">
          <h1 id="hero-title">
            {titleLines.map((line, index) => (
              <span key={line} className="hero-word">{line}{index < titleLines.length - 1 && '\n'}</span>
            ))}
          </h1>
          <p className="hero__description">{t('hero.description')}</p>
          <div className="hero__actions">
            <a className="button button--primary" href="#calculation">
              {t('common.sendDocuments')}<ArrowIcon />
            </a>
            <a className="text-link" href="#services">{t('hero.secondary')}</a>
          </div>
          <div className="hero-stats">
            {stats.map((stat) => (
              <div className="hero-stat" key={stat.value}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <HeroFlow />
      <div className="ticker">
        <ul className="ticker__track">
          {ticker.map(({code, label}) => (
            <li key={code}><b>{code}</b><span>{label}</span><i aria-hidden="true" /></li>
          ))}
        </ul>
        <div className="ticker__track" aria-hidden="true">
          {ticker.map(({code, label}) => (
            <div key={code}><b>{code}</b><span>{label}</span><i /></div>
          ))}
        </div>
      </div>
    </section>
  );
}
