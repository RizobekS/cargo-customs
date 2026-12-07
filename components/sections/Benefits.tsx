import {useTranslations} from 'next-intl';
import {FigmaAsset} from '@/components/ui/FigmaAsset';
import {Reveal, RevealGroup} from '@/components/ui/Reveal';

type Benefit = {title: string; description: string};
const artwork = ['benefit-speed', 'benefit-protection', 'benefit-declarant', 'benefit-fees'] as const;

export function Benefits() {
  const t = useTranslations();
  const items = t.raw('benefits.items') as Benefit[];
  return (
    <section className="section benefits" id="benefits" aria-labelledby="benefits-title">
      <div className="shell">
        <Reveal><h2 id="benefits-title">{t('benefits.title')}</h2></Reveal>
        <RevealGroup className="benefits-grid card-sequence">
          {items.map((item, index) => (
            <article className="benefit-card" key={item.title}>
              <FigmaAsset name={artwork[index]} className="benefit-card__icon" />
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
