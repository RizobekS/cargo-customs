import {useTranslations} from 'next-intl';
import {DiscussButton} from '@/components/modal/LeadDialogs';
import {ArrowIcon} from '@/components/ui/Icons';
import {Reveal, RevealGroup} from '@/components/ui/Reveal';

type Service = {number: string; title: string; description: string; tags: string[]};

export function Services() {
  const t = useTranslations();
  const services = t.raw('services.items') as Service[];

  return (
    <section className="section section--beige services" id="services" aria-labelledby="services-title">
      <div className="shell services__grid">
        <Reveal className="services__intro">
          <h2 id="services-title">{t('services.title')}</h2>
          <p>{t('services.description')}</p>
          <DiscussButton className="button button--outline">{t('common.discuss')}<ArrowIcon /></DiscussButton>
        </Reveal>
        <RevealGroup className="services__list">
          {services.map((service) => (
            <article className="service-card" key={service.number}>
              <span className="service-card__number">{service.number}</span>
              <div className="service-card__body">
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <div className="tags">{service.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
              </div>
              <DiscussButton className="round-button" label={`${t('common.learnMore')}: ${service.title}`}>
                <ArrowIcon className="service-card__arrow" />
              </DiscussButton>
            </article>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
