'use client';

import {createContext, useCallback, useContext, useMemo, useState} from 'react';
import dynamic from 'next/dynamic';
import type {Locale} from '@/i18n/routing';

const LeadDialogLayer = dynamic(() => import('./LeadDialogLayer').then((module) => module.LeadDialogLayer), {ssr: false});

export type DialogKind = 'discuss' | 'success';
export type DialogState = {kind: DialogKind; opener: HTMLElement | null; exitTo?: 'success' | 'close'};
type DialogActions = {showDiscuss: () => void; showSuccess: (opener?: HTMLElement | null) => void};
const LeadDialogContext = createContext<DialogActions | null>(null);

function completeExit(dialog: DialogState, destination: NonNullable<DialogState['exitTo']>): DialogState | null {
  return destination === 'close' ? null : {kind: 'success', opener: dialog.opener};
}

export function LeadDialogs({children, locale}: {children: React.ReactNode; locale: Locale}) {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const close = useCallback(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setDialog((current) => {
      if (!current || current.exitTo === 'close') return current;
      return reducedMotion ? null : {...current, exitTo: 'close'};
    });
  }, []);
  const finishExit = useCallback(() => {
    setDialog((current) => current?.exitTo ? completeExit(current, current.exitTo) : current);
  }, []);
  function showDiscussSuccess() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setDialog((current) => {
      if (!current || current !== dialog || current.kind !== 'discuss' || current.exitTo) return current;
      return reducedMotion ? completeExit(current, 'success') : {...current, exitTo: 'success'};
    });
  }
  const actions = useMemo<DialogActions>(() => ({
    showDiscuss: () => setDialog({kind: 'discuss', opener: document.activeElement as HTMLElement | null}),
    showSuccess: (opener) => setDialog((current) => current ?? {kind: 'success', opener: opener ?? null})
  }), []);

  return (
    <LeadDialogContext value={actions}>
      <div inert={dialog !== null}>{children}</div>
      {dialog && (
        <LeadDialogLayer dialog={dialog} locale={locale} onClose={close} onSuccess={showDiscussSuccess} onExit={finishExit} />
      )}
    </LeadDialogContext>
  );
}

export function useLeadDialogs() {
  const actions = useContext(LeadDialogContext);
  if (!actions) throw new Error('Lead dialogs must be rendered inside LeadDialogs');
  return actions;
}

export function DiscussButton({children, className, label}: {children: React.ReactNode; className: string; label?: string}) {
  const {showDiscuss} = useLeadDialogs();
  return <button type="button" className={className} aria-label={label} onClick={showDiscuss}>{children}</button>;
}
