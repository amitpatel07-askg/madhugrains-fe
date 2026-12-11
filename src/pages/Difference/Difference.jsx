import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ChevronsDown, Wheat, Route, Disc3, Layers, MessageCircleQuestion, Tag, ArrowRight } from 'lucide-react';
import SEO from '../../components/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { SITE_URL, ORG_ID, breadcrumbSchema } from '../../seo/site';
import { whatsappLink } from '../../lib/api';
import WaIcon from '../Home/WaIcon';
import Journey from './Journey';
import { DIFFERENCE_PATH, DIFFERENCE_SEO, DIFFERENCE_TEXT } from './differenceText';
import '../SeoPages/seoPages.css';
import './Difference.css';

const CARD_ICONS = [Wheat, Route, Disc3, Layers, MessageCircleQuestion, Tag];
const AFTER_JOURNEY = 'df-why';

// Smooth-scroll to an element on this page (the fixed header is allowed for with scroll-margin-top in the CSS).
const scrollToId = (e, id) => {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// "Our Difference": how our chakki atta is made, from our field to the pack, told with a scroll animation.
const Difference = () => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const c = DIFFERENCE_TEXT[lang];
  const url = `${SITE_URL}${DIFFERENCE_PATH}`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: DIFFERENCE_SEO.title,
      description: DIFFERENCE_SEO.description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': ORG_ID },
      publisher: { '@id': ORG_ID },
    },
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Our Difference', path: DIFFERENCE_PATH },
    ]),
  ];

  return (
    <div className="sp-page df-page" data-lang={lang}>
      <SEO title={DIFFERENCE_SEO.title} description={DIFFERENCE_SEO.description} path={DIFFERENCE_PATH} jsonLd={jsonLd} />

      <section className="sp-hero df-hero">
        <div className="container sp-narrow">
          <nav className="sp-crumbs" aria-label="Breadcrumb">
            <Link to="/">{c.home}</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{c.navLabel}</span>
          </nav>
          <p className="df-eyebrow">{c.eyebrow}</p>
          <h1 className="sp-h1">{c.h1}</h1>
          <p className="sp-lead">{c.lead}</p>
          <a className="df-cue" href="#journey" onClick={(e) => scrollToId(e, 'journey')}>
            <ChevronsDown size={22} aria-hidden="true" />
            <span className="sr-only">{c.scrollHint}</span>
          </a>
        </div>
      </section>

      <Journey lang={lang} text={c} afterId={AFTER_JOURNEY} />

      <section className="sp-section df-why" id={AFTER_JOURNEY} tabIndex={-1} aria-labelledby="df-why-title">
        <div className="container">
          <header className="df-head">
            <h2 id="df-why-title">{c.cardsTitle}</h2>
            <p>{c.cardsSub}</p>
          </header>
          <ul className="df-cards">
            {c.cards.map((card, i) => {
              const Icon = CARD_ICONS[i];
              return (
                <li key={card.t} className="df-card">
                  <span className="df-card-icon"><Icon size={24} aria-hidden="true" /></span>
                  <h3>{card.t}</h3>
                  <p>{card.d}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="df-cta-section" aria-labelledby="df-cta-title">
        <div className="container">
          <div className="df-cta">
            <h2 id="df-cta-title">{c.ctaTitle}</h2>
            <p>{c.ctaText}</p>
            <div className="sp-actions sp-actions--center">
              <Link className="btn btn-primary" to="/chakki-atta">
                {c.ctaProduct} <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a className="btn df-btn-wa" href={whatsappLink(c.waText)} target="_blank" rel="noopener noreferrer">
                <WaIcon size={18} /> {c.ctaWa}
              </a>
              <Link className="btn btn-outline" to="/products">{c.ctaAll}</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Difference;
