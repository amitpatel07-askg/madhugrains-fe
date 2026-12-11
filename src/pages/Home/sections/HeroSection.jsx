import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowDown, MapPin, Wheat, Sprout, Package, Store, MessageCircle } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { whatsappLink } from '../../../lib/api';
import WaIcon from '../WaIcon';
import heroImg from '../img/hero-grains.webp';
import attaImg from '../img/atta.webp';
import './HeroSection.css';

const HeroSection = () => {
  const { t, language } = useLanguage();

  const goToQuote = (e) => {
    const el = document.getElementById('quote');
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // What a visitor most needs to know at a glance (only plain facts, no claims).
  const hi = language === 'hi';
  const facts = [
    { icon: Wheat, label: hi ? 'पत्थर की चक्की का आटा' : 'Stone chakki atta' },
    { icon: Package, label: hi ? '500 ग्राम से 25 किलो तक के पैक' : 'Packs from 500 g to 25 kg' },
    { icon: Store, label: hi ? 'घर के लिए और थोक में' : 'For homes and wholesale' },
    { icon: MessageCircle, label: hi ? 'WhatsApp या कॉल पर ऑर्डर' : 'Order on WhatsApp or call' },
  ];

  return (
    <section className="hm-hero">
      <div className="hm-hero-bg" aria-hidden="true" />

      <div className="container hm-hero-grid">
        <div className="hm-hero-copy">
          <span className="hm-hero-chip">
            <MapPin size={15} />
            {t('home.heroOrigin')}
          </span>

          <h1 className="hm-hero-title">
            {t('hero.title1')} <span className="hm-hero-hl">{t('hero.titleHighlight')}</span>{' '}
            {t('hero.title2')}
          </h1>

          <p className="hm-hero-sub">{t('hero.subtitle')}</p>

          <div className="hm-hero-ctas">
            <Link to="/products" className="btn btn-primary btn-lg">
              {t('hero.exploreProducts')}
              <ArrowRight size={20} />
            </Link>
            <a
              href={whatsappLink(t('home.waOrderText'))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-lg hm-btn-wa"
            >
              <WaIcon size={20} />
              {t('home.heroWhatsapp')}
            </a>
          </div>

          <a href="#quote" className="hm-hero-quote" onClick={goToQuote}>
            {t('home.heroQuote')}
            <ArrowDown size={16} />
          </a>

          <ul className="hm-hero-facts">
            {facts.map(({ icon: Icon, label }) => (
              <li key={label}>
                <span className="hm-hero-fact-icon"><Icon size={18} /></span>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="hm-hero-visual">
          <div className="hm-hero-arch-outline" aria-hidden="true" />
          <div className="hm-hero-arch">
            <img
              src={heroImg}
              alt="Wheat, rice, atta and chana dal from Madhu Grains"
              width="960"
              height="960"
              fetchpriority="high"
            />
          </div>

          <div className="hm-hero-thumb">
            <img src={attaImg} alt="Madhu Grains chakki atta with rotis" width="720" height="562" loading="lazy" />
          </div>

          <div className="hm-hero-float hm-hero-float--a">
            <span className="hm-hero-float-icon"><Wheat size={22} /></span>
            <span>
              <strong>{t('hero.floatingSharbati')}</strong>
              <small>{t('hero.floatingStoneGround')}</small>
            </span>
          </div>

          <div className="hm-hero-float hm-hero-float--b">
            <span className="hm-hero-float-icon hm-hero-float-icon--green"><Sprout size={22} /></span>
            <span>
              <strong>{t('home.floatOriginTitle')}</strong>
              <small>{t('home.floatOriginDesc')}</small>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
