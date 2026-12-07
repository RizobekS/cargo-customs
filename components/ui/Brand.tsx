import {useLocale, useTranslations} from 'next-intl';
import {FigmaAsset} from './FigmaAsset';

export function Brand({inverse = false}: {inverse?: boolean}) {
  const t = useTranslations('common');
  const localized = useLocale() !== 'ru';
  return (
    <span className={`brand${inverse ? ' brand--inverse' : ''}${localized ? ' brand--localized' : ''}`}>
      <FigmaAsset name={inverse ? 'logo-footer' : 'logo-header'} alt={`${t('companyName')} · ${t('brandTagline')}`} eager={!inverse} />
      {localized && <span className="brand__tagline" aria-hidden="true">{t('brandTagline')}</span>}
    </span>
  );
}
