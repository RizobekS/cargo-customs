import {useTranslations} from 'next-intl';
import type {Locale} from '@/i18n/routing';
import {Reveal} from '@/components/ui/Reveal';
import {CalculationLeadForm} from '@/components/forms/CalculationLeadForm';

function FigmaChecklistMark() {
  return (
    <svg aria-hidden="true" className="calculation__check" width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x=".5" y=".5" width="19" height="19" stroke="var(--olive)" />
      <path d="m5 10.4 3.3 3.3L15 6.5" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CalculationForm({locale}: {locale: Locale}) {
  const t = useTranslations();
  const advantages = t.raw('calculation.advantages') as string[];
  return (
    <section className="section section--beige calculation" id="calculation" aria-labelledby="calculation-title">
      <div className="shell calculation__grid">
        <Reveal className="calculation__copy">
          <h2 id="calculation-title">{t('calculation.title')}</h2>
          <ul>
            {advantages.map((item) => <li key={item}><FigmaChecklistMark />{item}</li>)}
          </ul>
        </Reveal>
        <Reveal><CalculationLeadForm locale={locale} /></Reveal>
      </div>
    </section>
  );
}
