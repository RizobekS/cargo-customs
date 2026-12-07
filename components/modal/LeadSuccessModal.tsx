'use client';

import {useTranslations} from 'next-intl';
import {CloseIcon} from '@/components/ui/Icons';
import {FigmaAsset} from '@/components/ui/FigmaAsset';

export function LeadSuccessModal({onClose}: {onClose: () => void}) {
  const t = useTranslations();
  return (
    <div className="modal-card modal-card--success" role="dialog" aria-modal="true" aria-labelledby="success-title" aria-describedby="success-description">
      <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}><CloseIcon /></button>
      <FigmaAsset name="modal-success-icon" className="success-icon" eager />
      <h2 id="success-title">{t('successModal.title')}</h2>
      <p id="success-description">{t('successModal.description')}</p>
    </div>
  );
}
