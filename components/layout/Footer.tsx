import {useTranslations} from 'next-intl';
import {Brand} from '@/components/ui/Brand';
import {FigmaAsset} from '@/components/ui/FigmaAsset';

export function Footer() {
  const t = useTranslations();
  const services = t.raw('footer.services') as string[];
  return (
    <footer className="footer">
      <FigmaAsset name="footer-dots" className="footer__dots" />
      <div className="shell footer__grid">
        <div className="footer__brand">
          <Brand inverse />
          <p>{t('footer.description')}</p>
        </div>
        <div>
          <h2>{t('footer.navigation')}</h2>
          <a href="#services">{t('header.services')}</a>
          <a href="#process">{t('header.process')}</a>
          <a href="#benefits">{t('header.benefits')}</a>
          <a href="#calculation">{t('footer.audit')}</a>
          <a href="#contacts">{t('header.contacts')}</a>
        </div>
        <div>
          <h2>{t('footer.servicesTitle')}</h2>
          {services.map((service) => <a href="#services" key={service}>{service}</a>)}
        </div>
        <div>
          <h2>{t('footer.contactsTitle')}</h2>
          <a href="tel:+998884239999">{t('common.phone')}</a>
          <a href="mailto:info@cargo-customs.com">{t('common.email')}</a>
          <span>{t('footer.address')}</span>
        </div>
      </div>
      <FigmaAsset name="footer-wordmark" className="footer__word" />
      <div className="shell footer__bottom">
        <span>{t('footer.copyright')}</span>
        <span className="footer__requisites">{t('footer.requisites')}</span>
      </div>
    </footer>
  );
}
