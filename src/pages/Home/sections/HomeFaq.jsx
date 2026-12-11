import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Phone } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { FAQ } from '../../../seo/pagesText';
import { whatsappLink } from '../../../lib/api';
import WaIcon from '../WaIcon';
import './HomeFaq.css';

// The most-asked questions from the FAQ page (same wording, so the answers stay checked in one place).
// No FAQPage schema here: the /faq page already publishes it.
const PICK = [1, 2, 3, 4, 5]; // order, packs, wholesale, delivery, organic

const TEXT = {
  en: {
    eyebrow: 'Questions',
    title: 'Before you order',
    lead: 'Short answers to what people ask us most.',
    all: 'See all questions',
    askTitle: 'Still have a question?',
    askText: 'Ask the family directly on WhatsApp or by phone.',
    wa: 'Ask on WhatsApp',
    waText: 'Hello Madhu Grains, I have a question: ',
    call: 'Call us',
  },
  hi: {
    eyebrow: 'सवाल',
    title: 'ऑर्डर से पहले',
    lead: 'लोग हमसे जो सबसे ज़्यादा पूछते हैं, उनके छोटे जवाब।',
    all: 'सभी सवाल देखें',
    askTitle: 'कोई और सवाल?',
    askText: 'WhatsApp या फ़ोन पर सीधे परिवार से पूछिए।',
    wa: 'WhatsApp पर पूछें',
    waText: 'नमस्ते मधु ग्रेन्स, मेरा सवाल है: ',
    call: 'कॉल करें',
  },
};

const HomeFaq = () => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const t = TEXT[lang];
  const items = PICK.map((i) => FAQ[lang].items[i]).filter(Boolean);

  return (
    <section className="hm-section hm-faq" aria-labelledby="hm-faq-title">
      <div className="container hm-faq-grid">
        <div className="hm-faq-side reveal">
          <header className="hm-head hm-head--left">
            <span className="hm-eyebrow">{t.eyebrow}</span>
            <h2 id="hm-faq-title" className="hm-title">{t.title}</h2>
            <p className="hm-lead">{t.lead}</p>
          </header>
          <div className="hm-faq-ask">
            <h3>{t.askTitle}</h3>
            <p>{t.askText}</p>
            <div className="hm-faq-ask-btns">
              <a href={whatsappLink(t.waText)} target="_blank" rel="noopener noreferrer" className="btn hm-btn-wa">
                <WaIcon size={18} /> {t.wa}
              </a>
              <a href="tel:+917489254540" className="btn btn-outline">
                <Phone size={16} /> {t.call}
              </a>
            </div>
          </div>
        </div>

        <div className="hm-faq-list reveal" style={{ '--d': '0.08s' }}>
          {items.map((f, i) => (
            <details key={f.q} className="hm-faq-item" open={i === 0}>
              <summary>
                <span>{f.q}</span>
                <ChevronDown size={20} aria-hidden="true" />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
          <Link to="/faq" className="hm-link hm-faq-all">
            {t.all} <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HomeFaq;
