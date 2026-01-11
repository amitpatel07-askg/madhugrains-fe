import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  Heart,
  Users,
  Leaf,
  Award,
  Target,
  Eye,
  Wheat,
  ArrowRight,
  CheckCircle,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './About.css';

const About = () => {
  const { t } = useLanguage();

  const values = [
    {
      icon: <Heart size={28} />,
      title: t('aboutPage.valuePurity'),
      description: t('aboutPage.valuePurityDesc'),
    },
    {
      icon: <Users size={28} />,
      title: t('aboutPage.valueTrust'),
      description: t('aboutPage.valueTrustDesc'),
    },
    {
      icon: <Leaf size={28} />,
      title: t('aboutPage.valueFreshness'),
      description: t('aboutPage.valueFreshnessDesc'),
    },
    {
      icon: <Award size={28} />,
      title: t('aboutPage.valueQuality'),
      description: t('aboutPage.valueQualityDesc'),
    },
  ];

  const milestones = [
    { year: '2026', event: 'Madhu Grains founded with a vision of farm-fresh quality' },
    { year: '2026', event: 'First processing unit established in Bainganiya' },
    { year: '2027', event: 'Expanded delivery across Madhya Pradesh' },
    { year: '2027', event: 'Launched wholesale distribution network' },
    { year: '2028', event: 'Reached 1000+ happy families milestone' },
    { year: '2028', event: 'Expanded product range with Gram Dal and Besan' },
  ];

  return (
    <>
      <Helmet>
        <title>About Madhu Grains | Premium Atta, Rice, Besan, Dal & Daliya Manufacturer</title>
        <meta
          name="description"
          content="Learn about Madhu Grains - leading manufacturer of premium Atta, Rice, Besan, Dal & Daliya. Family-owned business with traditional stone grinding, farm-fresh quality, and commitment to purity since generations."
        />
        <meta
          name="keywords"
          content="about madhu grains, grain manufacturer india, atta manufacturer, rice supplier, besan producer, dal supplier, daliya manufacturer, family grain business, traditional flour mill, stone ground flour"
        />
        <link rel="canonical" href="https://madhugrains.com/about" />

        {/* Open Graph */}
        <meta property="og:title" content="About Madhu Grains | Premium Grain Manufacturer" />
        <meta property="og:description" content="Family-owned premium grain manufacturer with traditional stone grinding and farm-fresh quality." />
        <meta property="og:url" content="https://madhugrains.com/about" />
        <meta property="og:type" content="website" />

        {/* Twitter */}
        <meta name="twitter:title" content="About Madhu Grains | Premium Grain Manufacturer" />
        <meta name="twitter:description" content="Family-owned premium grain manufacturer with traditional stone grinding and farm-fresh quality." />
      </Helmet>

      <main className="about-page">
        {/* Hero Section */}
        <section className="about-hero">
          <div className="container">
            <div className="about-hero-content">
              <span className="section-subtitle">{t('aboutPage.heroSubtitle')}</span>
              <h1 className="about-hero-title">
                {t('aboutPage.heroTitle1')} <span className="text-golden">{t('aboutPage.heroTitle2')}</span>
              </h1>
              <p className="about-hero-description">
                {t('aboutPage.heroDescription')}
              </p>
            </div>
          </div>
          <div className="about-hero-pattern"></div>
        </section>

        {/* Story Section */}
        <section className="about-story section">
          <div className="container">
            <div className="story-grid">
              <div className="story-image">
                <div className="story-image-wrapper">
                  <div className="story-image-main">
                    <img
                      src="/images/about-story.png"
                      alt="Madhu Grains family farming heritage - Traditional grain farming and stone grinding since generations"
                      title="Madhu Grains - Premium Atta, Rice, Besan, Dal & Daliya Manufacturer"
                      loading="lazy"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="image-placeholder" style={{ display: 'none' }}>
                      <Wheat size={60} />
                      <span>Our Heritage</span>
                    </div>
                  </div>
                  <div className="story-badge">
                    <span className="badge-text">{t('aboutPage.familyBadge1')}</span>
                    <span className="badge-highlight">{t('aboutPage.familyBadge2')}</span>
                  </div>
                </div>
              </div>

              <div className="story-content">
                <h2 className="section-title">{t('aboutPage.storyTitle')}</h2>
                <p>
                  {t('aboutPage.storyP1')}
                </p>
                <p>
                  {t('aboutPage.storyP2')}
                </p>
                <p>
                  {t('aboutPage.storyP3')}
                </p>

                <div className="story-highlights">
                  <div className="highlight-item">
                    <CheckCircle size={20} />
                    <span>{t('aboutPage.storyHighlight1')}</span>
                  </div>
                  <div className="highlight-item">
                    <CheckCircle size={20} />
                    <span>{t('aboutPage.storyHighlight2')}</span>
                  </div>
                  <div className="highlight-item">
                    <CheckCircle size={20} />
                    <span>{t('aboutPage.storyHighlight3')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="about-mission section bg-green">
          <div className="container">
            <div className="mission-grid">
              <div className="mission-card">
                <div className="mission-icon">
                  <Target size={32} />
                </div>
                <h3>{t('aboutPage.missionTitle')}</h3>
                <p>
                  {t('aboutPage.missionDesc')}
                </p>
              </div>

              <div className="mission-card">
                <div className="mission-icon">
                  <Eye size={32} />
                </div>
                <h3>{t('aboutPage.visionTitle')}</h3>
                <p>
                  {t('aboutPage.visionDesc')}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="about-values section">
          <div className="container">
            <div className="section-header">
              <span className="section-subtitle">{t('aboutPage.valuesSubtitle')}</span>
              <h2 className="section-title">{t('aboutPage.valuesTitle')}</h2>
              <p className="section-description">
                {t('aboutPage.valuesDescription')}
              </p>
            </div>

            <div className="values-grid">
              {values.map((value, index) => (
                <div key={index} className="value-card">
                  <div className="value-icon">{value.icon}</div>
                  <h3 className="value-title">{value.title}</h3>
                  <p className="value-description">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Timeline/Journey */}
        <section className="about-journey section bg-cream">
          <div className="container">
            <div className="section-header">
              <span className="section-subtitle">{t('aboutPage.journeySubtitle')}</span>
              <h2 className="section-title">{t('aboutPage.journeyTitle')}</h2>
            </div>

            <div className="timeline">
              {milestones.map((milestone, index) => (
                <div
                  key={index}
                  className={`timeline-item ${index % 2 === 0 ? 'timeline-left' : 'timeline-right'}`}
                >
                  <div className="timeline-content">
                    <span className="timeline-year">{milestone.year}</span>
                    <p className="timeline-event">{milestone.event}</p>
                  </div>
                  <div className="timeline-dot"></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="about-cta section">
          <div className="container">
            <div className="cta-content">
              <h2>{t('aboutPage.ctaTitle')}</h2>
              <p>
                {t('aboutPage.ctaDescription')}
              </p>
              <div className="cta-actions">
                <Link to="/products" className="btn btn-primary btn-lg">
                  {t('aboutPage.exploreProducts')}
                  <ArrowRight size={20} />
                </Link>
                <Link to="/contact" className="btn btn-outline btn-lg">
                  {t('aboutPage.contactUs')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
};

export default About;
