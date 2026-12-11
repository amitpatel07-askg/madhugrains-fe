import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MessageCircle, Phone, Store, UtensilsCrossed, School, Truck } from 'lucide-react';
import SEO from '../../components/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { PRODUCT_PAGES } from '../../seo/productPages';
import { UI, WHOLESALE } from '../../seo/pagesText';
import { BUSINESS, SITE_URL, ORG_ID, breadcrumbSchema, localBusinessSchema } from '../../seo/site';
import { whatsappLink } from '../../lib/api';
import './seoPages.css';

const ICONS = [Store, UtensilsCrossed, School, Truck];

// "Wholesale / bulk": the page for shops, hotels, mess and distributors searching for a supplier.
const Wholesale = () => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const c = WHOLESALE[lang];
  const ui = UI[lang];

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'Wholesale supply of chakki atta, rice, chana dal, besan and daliya',
      serviceType: 'Wholesale food grain supply',
      provider: { '@id': ORG_ID },
      areaServed: { '@type': 'State', name: 'Madhya Pradesh' },
      audience: { '@type': 'BusinessAudience', name: 'Kirana shops, hotels, dhabas, caterers, hostels, mess and distributors' },
      url: `${SITE_URL}${WHOLESALE.path}`,
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Bulk grains',
        itemListElement: PRODUCT_PAGES.map((p) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Product', name: p.en.name, url: `${SITE_URL}/${p.slug}` },
        })),
      },
    },
    localBusinessSchema(),
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Wholesale', path: WHOLESALE.path },
    ]),
  ];

  return (
    <div className="sp-page">
      <SEO title={WHOLESALE.title} description={WHOLESALE.description} path={WHOLESALE.path} jsonLd={jsonLd} />

      <section className="sp-hero sp-hero--plain">
        <div className="container sp-narrow">
          <nav className="sp-crumbs" aria-label="Breadcrumb">
            <Link to="/">{ui.home}</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{c.eyebrow}</span>
          </nav>
          <h1 className="sp-h1">{c.h1}</h1>
          <p className="sp-lead">{c.lead}</p>
          <div className="sp-actions">
            <a className="btn btn-primary" href={whatsappLink(c.waText)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} /> {c.ctaTitle}
            </a>
            <a className="btn btn-outline" href={`tel:${BUSINESS.phone.replace(/-/g, '')}`}>
              <Phone size={18} /> {BUSINESS.phoneDisplay}
            </a>
          </div>
        </div>
      </section>

      <section className="sp-section">
        <div className="container">
          <h2 className="sp-center">{c.whoTitle}</h2>
          <div className="sp-grid4">
            {c.who.map((w, i) => {
              const Icon = ICONS[i];
              return (
                <div key={w.t} className="sp-card">
                  <Icon size={28} className="sp-icon" aria-hidden="true" />
                  <h3>{w.t}</h3>
                  <p>{w.d}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="sp-section sp-section--tint">
        <div className="container">
          <h2 className="sp-center">{c.productsTitle}</h2>
          <div className="sp-others">
            {PRODUCT_PAGES.map((p) => (
              <Link key={p.slug} to={`/${p.slug}`} className="sp-other">
                <img src={p.thumb || p.image} alt="" width="160" height="120" loading="lazy" />
                <span>{p[lang].name}</span>
                <small>{p.packs.join(' · ').replace(/ Pack/g, '').replace(' Bulk', ' bulk')}</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="sp-section">
        <div className="container sp-two">
          <div className="sp-card">
            <h2>{c.howTitle}</h2>
            <ol className="sp-steps">
              {c.how.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div className="sp-card">
            <h2>{c.whyTitle}</h2>
            <ul className="sp-list">
              {c.why.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Wholesale;
