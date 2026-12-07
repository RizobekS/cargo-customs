import {useTranslations} from 'next-intl';
import {CheckIcon, CloseIcon} from '@/components/ui/Icons';
import {Reveal, RevealGroup} from '@/components/ui/Reveal';

type Row = {criterion: string; left: string; right: string};

export function ProblemComparison() {
  const t = useTranslations();
  const rows = t.raw('problem.rows') as Row[];

  return (
    <section className="section section--problem" aria-labelledby="problem-title">
      <div className="shell">
        <Reveal className="section-heading section-heading--split">
          <h2 id="problem-title">{t('problem.title')}</h2>
          <p>{t('problem.description')}</p>
        </Reveal>
        <RevealGroup className="comparison" role="table" aria-label={t('problem.title')}>
          <div className="comparison__head" role="row">
            <strong role="columnheader">{t('problem.criterionTitle')}</strong>
            <strong role="columnheader">{t('problem.leftTitle')}</strong>
            <strong role="columnheader">{t('problem.rightTitle')}</strong>
          </div>
          {rows.map((row) => (
            <div className="comparison__row" role="row" key={row.criterion}>
              <strong role="rowheader">{row.criterion}</strong>
              <span role="cell"><i className="comparison__icon comparison__icon--bad"><CloseIcon /></i>{row.left}</span>
              <span role="cell"><i className="comparison__icon"><CheckIcon /></i>{row.right}</span>
            </div>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
