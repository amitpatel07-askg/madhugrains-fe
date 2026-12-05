import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, ChevronRight, MessageCircle, Phone, ShoppingBag, Package } from 'lucide-react';
import SEO from '../../components/SEO';
import OrderModal from '../../components/OrderModal';
import { useLanguage } from '../../context/LanguageContext';
import { PRODUCT_PAGES, productBySlug } from '../../seo/productPages';
import { UI } from '../../seo/pagesText';
import { BUSINESS, ORG_ID, SITE_URL, breadcrumbSchema, faqSchema, fullImage } from '../../seo/site';
import { whatsappLink } from '../../lib/api';
import NotFound from './NotFound';
import { articlesForProduct } from '../../blog/posts';
import './seoPages.css';

// One page per product at the top level (/chakki-atta, /long-grain-rice, ...), so each can be found on its own in search.
const ProductDetail = () => {
  const { slug } = useParams();
  const { language } = useLanguage();
  const [orderOpen, setOrderOpen] = useState(false);
  const p = productBySlug(slug);
  if (!p) return <NotFound />;

  const lang = language === 'hi' ? 'hi' : 'en';
  const c = p[lang];
  const ui = UI[lang];
  const path = `/${p.slug}`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      '@id': `${SITE_URL}${path}#product`,
      name: `${p.en.name} – Madhu Grains`,
      alternateName: p.hi.name,
      description: p.en.description,
      image: fullImage(p.image),
      url: `${SITE_URL}${path}`,
      category: 'Food, Beverages & Tobacco > Food Items > Cooking & Baking Ingredients',
      brand: { '@type': 'Brand', name: BUSINESS.name },
      manufacturer: { '@id': ORG_ID },
      countryOfOrigin: 'IN',
      size: p.packs.join(', '),
    },
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Products', path: '/products' },
      { name: p.en.name, path },
    ]),
    faqSchema(p.en.faqs),
  ];

  return (
    <div className="sp-page">
      <SEO title={p.en.title} description={p.en.description} path={path} image={p.image} imageAlt={p.en.name} type="product" jsonLd={jsonLd} />

      <section className="sp-hero">
        <div className="container sp-hero-grid">
          <div>
            <nav className="sp-crumbs" aria-label="Breadcrumb">
              <Link to="/">{ui.home}</Link>
              <ChevronRight size={14} aria-hidden="true" />
              <Link to="/products">{ui.products}</Link>
              <ChevronRight size={14} aria-hidden="true" />
              <span aria-current="page">{c.name}</span>
            </nav>
            <h1 className="sp-h1">{c.name}</h1>
            <p className="sp-also">{c.also}</p>
            {c.intro.map((t, i) => (
              <p key={i} className="sp-lead">{t}</p>
            ))}

            <div className="sp-packs" aria-label={ui.packs}>
              <span className="sp-packs-label"><Package size={16} aria-hidden="true" /> {ui.packs}</span>
              {p.packs.map((k) => (
                <span key={k} className="sp-pack">{k.replace(' Pack', '').replace(' Bulk', ' bulk')}</span>
              ))}
            </div>

            <div className="sp-actions">
              <button type="button" className="btn btn-primary" onClick={() => setOrderOpen(true)}>
                <ShoppingBag size={18} /> {ui.orderNow}
              </button>
              <a className="btn btn-outline" href={whatsappLink(ui.waOrder(c.name))} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={18} /> {ui.whatsapp}
              </a>
              <Link className="sp-textlink" to="/wholesale">
                {ui.bulk} <ArrowRight size={16} />
              </Link>
            </div>
          </div>
          <figure className="sp-figure">
            <img src={p.image} alt={`${p.en.name} by Madhu Grains`} width="720" height="560" />
            <figcaption>{ui.from}</figcaption>
          </figure>
        </div>
      </section>

      <section className="sp-section">
        <div className="container sp-two">
          <div className="sp-card">
            <h2>{c.usesTitle}</h2>
            <ul className="sp-list">
              {c.uses.map((u) => <li key={u}>{u}</li>)}
            </ul>
          </div>
          <div className="sp-card">
            <h2>{c.stepsTitle}</h2>
            <ol className="sp-steps">
              {c.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
        </div>
      </section>

      <section className="sp-section sp-section--tint">
        <div className="container sp-narrow">
          <h2>{ui.storageTitle}</h2>
          <p>{c.storage}</p>
          <h2>{ui.faqTitle}</h2>
          <div className="sp-faq">
            {c.faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <p className="sp-contact">
            <a href={`tel:${BUSINESS.phone.replace(/-/g, '')}`}><Phone size={16} /> {ui.call} {BUSINESS.phoneDisplay}</a>
          </p>
        </div>
      </section>

      {articlesForProduct(p.slug, lang).length > 0 && (
        <section className="sp-section">
          <div className="container sp-narrow">
            <h2>{lang === 'hi' ? 'काम की बातें' : 'Helpful reads'}</h2>
            <ul className="sp-reads">
              {articlesForProduct(p.slug, lang).map((a) => (
                <li key={a.path}>
                  <Link to={a.path}>{a.data.title}</Link>
                  <span>{a.data.excerpt}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="sp-section">
        <div className="container">
          <h2 className="sp-center">{ui.otherProducts}</h2>
          <div className="sp-others">
            {PRODUCT_PAGES.filter((o) => o.slug !== p.slug).map((o) => (
              <Link key={o.slug} to={`/${o.slug}`} className="sp-other">
                <img src={o.image} alt="" width="160" height="120" loading="lazy" />
                <span>{o[lang].name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {orderOpen && (
        <OrderModal
          isOpen
          onClose={() => setOrderOpen(false)}
          product={{ id: p.id, name: c.name, packaging: p.packs, color: p.color, icon: <ShoppingBag size={40} /> }}
        />
      )}
    </div>
  );
};

export default ProductDetail;
