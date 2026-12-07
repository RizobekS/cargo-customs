import {useTranslations} from 'next-intl';
import {FigmaAsset} from '@/components/ui/FigmaAsset';
import {Reveal, RevealGroup} from '@/components/ui/Reveal';

const artwork = ['category-food', 'category-industry', 'category-automotive', 'category-materials'] as const;

export function CargoCategories() {
  const t = useTranslations();
  const items = t.raw('categories.items') as string[];
  return (
    <section className="section section--beige categories" aria-labelledby="categories-title">
      <div className="shell">
        <Reveal className="section-heading section-heading--split">
          <h2 id="categories-title">{t('categories.title')}</h2>
          <p>{t('categories.description')}</p>
        </Reveal>
        <RevealGroup className="category-grid card-sequence">
          {items.map((item, index) => (
            <article className="category-card" key={item}>
              <FigmaAsset name={artwork[index]} />
              <h3>{item}</h3>
            </article>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
