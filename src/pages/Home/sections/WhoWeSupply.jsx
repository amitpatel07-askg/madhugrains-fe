import React from 'react';
import { Link } from 'react-router-dom';
import { House, Store, UtensilsCrossed, School, Truck, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { WHOLESALE } from '../../../seo/pagesText';
import { whatsappLink } from '../../../lib/api';
import WaIcon from '../WaIcon';
import './WhoWeSupply.css';

// Homes plus the four wholesale buyer groups (texts shared with the /wholesale page).
const HOMES = {
  en: { t: 'Homes & families', d: 'Chakki atta and rice in 1, 5 and 10 kg packs, and chana dal, besan and daliya from 500 g, for the family kitchen.', tag: '500 g – 10 kg packs' },
  hi: { t: 'घर और परिवार', d: 'घर की रसोई के लिए चक्की आटा और चावल 1, 5 और 10 किलो के पैक में, और चना दाल, बेसन, दलिया 500 ग्राम से।', tag: '500 ग्राम – 10 किलो के पैक' },
};

const TEXT = {
  en: {
    eyebrow: 'Who we supply',
    title: 'For your home, your shop and your kitchen',
    lead: 'One farm family for atta, rice, chana dal, besan and daliya, whether you need a 1 kg pack or 25 kg bags every month.',
    bulkTag: '25 kg bags · monthly supply',
    homeCta: 'See products',
    bulkCta: 'Wholesale details',
    wa: 'Get a wholesale rate on WhatsApp',
  },
  hi: {
    eyebrow: 'हम किसे सप्लाई करते हैं',
    title: 'आपके घर, दुकान और रसोई के लिए',
    lead: 'आटा, चावल, चना दाल, बेसन और दलिया, सब एक किसान परिवार से। चाहे 1 किलो का पैक चाहिए या हर महीने 25 किलो की बोरियां।',
    bulkTag: '25 किलो की बोरी · हर महीने सप्लाई',
    homeCta: 'उत्पाद देखें',
    bulkCta: 'थोक की जानकारी',
    wa: 'WhatsApp पर थोक रेट पूछें',
  },
};

const ICONS = [Store, UtensilsCrossed, School, Truck];

const WhoWeSupply = () => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const t = TEXT[lang];
  const w = WHOLESALE[lang];

  return (
    <section className="hm-section hm-who hm-on-dark" aria-labelledby="hm-who-title">
      <div className="hm-who-pattern" aria-hidden="true" />
      <div className="container">
        <header className="hm-head reveal">
          <span className="hm-eyebrow">{t.eyebrow}</span>
          <h2 id="hm-who-title" className="hm-title">{t.title}</h2>
          <p className="hm-lead">{t.lead}</p>
        </header>

        <ul className="hm-who-grid">
          <li className="hm-who-card hm-who-card--home reveal">
            <span className="hm-who-icon"><House size={24} /></span>
            <h3>{HOMES[lang].t}</h3>
            <p>{HOMES[lang].d}</p>
            <span className="hm-who-tag">{HOMES[lang].tag}</span>
            <Link to="/products" className="hm-who-link">{t.homeCta} <ArrowRight size={16} /></Link>
          </li>
          {w.who.map((item, i) => {
            const Icon = ICONS[i];
            return (
              <li key={item.t} className="hm-who-card reveal" style={{ '--d': `${0.06 * (i + 1)}s` }}>
                <span className="hm-who-icon"><Icon size={24} /></span>
                <h3>{item.t}</h3>
                <p>{item.d}</p>
                <span className="hm-who-tag">{t.bulkTag}</span>
              </li>
            );
          })}
        </ul>

        <div className="hm-who-cta reveal">
          <a href={whatsappLink(w.waText)} target="_blank" rel="noopener noreferrer" className="btn btn-lg hm-btn-wa">
            <WaIcon size={20} /> {t.wa}
          </a>
          <Link to="/wholesale" className="btn btn-lg hm-who-outline">
            {t.bulkCta} <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default WhoWeSupply;
