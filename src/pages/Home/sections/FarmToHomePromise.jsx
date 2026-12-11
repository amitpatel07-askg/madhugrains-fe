import React from 'react';
import { Link } from 'react-router-dom';
import { Tractor, Factory, ShieldCheck, Home, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { DIFFERENCE_PATH, DIFFERENCE_TEXT } from '../../Difference/differenceText';
import './FarmToHomePromise.css';

const FarmToHomePromise = () => {
  const { t, language } = useLanguage();

  const steps = [
    { icon: <Tractor size={26} />, title: t('farmToHome.step1Title'), description: t('farmToHome.step1Desc') },
    { icon: <Factory size={26} />, title: t('farmToHome.step2Title'), description: t('farmToHome.step2Desc') },
    { icon: <ShieldCheck size={26} />, title: t('farmToHome.step3Title'), description: t('farmToHome.step3Desc') },
    { icon: <Home size={26} />, title: t('farmToHome.step4Title'), description: t('farmToHome.step4Desc') },
  ];

  return (
    <section className="hm-section hm-journey">
      <div className="container">
        <header className="hm-head reveal">
          <span className="hm-eyebrow">{t('farmToHome.sectionSubtitle')}</span>
          <h2 className="hm-title">{t('farmToHome.sectionTitle')}</h2>
          <p className="hm-lead">{t('farmToHome.sectionDescription')}</p>
        </header>

        <ol className="hm-steps reveal">
          {steps.map((step, i) => (
            <li key={step.title} className="hm-step">
              <div className="hm-step-marker">
                <span className="hm-step-icon">{step.icon}</span>
                <span className="hm-step-num">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <div className="hm-step-text">
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="hm-center">
          <Link to={DIFFERENCE_PATH} className="hm-link">
            {DIFFERENCE_TEXT[language === 'hi' ? 'hi' : 'en'].homeLink} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FarmToHomePromise;
