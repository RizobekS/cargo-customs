import {useTranslations} from 'next-intl';
import {FigmaAsset} from '@/components/ui/FigmaAsset';
import {Reveal} from '@/components/ui/Reveal';

const mapUrl = 'https://maps.google.com/?q=Malaya+Koltsevaya+doroga+8G+Tashkent';

export function Contacts() {
  const t = useTranslations();
  return (
    <section className="section contacts" id="contacts" aria-labelledby="contacts-title">
      <div className="contacts__content">
        <div className="shell">
          <Reveal className="contacts__top">
            <h2 id="contacts-title">{t('contacts.title')}</h2>
            <div className="contact-list">
              <div><span>{t('contacts.addressLabel')}</span><a href={mapUrl} target="_blank" rel="noreferrer">{t('contacts.officeAddress')}</a></div>
              <div><span>{t('contacts.phoneLabel')}</span><a href="tel:+998884239999">{t('common.phone')}</a></div>
              <div><span>{t('contacts.emailLabel')}</span><a href="mailto:info@cargo-customs.com">{t('common.email')}</a></div>
              <div><span>{t('contacts.siteLabel')}</span><a href="https://www.cargo-customs.com">{t('common.site')}</a></div>
            </div>
          </Reveal>
        </div>
        <a className="map-art" href={mapUrl} target="_blank" rel="noreferrer" aria-label={t('contacts.mapLabel')}>
          <span className="map-art__canvas" aria-hidden="true">
            <FigmaAsset name="contacts-map-streets" className="map-art__streets" />
            <span className="map-art__street map-art__street--east">{t('contacts.mapStreet')}</span>
            <span className="map-art__street map-art__street--west">{t('contacts.mapStreet')}</span>
            <span className="map-art__fade" />
            <span className="map-art__halo" />
            <FigmaAsset name="contacts-map-pin" className="map-art__pin" />
            <span className="map-art__address">
              <small>{t('contacts.mapDistrict')}</small>
              <strong>{t('contacts.mapAddress')}</strong>
            </span>
          </span>
        </a>
      </div>
    </section>
  );
}
