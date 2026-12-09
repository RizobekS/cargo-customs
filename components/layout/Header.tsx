'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import {useTranslations} from 'next-intl';
import type {Locale} from '@/i18n/routing';
import {useLeadDialogs} from '@/components/modal/LeadDialogs';
import {Brand} from '@/components/ui/Brand';
import {MenuIcon} from '@/components/ui/Icons';
import {SmoothPage} from './SmoothPage';

const localeLabels: Record<Locale, string> = {ru: 'RU', uz: 'UZ', en: 'EN', zh: '中文'};

function LanguageLinks({locale, mobile = false}: {locale: Locale; mobile?: boolean}) {
  const t = useTranslations('header');

  return (
    <div className={`language-switcher${mobile ? ' language-switcher--mobile' : ''}`} role="group" aria-label={t('language')}>
      {(Object.keys(localeLabels) as Locale[]).map((item) => (
        <a
          key={item}
          className={item === locale ? 'is-active' : undefined}
          aria-current={item === locale ? 'page' : undefined}
          href={`/${item}`}
          hrefLang={item === 'zh' ? 'zh-CN' : item}
          onClick={(event) => {
            if (window.location.hash) event.currentTarget.href = `/${item}${window.location.hash}`;
          }}
        >
          {localeLabels[item]}
        </a>
      ))}
    </div>
  );
}

function MainNavigation({locale, fixed = false, open, setOpen}: {
  locale: Locale;
  fixed?: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const t = useTranslations();
  const {showDiscuss} = useLeadDialogs();
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuId = fixed ? 'fixed-mobile-navigation' : 'mobile-navigation';
  const navigation = [
    {href: '#services', label: t('header.services')},
    {href: '#process', label: t('header.process')},
    {href: '#benefits', label: t('header.benefits')},
    {href: '#contacts', label: t('header.contacts')}
  ];

  return (
      <div className="main-nav">
        <div className="shell main-nav__inner">
          <a href="#top" className="brand-link" onClick={() => setOpen(false)}><Brand /></a>
          <nav id={menuId} className={`nav-links ${open ? 'is-open' : ''}`} aria-label={t('footer.navigation')}>
            {navigation.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</a>
            ))}
            <div className="nav-mobile-languages"><LanguageLinks locale={locale} mobile /></div>
            <button className="button button--primary nav-mobile-cta" onClick={() => {menuButton.current?.focus(); setOpen(false); showDiscuss();}}>{t('common.discuss')}</button>
          </nav>
          <div className="nav-actions">
            <div className="nav-contact">
              <a className="nav-phone" href="tel:+998711234567">{t('common.dispatchPhone')}</a>
              <span>{t('header.availability')}</span>
            </div>
            {fixed && <div className="fixed-languages"><LanguageLinks locale={locale} /></div>}
            <button
              ref={menuButton}
              className="menu-button"
              type="button"
              aria-expanded={open}
              aria-controls={menuId}
              aria-label={open ? t('header.closeMenu') : t('header.openMenu')}
              onClick={() => setOpen(!open)}
            >
              <MenuIcon open={open} />
            </button>
          </div>
        </div>
      </div>
  );
}

export function SiteFrame({locale, children}: {locale: Locale; children: ReactNode}) {
  const t = useTranslations();
  const [pinned, setPinned] = useState(false);
  const [open, setOpen] = useState(false);
  const sentinel = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const target = sentinel.current;
    if (!target || !('IntersectionObserver' in window)) return;
    let fixed = false;
    const observer = new IntersectionObserver(([entry]) => {
      const {bottom, height} = entry.boundingClientRect;
      const next = bottom <= (fixed ? height - 1 : 0);
      if (next === fixed) return;
      fixed = next;
      setPinned(fixed);
      setOpen(false);
    }, {threshold: [0, 1]});
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <SmoothPage>
        <header className="site-header" id="top" inert={pinned || undefined}>
          <div className="utility-bar">
            <div className="shell utility-bar__inner">
              <span className="utility-address">{t('common.address')}</span>
              <div className="utility-links">
                <a href="tel:+998884239999">{t('common.phone')}</a>
                <a href="mailto:info@cargo-customs.com">{t('header.utilityEmail')}</a>
                <LanguageLinks locale={locale} />
              </div>
            </div>
          </div>
          <MainNavigation locale={locale} open={!pinned && open} setOpen={setOpen} />
          <span className="nav-threshold" ref={sentinel} aria-hidden="true" />
        </header>
        {children}
      </SmoothPage>
      <header className="site-header site-header--fixed" inert={!pinned} data-pinned={pinned || undefined}>
        <MainNavigation locale={locale} fixed open={pinned && open} setOpen={setOpen} />
      </header>
    </>
  );
}
