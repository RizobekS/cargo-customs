import type {MetadataRoute} from 'next';
import {routing} from '@/i18n/routing';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.cargo-customs.com';
  return routing.locales.map((locale) => ({
    url: `${origin}/${locale}`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: locale === 'ru' ? 1 : 0.9,
    alternates: {
      languages: Object.fromEntries(routing.locales.map((item) => [item, `${origin}/${item}`]))
    }
  }));
}
