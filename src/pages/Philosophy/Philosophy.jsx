import React from 'react';
import SEO from '../../components/SEO';
import { breadcrumbSchema } from '../../seo/site';
import { Link } from 'react-router-dom';
import {
  Wheat,
  Tractor,
  Factory,
  Users,
  Heart,
  Leaf,
  Shield,
  ArrowRight,
  CheckCircle,
  Sprout,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './Philosophy.css';

const Philosophy = () => {
  const { t } = useLanguage();

  const principles = [
    {
      icon: <Tractor size={32} />,
      title: t('philosophyPage.principle1Title'),
      description: t('philosophyPage.principle1Desc'),
    },
    {
      icon: <Users size={32} />,
      title: t('philosophyPage.principle2Title'),
      description: t('philosophyPage.principle2Desc'),
    },
    {
      icon: <Heart size={32} />,
      title: t('philosophyPage.principle3Title'),
      description: t('philosophyPage.principle3Desc'),
    },
    {
      icon: <Factory size={32} />,
      title: t('philosophyPage.principle4Title'),
      description: t('philosophyPage.principle4Desc'),
    },
    {
      icon: <Shield size={32} />,
      title: t('philosophyPage.principle5Title'),
      description: t('philosophyPage.principle5Desc'),
    },
    {
      icon: <Leaf size={32} />,
      title: t('philosophyPage.principle6Title'),
      description: t('philosophyPage.principle6Desc'),
    },
  ];

  const commitments = [
    t('philosophyPage.commitment1'),
    t('philosophyPage.commitment2'),
    t('philosophyPage.commitment3'),
    t('philosophyPage.commitment4'),
    t('philosophyPage.commitment5'),
    t('philosophyPage.commitment6'),
  ];

  return (
    <>
      <SEO
        title="Our Way of Working – From Our Farm to Your Kitchen, No Middlemen | Madhu Grains"
        description="How Madhu Grains works: we grow wheat and rice on our family farm in Bainganiya, Narmadapuram, grind atta on a stone chakki, and sell directly to homes, shops and kitchens."
        path="/philosophy"
        jsonLd={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Our way of working', path: '/philosophy' }])}
      />

      <main className="philosophy-page">
        {/* Hero Section */}
        <section className="philosophy-hero">
          <div className="container">
            <div className="philosophy-hero-content">
              <span className="section-subtitle">{t('philosophyPage.heroSubtitle')}</span>
              <h1 className="philosophy-hero-title">
                {t('philosophyPage.heroTitle1')} <span className="text-golden">{t('philosophyPage.heroTitle2')}</span>
              </h1>
              <p className="philosophy-hero-description">
                {t('philosophyPage.heroDescription')}
              </p>
            </div>
          </div>
          <div className="philosophy-hero-pattern"></div>
        </section>

        {/* Main Philosophy Statement */}
        <section className="philosophy-statement section">
          <div className="container">
            <div className="statement-grid">
              <div className="statement-image">
                <div className="statement-image-wrapper">
                  <div className="statement-image-main">
                    <img
                      src="/images/philosophy-farm.webp"
                      alt="Madhu Grains farm philosophy"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="image-placeholder" style={{ display: 'none' }}>
                      <Sprout size={60} />
                      <span>{t('philosophyPage.fromFields')}</span>
                    </div>
                  </div>
                  <div className="statement-decoration"></div>
                </div>
              </div>

              <div className="statement-content">
                <h2>{t('philosophyPage.whyTitle')}</h2>
                <p className="statement-lead">
                  {t('philosophyPage.whyLead')}
                </p>
                <p>
                  {t('philosophyPage.whyP1')}
                </p>
                <p>
                  {t('philosophyPage.whyP2')}
                </p>
                <p>
                  <strong>
                    {t('philosophyPage.whyStrong')}
                  </strong>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Principles Grid */}
        <section className="philosophy-principles section bg-cream">
          <div className="container">
            <div className="section-header">
              <span className="section-subtitle">{t('philosophyPage.principlesSubtitle')}</span>
              <h2 className="section-title">{t('philosophyPage.principlesTitle')}</h2>
              <p className="section-description">
                {t('philosophyPage.principlesDescription')}
              </p>
            </div>

            <div className="principles-grid">
              {principles.map((principle, index) => (
                <div key={index} className="principle-card">
                  <div className="principle-icon">{principle.icon}</div>
                  <h3 className="principle-title">{principle.title}</h3>
                  <p className="principle-description">{principle.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Farm to Home Journey */}
        <section className="philosophy-journey section">
          <div className="container">
            <div className="section-header">
              <span className="section-subtitle">{t('philosophyPage.journeySubtitle')}</span>
              <h2 className="section-title">{t('philosophyPage.journeyTitle')}</h2>
            </div>

            <div className="journey-timeline">
              <div className="journey-step">
                <div className="journey-icon">
                  <Sprout size={28} />
                </div>
                <div className="journey-content">
                  <span className="journey-number">01</span>
                  <h3>{t('philosophyPage.step1Title')}</h3>
                  <p>
                    {t('philosophyPage.step1Desc')}
                  </p>
                </div>
              </div>

              <div className="journey-step">
                <div className="journey-icon">
                  <Tractor size={28} />
                </div>
                <div className="journey-content">
                  <span className="journey-number">02</span>
                  <h3>{t('philosophyPage.step2Title')}</h3>
                  <p>
                    {t('philosophyPage.step2Desc')}
                  </p>
                </div>
              </div>

              <div className="journey-step">
                <div className="journey-icon">
                  <Factory size={28} />
                </div>
                <div className="journey-content">
                  <span className="journey-number">03</span>
                  <h3>{t('philosophyPage.step3Title')}</h3>
                  <p>
                    {t('philosophyPage.step3Desc')}
                  </p>
                </div>
              </div>

              <div className="journey-step">
                <div className="journey-icon">
                  <Shield size={28} />
                </div>
                <div className="journey-content">
                  <span className="journey-number">04</span>
                  <h3>{t('philosophyPage.step4Title')}</h3>
                  <p>
                    {t('philosophyPage.step4Desc')}
                  </p>
                </div>
              </div>

              <div className="journey-step">
                <div className="journey-icon">
                  <Wheat size={28} />
                </div>
                <div className="journey-content">
                  <span className="journey-number">05</span>
                  <h3>{t('philosophyPage.step5Title')}</h3>
                  <p>
                    {t('philosophyPage.step5Desc')}
                  </p>
                </div>
              </div>

              <div className="journey-step">
                <div className="journey-icon">
                  <Heart size={28} />
                </div>
                <div className="journey-content">
                  <span className="journey-number">06</span>
                  <h3>{t('philosophyPage.step6Title')}</h3>
                  <p>
                    {t('philosophyPage.step6Desc')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Commitments Section */}
        <section className="philosophy-commitments section bg-green">
          <div className="container">
            <div className="commitments-content">
              <div className="commitments-text">
                <span className="section-subtitle" style={{ color: 'var(--color-golden-wheat)' }}>
                  {t('philosophyPage.commitmentSubtitle')}
                </span>
                <h2 className="section-title section-title-light">
                  {t('philosophyPage.commitmentTitle')}
                </h2>
                <p className="section-description section-description-light">
                  {t('philosophyPage.commitmentDescription')}
                </p>
              </div>

              <div className="commitments-list">
                {commitments.map((commitment, index) => (
                  <div key={index} className="commitment-item">
                    <CheckCircle size={24} />
                    <span>{commitment}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="philosophy-cta section">
          <div className="container">
            <div className="cta-content">
              <h2>{t('philosophyPage.ctaTitle')}</h2>
              <p>
                {t('philosophyPage.ctaDescription')}
              </p>
              <div className="cta-actions">
                <Link to="/products" className="btn btn-primary btn-lg">
                  {t('philosophyPage.exploreProducts')}
                  <ArrowRight size={20} />
                </Link>
                <Link to="/contact" className="btn btn-outline btn-lg">
                  {t('philosophyPage.getInTouch')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
};

export default Philosophy;
