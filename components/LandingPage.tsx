import {useTranslations} from 'next-intl';
import type {Locale} from '@/i18n/routing';
import {SiteFrame} from '@/components/layout/Header';
import {Footer} from '@/components/layout/Footer';
import {Hero} from '@/components/sections/Hero';
import {ProblemComparison} from '@/components/sections/ProblemComparison';
import {Services} from '@/components/sections/Services';
import {TransportModes} from '@/components/sections/TransportModes';
import {CargoCategories} from '@/components/sections/CargoCategories';
import {Process} from '@/components/sections/Process';
import {Geography} from '@/components/sections/Geography';
import {Benefits} from '@/components/sections/Benefits';
import {CalculationForm} from '@/components/sections/CalculationForm';
import {Contacts} from '@/components/sections/Contacts';
import {LeadDialogs} from '@/components/modal/LeadDialogs';

export function LandingPage({locale}: {locale: Locale}) {
  const t = useTranslations();

  return (
    <LeadDialogs locale={locale}>
      <a className="skip-link" href="#main-content">{t('common.skipContent')}</a>
      <SiteFrame locale={locale}>
        <main id="main-content" tabIndex={-1}>
          <Hero />
          <ProblemComparison />
          <Services />
          <TransportModes />
          <CargoCategories />
          <Process />
          <Geography />
          <Benefits />
          <CalculationForm locale={locale} />
          <Contacts />
        </main>
        <Footer />
      </SiteFrame>
    </LeadDialogs>
  );
}
