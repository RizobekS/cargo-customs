import {useTranslations} from 'next-intl';
import {FigmaAsset} from '@/components/ui/FigmaAsset';
import {Reveal, RevealGroup} from '@/components/ui/Reveal';

type Transport = {title: string; label: string; description: string};
const artwork = ['transport-truck', 'transport-train', 'transport-plane', 'transport-ship'] as const;

export function TransportModes() {
  const t = useTranslations();
  const items = t.raw('transports.items') as Transport[];
  return (
    <section className="section transport" aria-labelledby="transport-title">
      <div className="shell">
        <Reveal className="section-heading section-heading--split">
          <h2 id="transport-title">{t('transports.title')}</h2>
          <p>{t('transports.description')}</p>
        </Reveal>
        <RevealGroup className="transport-grid card-sequence">
          {items.map((item, index) => (
            <article className="transport-card" key={item.title}>
              <FigmaAsset className="transport-illustration" name={artwork[index]} />
              <span className="transport-card__label">{item.label}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
