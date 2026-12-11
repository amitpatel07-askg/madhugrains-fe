import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../../components/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { NOT_FOUND } from '../../seo/pagesText';
import { PRODUCT_PAGES } from '../../seo/productPages';
import './seoPages.css';

const NotFound = () => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const c = NOT_FOUND[lang];
  return (
    <div className="sp-page">
      <SEO title="Page not found | Madhu Grains" description="This page does not exist on madhugrains.com." noindex />
      <section className="sp-hero sp-hero--plain">
        <div className="container sp-narrow">
          <h1 className="sp-h1">{c.h1}</h1>
          <p className="sp-lead">{c.p}</p>
          <ul className="sp-list sp-list--links">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/products">Products</Link></li>
            {PRODUCT_PAGES.map((p) => (
              <li key={p.slug}><Link to={`/${p.slug}`}>{p[lang].name}</Link></li>
            ))}
            <li><Link to="/wholesale">Wholesale</Link></li>
            <li><Link to="/contact">Contact</Link></li>
          </ul>
        </div>
      </section>
    </div>
  );
};

export default NotFound;
