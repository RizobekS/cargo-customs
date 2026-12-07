'use client';

import {useEffect} from 'react';
import type {Locale} from '@/i18n/routing';
import type {DialogState} from './LeadDialogs';
import {DiscussTaskModal} from './DiscussTaskModal';
import {LeadSuccessModal} from './LeadSuccessModal';
import {ModalBackdrop} from './ModalBackdrop';
import {useDialog} from './useDialog';

export function LeadDialogLayer({dialog, locale, onClose, onSuccess, onExit}: {
  dialog: DialogState;
  locale: Locale;
  onClose: () => void;
  onSuccess: () => void;
  onExit: () => void;
}) {
  const overlayRef = useDialog(dialog.kind, dialog.opener, onClose);

  useEffect(() => {
    if (!dialog.exitTo) return;
    // Keep the layer through the exit of both the card and the backdrop.
    const timer = window.setTimeout(onExit, 280);
    return () => window.clearTimeout(timer);
  }, [dialog.exitTo, onExit]);

  return (
    <div
      ref={overlayRef}
      className="modal-overlay"
      data-card-exiting={dialog.exitTo ? true : undefined}
      data-closing={dialog.exitTo === 'close' ? true : undefined}
      onClick={(event) => {if (event.target === event.currentTarget) onClose();}}
      onTransitionEnd={(event) => {
        if (dialog.exitTo === 'success' && event.propertyName === 'opacity' && event.target instanceof HTMLElement && event.target.classList.contains('modal-card')) {
          onExit();
        }
      }}
    >
      <ModalBackdrop />
      {dialog.kind === 'discuss' ? (
        <DiscussTaskModal locale={locale} onClose={onClose} onSuccess={onSuccess} />
      ) : (
        <LeadSuccessModal onClose={onClose} />
      )}
    </div>
  );
}
