import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Users } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import farmImg from '../img/about-farm.webp';
import familyImg from '../img/about-story.webp';
import './AboutPreview.css';

const AboutPreview = () => {
  const { t } = useLanguage();

  return (
    <section className="hm-section hm-about">
      <div className="container hm-about-grid">
        <div className="hm-about-visual reveal">
          <div className="hm-about-main">
            <img src={farmImg} alt="Hands holding wheat in the Madhu Grains family field" loading="lazy" width="900" height="900" />
          </div>
          <div className="hm-about-inset">
            <img src={familyImg} alt="The Madhu Grains farming family" loading="lazy" width="720" height="731" />
          </div>
          <div className="hm-about-badge">
            <span>{t('aboutPreview.since')}</span>
            <strong>2026</strong>
          </div>
        </div>

        <div className="hm-about-copy reveal" style={{ '--d': '0.1s' }}>
          <header className="hm-head hm-head--left">
            <span className="hm-eyebrow">{t('aboutPreview.sectionSubtitle')}</span>
            <h2 className="hm-title">
              {t('aboutPreview.sectionTitle1')} <em className="hm-about-gold">{t('aboutPreview.sectionTitle2')}</em>
            </h2>
          </header>

          <p className="hm-about-text">{t('aboutPreview.description1')}</p>
          <p className="hm-about-text">{t('aboutPreview.description2')}</p>

          <ul className="hm-about-values">
            <li>
              <span className="hm-about-icon"><Heart size={20} /></span>
              <span>
                <strong>{t('aboutPreview.familyValuesTitle')}</strong>
                <small>{t('aboutPreview.familyValuesDesc')}</small>
              </span>
            </li>
            <li>
              <span className="hm-about-icon"><Users size={20} /></span>
              <span>
                <strong>{t('aboutPreview.communityFirstTitle')}</strong>
                <small>{t('aboutPreview.communityFirstDesc')}</small>
              </span>
            </li>
          </ul>

          <Link to="/about" className="btn btn-primary hm-pill">
            {t('aboutPreview.learnOurStory')}
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default AboutPreview;
