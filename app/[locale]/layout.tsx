import '@fontsource-variable/inter';
import '@fontsource-variable/montserrat';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '../globals.css';
import type {Metadata} from 'next';
import {NextIntlClientProvider, hasLocale} from 'next-intl';
import {getMessages, getTranslations, setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.cargo-customs.com';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({locale, namespace: 'metadata'});
  const canonical = `${siteUrl}/${locale}`;

  return {
    metadataBase: new URL(siteUrl),
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical,
      languages: {
        ru: `${siteUrl}/ru`,
        uz: `${siteUrl}/uz`,
        en: `${siteUrl}/en`,
        'zh-CN': `${siteUrl}/zh`,
        'x-default': `${siteUrl}/ru`
      }
    },
    openGraph: {
      type: 'website',
      url: canonical,
      siteName: 'CARGO-CUSTOMS',
      title: t('title'),
      description: t('description'),
      locale: locale === 'zh' ? 'zh_CN' : locale
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description')
    },
    icons: {icon: '/favicon.svg'}
  };
}

export default async function LocaleLayout({
  children,
  params
}: Readonly<{children: React.ReactNode; params: Promise<{locale: string}>}>) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const {common, header, footer, calculation, discussModal, successModal, validation} = await getMessages();
  const messages = {common, header, footer, calculation, discussModal, successModal, validation};

  return (
    <html lang={locale === 'zh' ? 'zh-CN' : locale}>
      <body className={locale === 'zh' ? 'locale-zh' : undefined}>
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
