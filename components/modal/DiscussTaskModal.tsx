'use client';

import {useTranslations} from 'next-intl';
import type {Locale} from '@/i18n/routing';
import {CloseIcon} from '@/components/ui/Icons';
import {DiscussTaskForm} from '@/components/forms/DiscussTaskForm';

export function DiscussTaskModal({locale, onClose, onSuccess}: {locale: Locale; onClose: () => void; onSuccess: () => void}) {
  const t = useTranslations();
  return (
    <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="discuss-title" aria-describedby="discuss-description">
      <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}><CloseIcon /></button>
      <h2 id="discuss-title">{t('discussModal.title')}</h2>
      <p id="discuss-description">{t('discussModal.description')}</p>
      <DiscussTaskForm locale={locale} onCancel={onClose} onSuccess={onSuccess} />
    </div>
  );
}
