'use client';

import {Controller, useForm} from 'react-hook-form';
import {useTranslations} from 'next-intl';
import type {Locale} from '@/i18n/routing';
import {useLeadDialogs} from '@/components/modal/LeadDialogs';
import type {CalculationFormInput, CalculationFormValues} from '@/lib/validation';
import {readUtm, submitLead} from '@/lib/client-leads';
import {ArrowIcon} from '@/components/ui/Icons';
import {useRef} from 'react';
import {UzbekPhoneInput} from './UzbekPhoneInput';

export function CalculationLeadForm({locale}: {locale: Locale}) {
  const t = useTranslations();
  const {showSuccess} = useLeadDialogs();
  const submitRef = useRef<HTMLButtonElement>(null);
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
    setError
  } = useForm<CalculationFormInput, unknown, CalculationFormValues>({
    resolver: async (...args) => {
      const {resolveCalculationForm} = await import('./lead-resolvers');
      return resolveCalculationForm(...args);
    },
    defaultValues: {company: '', contactName: '', phone: '', email: '', consent: true, website: ''}
  });

  const errorText = (message?: string) => message ? t(`validation.${message}`) : '';

  const onSubmit = handleSubmit(async (values) => {
    try {
      await submitLead({
        source: 'calculation',
        locale,
        ...values,
        pageUrl: window.location.href,
        utm: readUtm()
      });
      reset();
      showSuccess(submitRef.current);
    } catch {
      setError('root', {message: 'network'});
    }
  });

  return (
    <form className="lead-form" onSubmit={onSubmit} noValidate aria-label={t('calculation.formTitle')}>
      <h3>{t('calculation.formTitle')}</h3>
      <div className="form-grid">
        <label>
          <span>{t('calculation.company')}</span>
          <input {...register('company')} placeholder={t('calculation.companyPlaceholder')} autoComplete="organization" aria-invalid={!!errors.company} aria-describedby="company-error" />
          <small id="company-error" role="alert">{errorText(errors.company?.message)}</small>
        </label>
        <label>
          <span>{t('calculation.contactName')}</span>
          <input {...register('contactName')} placeholder={t('calculation.contactPlaceholder')} autoComplete="name" aria-invalid={!!errors.contactName} aria-describedby="contact-error" />
          <small id="contact-error" role="alert">{errorText(errors.contactName?.message)}</small>
        </label>
        <label>
          <span>{t('calculation.phone')}</span>
          <Controller
            name="phone"
            control={control}
            render={({field}) => (
              <UzbekPhoneInput {...field} placeholder={t('calculation.phonePlaceholder')} invalid={!!errors.phone} errorId="calc-phone-error" />
            )}
          />
          <small id="calc-phone-error" role="alert">{errorText(errors.phone?.message)}</small>
        </label>
        <label>
          <span>{t('calculation.email')}</span>
          <input {...register('email')} placeholder={t('calculation.emailPlaceholder')} type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby="email-error" />
          <small id="email-error" role="alert">{errorText(errors.email?.message)}</small>
        </label>
      </div>
      <label className="checkbox-field">
        <input {...register('consent')} type="checkbox" />
        <span aria-hidden="true" />
        {t('common.consent')}
      </label>
      <small className="checkbox-error" role="alert">{errorText(errors.consent?.message)}</small>
      <label className="honeypot" aria-hidden="true">
        Website<input {...register('website')} tabIndex={-1} autoComplete="off" />
      </label>
      {errors.root && <p className="form-error" role="alert">{t('common.error')}</p>}
      <button ref={submitRef} className="button button--primary button--wide" type="submit" disabled={isSubmitting}>
        {isSubmitting ? t('common.loading') : t('calculation.submit')}<ArrowIcon />
      </button>
    </form>
  );
}
