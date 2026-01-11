import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Wheat, Leaf, Award } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import './HeroSection.css';

const HeroSection = () => {
  const { t } = useLanguage();

  return (
    <section className="hero-section">
      {/* Background Pattern */}
      <div className="hero-background">
        <div className="hero-pattern"></div>
        <div className="hero-gradient"></div>
      </div>

      <div className="container">
        <div className="hero-content">
          {/* Left Content */}
          <div className="hero-text">
            <div className="hero-badge">
              <Leaf size={16} />
              <span>{t('hero.badge')}</span>
            </div>

            <h1 className="hero-title">
              {t('hero.title1')} <span className="text-highlight">{t('hero.titleHighlight')}</span>{' '}
              {t('hero.title2')}
            </h1>

            <p className="hero-subtitle">
              {t('hero.subtitle')}
            </p>

            <div className="hero-features">
              <div className="hero-feature">
                <div className="feature-icon">
                  <Wheat size={20} />
                </div>
                <span>{t('hero.featurePremium')}</span>
              </div>
              <div className="hero-feature">
                <div className="feature-icon">
                  <Leaf size={20} />
                </div>
                <span>{t('hero.featureNoChemicals')}</span>
              </div>
              <div className="hero-feature">
                <div className="feature-icon">
                  <Award size={20} />
                </div>
                <span>{t('hero.featureTrusted')}</span>
              </div>
            </div>

            <div className="hero-actions">
              <Link to="/products" className="btn btn-primary btn-lg">
                {t('hero.exploreProducts')}
                <ArrowRight size={20} />
              </Link>
              <Link to="/philosophy" className="btn btn-outline btn-lg">
                {t('hero.farmStory')}
              </Link>
            </div>

            <div className="hero-trust">
              <p className="trust-text">{t('hero.trustText')}</p>
              <div className="trust-stats">
                <div className="stat">
                  <span className="stat-number">5+</span>
                  <span className="stat-label">{t('hero.statCities')}</span>
                </div>
                <div className="stat-divider"></div>
                <div className="stat">
                  <span className="stat-number">1000+</span>
                  <span className="stat-label">{t('hero.statFamilies')}</span>
                </div>
                <div className="stat-divider"></div>
                <div className="stat">
                  <span className="stat-number">100%</span>
                  <span className="stat-label">{t('hero.statPure')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Visual */}
          <div className="hero-visual">
            <div className="hero-image-wrapper">
              {/* Main Image Placeholder */}
              <div className="hero-main-image">
                <img
                  src="/images/hero-grains.jpg"
                  alt="Fresh wheat grains from Madhu Grains farm"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
                <div className="image-placeholder" style={{ display: 'none' }}>
                  <Wheat size={80} />
                  <span>{t('hero.imagePlaceholder')}</span>
                </div>
              </div>

              {/* Floating Cards */}
              <div className="floating-card floating-card-1">
                <div className="floating-icon">
                  <Wheat size={24} />
                </div>
                <div className="floating-text">
                  <span className="floating-title">{t('hero.floatingSharbati')}</span>
                  <span className="floating-desc">{t('hero.floatingStoneGround')}</span>
                </div>
              </div>

              <div className="floating-card floating-card-2">
                <div className="floating-icon">
                  <Award size={24} />
                </div>
                <div className="floating-text">
                  <span className="floating-title">{t('hero.floatingQuality')}</span>
                  <span className="floating-desc">{t('hero.floatingFarmToHome')}</span>
                </div>
              </div>

              {/* Decorative Elements */}
              <div className="hero-decoration hero-decoration-1"></div>
              <div className="hero-decoration hero-decoration-2"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="scroll-indicator">
        <div className="scroll-mouse">
          <div className="scroll-wheel"></div>
        </div>
        <span>{t('hero.scrollToExplore')}</span>
      </div>
    </section>
  );
};

export default HeroSection;
