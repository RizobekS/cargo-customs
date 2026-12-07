'use client';

import {Controller, useForm} from 'react-hook-form';
import {useTranslations} from 'next-intl';
import type {Locale} from '@/i18n/routing';
import type {ModalFormInput, ModalFormValues} from '@/lib/validation';
import {readUtm, submitLead} from '@/lib/client-leads';
import {ArrowIcon} from '@/components/ui/Icons';
import {UzbekPhoneInput} from './UzbekPhoneInput';

export function DiscussTaskForm({
  locale,
  onCancel,
  onSuccess
}: {
  locale: Locale;
  onCancel: () => void;
  onSuccess: () => void;
}) {
  const t = useTranslations();
  const {
    control,
    register,
    handleSubmit,
    formState: {errors, isSubmitting},
    setError
  } = useForm<ModalFormInput, unknown, ModalFormValues>({
    resolver: async (...args) => {
      const {resolveModalForm} = await import('./lead-resolvers');
      return resolveModalForm(...args);
    },
    defaultValues: {fullName: '', phone: '', consent: false, website: ''}
  });
  const errorText = (message?: string) => message ? t(`validation.${message}`) : '';
  const onSubmit = handleSubmit(async (values) => {
    try {
      await submitLead({
        source: 'modal',
        locale,
        ...values,
        pageUrl: window.location.href,
        utm: readUtm()
      });
      onSuccess();
    } catch {
      setError('root', {message: 'network'});
    }
  });

  return (
    <form className="modal-form" onSubmit={onSubmit} noValidate>
      <label>
        <span>{t('discussModal.fullName')}</span>
        <input {...register('fullName')} placeholder={t('discussModal.fullNamePlaceholder')} autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby="modal-name-error" />
        <small id="modal-name-error" role="alert">{errorText(errors.fullName?.message)}</small>
      </label>
      <label>
        <span>{t('discussModal.phone')}</span>
        <Controller
          name="phone"
          control={control}
          render={({field}) => (
            <UzbekPhoneInput {...field} placeholder={t('discussModal.phonePlaceholder')} invalid={!!errors.phone} errorId="modal-phone-error" />
          )}
        />
        <small id="modal-phone-error" role="alert">{errorText(errors.phone?.message)}</small>
      </label>
      <label className="checkbox-field checkbox-field--modal">
        <input {...register('consent')} type="checkbox" />
        <span aria-hidden="true" />
        {t('common.consent')}
      </label>
      <small className="checkbox-error" role="alert">{errorText(errors.consent?.message)}</small>
      <label className="honeypot" aria-hidden="true">Website<input {...register('website')} tabIndex={-1} autoComplete="off" /></label>
      {errors.root && <p className="form-error" role="alert">{t('common.error')}</p>}
      <div className="modal-form__actions">
        <button className="button button--outline" type="button" onClick={onCancel}>{t('discussModal.cancel')}</button>
        <button className="button button--primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('common.loading') : t('discussModal.submit')}<ArrowIcon />
        </button>
      </div>
      <p className="modal-form__phone">{t('discussModal.orCall')} <a href="tel:+998711234567">{t('common.dispatchPhone')}</a></p>
    </form>
  );
}
