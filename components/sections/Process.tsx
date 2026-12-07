import {useTranslations} from 'next-intl';
import {Reveal, RevealGroup} from '@/components/ui/Reveal';

type Step = {number: string; title: string; time: string | null; description: string};

export function Process() {
  const t = useTranslations();
  const steps = t.raw('process.steps') as Step[];
  return (
    <section className="section process" id="process" aria-labelledby="process-title">
      <div className="shell">
        <Reveal className="section-heading section-heading--split process__heading">
          <h2 id="process-title">{t('process.title')}</h2>
          <p>{t('process.description')}</p>
        </Reveal>
        <RevealGroup as="ol" className="process-line" interval={280}>
          {steps.map((step) => (
            <li key={step.number}>
              <div className="process-line__meta">
                <span className="process-line__number">{t('process.stepLabel', {number: step.number})}</span>
                {step.time && <span className="process-line__time">{step.time}</span>}
              </div>
              <span className="process-line__dot" aria-hidden="true" />
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </li>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
