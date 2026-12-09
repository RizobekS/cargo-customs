import {hasLocale} from 'next-intl';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing, type Locale} from '@/i18n/routing';
import {LandingPage} from '@/components/LandingPage';

export default async function Page({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: 'CARGO-CUSTOMS',
    url: 'https://www.cargo-customs.com',
    telephone: '+998884239999',
    email: 'info@cargo-customs.com',
    address: {
      '@type': 'PostalAddress',
      streetAddress: t('common.address'),
      addressLocality: locale === 'ru' ? 'Ташкент' : locale === 'uz' ? 'Toshkent' : locale === 'zh' ? '塔什干' : 'Tashkent',
      addressCountry: 'UZ'
    },
    areaServed: 'UZ',
    serviceType: ['Customs clearance', 'Foreign trade consulting', 'Cargo logistics']
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd).replace(/</g, '\\u003c')}}
      />
      <LandingPage locale={locale as Locale} />
    </>
  );
}
