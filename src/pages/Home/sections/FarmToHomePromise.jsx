import React from 'react';
import { Tractor, Factory, Truck, Home, CheckCircle } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import './FarmToHomePromise.css';

const FarmToHomePromise = () => {
  const { t } = useLanguage();

  const steps = [
    {
      icon: <Tractor size={32} />,
      title: t('farmToHome.step1Title'),
      description: t('farmToHome.step1Desc'),
    },
    {
      icon: <Factory size={32} />,
      title: t('farmToHome.step2Title'),
      description: t('farmToHome.step2Desc'),
    },
    {
      icon: <Truck size={32} />,
      title: t('farmToHome.step3Title'),
      description: t('farmToHome.step3Desc'),
    },
    {
      icon: <Home size={32} />,
      title: t('farmToHome.step4Title'),
      description: t('farmToHome.step4Desc'),
    },
  ];

  const promises = [
    t('farmToHome.promise1'),
    t('farmToHome.promise2'),
    t('farmToHome.promise3'),
    t('farmToHome.promise4'),
    t('farmToHome.promise5'),
    t('farmToHome.promise6'),
  ];

  return (
    <section className="farm-to-home section bg-cream">
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <span className="section-subtitle">{t('farmToHome.sectionSubtitle')}</span>
          <h2 className="section-title">{t('farmToHome.sectionTitle')}</h2>
          <p className="section-description">
            {t('farmToHome.sectionDescription')}
          </p>
        </div>

        {/* Process Steps */}
        <div className="process-steps">
          {steps.map((step, index) => (
            <div key={index} className="process-step">
              <div className="step-icon-wrapper">
                <div className="step-icon">{step.icon}</div>
                <span className="step-number">{index + 1}</span>
              </div>
              {index < steps.length - 1 && <div className="step-connector"></div>}
              <h3 className="step-title">{step.title}</h3>
              <p className="step-description">{step.description}</p>
            </div>
          ))}
        </div>

        {/* Promises Grid */}
        <div className="promises-section">
          <h3 className="promises-title">{t('farmToHome.promisesTitle')}</h3>
          <div className="promises-grid">
            {promises.map((promise, index) => (
              <div key={index} className="promise-item">
                <CheckCircle size={20} className="promise-icon" />
                <span>{promise}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FarmToHomePromise;
