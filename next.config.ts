import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

export default withNextIntl({
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['motion']
  }
});
