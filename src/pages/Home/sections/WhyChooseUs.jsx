import React from 'react';
import {
  Tractor,
  Sparkles,
  ShieldCheck,
  Award,
  Heart,
  Leaf,
} from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import './WhyChooseUs.css';

const WhyChooseUs = () => {
  const { t } = useLanguage();

  const reasons = [
    {
      icon: <Tractor size={32} />,
      title: t('whyChooseUs.reason1Title'),
      description: t('whyChooseUs.reason1Desc'),
    },
    {
      icon: <Sparkles size={32} />,
      title: t('whyChooseUs.reason2Title'),
      description: t('whyChooseUs.reason2Desc'),
    },
    {
      icon: <ShieldCheck size={32} />,
      title: t('whyChooseUs.reason3Title'),
      description: t('whyChooseUs.reason3Desc'),
    },
    {
      icon: <Award size={32} />,
      title: t('whyChooseUs.reason4Title'),
      description: t('whyChooseUs.reason4Desc'),
    },
    {
      icon: <Heart size={32} />,
      title: t('whyChooseUs.reason5Title'),
      description: t('whyChooseUs.reason5Desc'),
    },
    {
      icon: <Leaf size={32} />,
      title: t('whyChooseUs.reason6Title'),
      description: t('whyChooseUs.reason6Desc'),
    },
  ];

  return (
    <section className="why-choose-us section bg-green">
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <span className="section-subtitle" style={{ color: 'var(--color-golden-wheat)' }}>
            {t('whyChooseUs.sectionSubtitle')}
          </span>
          <h2 className="section-title section-title-light">
            {t('whyChooseUs.sectionTitle')}
          </h2>
          <p className="section-description section-description-light">
            {t('whyChooseUs.sectionDescription')}
          </p>
        </div>

        {/* Reasons Grid */}
        <div className="reasons-grid">
          {reasons.map((reason, index) => (
            <div key={index} className="reason-card">
              <div className="reason-icon">{reason.icon}</div>
              <h3 className="reason-title">{reason.title}</h3>
              <p className="reason-description">{reason.description}</p>
            </div>
          ))}
        </div>

        {/* Stats */}
        <div className="why-stats">
          <div className="why-stat">
            <span className="why-stat-number">100%</span>
            <span className="why-stat-label">{t('whyChooseUs.statFarmFresh')}</span>
          </div>
          <div className="why-stat">
            <span className="why-stat-number">0%</span>
            <span className="why-stat-label">{t('whyChooseUs.statChemicals')}</span>
          </div>
          <div className="why-stat">
            <span className="why-stat-number">5+</span>
            <span className="why-stat-label">{t('whyChooseUs.statCities')}</span>
          </div>
          <div className="why-stat">
            <span className="why-stat-number">1000+</span>
            <span className="why-stat-label">{t('whyChooseUs.statCustomers')}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;
