import React from 'react';
import { Tractor, Sparkles, ShieldCheck, Award, Heart, Leaf } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import './WhyChooseUs.css';

const WhyChooseUs = () => {
  const { t } = useLanguage();

  const icons = [Tractor, Sparkles, ShieldCheck, Award, Heart, Leaf];
  const reasons = icons.map((Icon, i) => ({
    icon: <Icon size={22} />,
    title: t(`whyChooseUs.reason${i + 1}Title`),
    description: t(`whyChooseUs.reason${i + 1}Desc`),
  }));

  // Only facts the site can stand behind: no customer counts, cities, ratings,
  // percentages or "free-from" claims.
  const stats = [
    { value: '1', label: t('whyChooseUs.statFarm') },
    { value: '1–25 kg', label: t('whyChooseUs.statPacks') },
    { value: '5', label: t('home.statProducts') },
    { value: t('home.statChakkiValue'), label: t('home.statChakki') },
  ];

  return (
    <section className="hm-section hm-why hm-on-dark">
      <div className="hm-why-pattern" aria-hidden="true" />
      <div className="container hm-why-grid">
        <div className="hm-why-intro reveal">
          <header className="hm-head hm-head--left">
            <span className="hm-eyebrow">{t('whyChooseUs.sectionSubtitle')}</span>
            <h2 className="hm-title">{t('whyChooseUs.sectionTitle')}</h2>
            <p className="hm-lead">{t('whyChooseUs.sectionDescription')}</p>
          </header>

          <dl className="hm-why-stats">
            {stats.map((s) => (
              <div key={s.label} className="hm-why-stat">
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <ul className="hm-why-cards reveal" style={{ '--d': '0.1s' }}>
          {reasons.map((r) => (
            <li key={r.title} className="hm-why-card">
              <span className="hm-why-icon">{r.icon}</span>
              <h3>{r.title}</h3>
              <p>{r.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default WhyChooseUs;
