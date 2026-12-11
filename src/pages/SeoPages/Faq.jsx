import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MessageCircle, Phone } from 'lucide-react';
import SEO from '../../components/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { FAQ, UI } from '../../seo/pagesText';
import { BUSINESS, breadcrumbSchema, faqSchema } from '../../seo/site';
import { whatsappLink } from '../../lib/api';
import './seoPages.css';

const Faq = () => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const c = FAQ[lang];
  const ui = UI[lang];

  return (
    <div className="sp-page">
      <SEO
        title={FAQ.title}
        description={FAQ.description}
        path={FAQ.path}
        jsonLd={[faqSchema(FAQ.en.items), breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'FAQ', path: FAQ.path }])]}
      />
      <section className="sp-hero sp-hero--plain">
        <div className="container sp-narrow">
          <nav className="sp-crumbs" aria-label="Breadcrumb">
            <Link to="/">{ui.home}</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">FAQ</span>
          </nav>
          <h1 className="sp-h1">{c.h1}</h1>
          <p className="sp-lead">{c.lead}</p>
        </div>
      </section>
      <section className="sp-section">
        <div className="container sp-narrow">
          <div className="sp-faq">
            {c.items.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <div className="sp-actions">
            <a className="btn btn-primary" href={whatsappLink(lang === 'hi' ? 'नमस्ते मधु ग्रेन्स, मेरा एक सवाल है: ' : 'Hello Madhu Grains, I have a question: ')} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} /> WhatsApp
            </a>
            <a className="btn btn-outline" href={`tel:${BUSINESS.phone.replace(/-/g, '')}`}>
              <Phone size={18} /> {BUSINESS.phoneDisplay}
            </a>
            <Link className="sp-textlink" to="/wholesale">{ui.bulk}</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Faq;
