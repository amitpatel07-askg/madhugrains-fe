import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Users, Sprout } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import './AboutPreview.css';

const AboutPreview = () => {
  const { t } = useLanguage();

  return (
    <section className="about-preview section">
      <div className="container">
        <div className="about-preview-grid">
          {/* Image Side */}
          <div className="about-preview-image">
            <div className="image-wrapper">
              <div className="image-main">
                <img
                  src="/images/about-farm.jpg"
                  alt="Madhu Grains family farm in Madhya Pradesh"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
                <div className="image-placeholder" style={{ display: 'none' }}>
                  <Sprout size={60} />
                  <span>{t('aboutPreview.ourFamilyFarm')}</span>
                </div>
              </div>
              <div className="image-badge">
                <span className="badge-number">{t('aboutPreview.since')}</span>
                <span className="badge-year">2026</span>
              </div>
              <div className="image-decoration"></div>
            </div>
          </div>

          {/* Content Side */}
          <div className="about-preview-content">
            <span className="section-subtitle">{t('aboutPreview.sectionSubtitle')}</span>
            <h2 className="section-title">
              {t('aboutPreview.sectionTitle1')} <br />
              <span className="text-golden">{t('aboutPreview.sectionTitle2')}</span>
            </h2>

            <p className="about-description">
              {t('aboutPreview.description1')}
            </p>

            <p className="about-description">
              {t('aboutPreview.description2')}
            </p>

            <div className="about-values">
              <div className="value-item">
                <div className="value-icon">
                  <Heart size={24} />
                </div>
                <div className="value-text">
                  <h4>{t('aboutPreview.familyValuesTitle')}</h4>
                  <p>{t('aboutPreview.familyValuesDesc')}</p>
                </div>
              </div>

              <div className="value-item">
                <div className="value-icon">
                  <Users size={24} />
                </div>
                <div className="value-text">
                  <h4>{t('aboutPreview.communityFirstTitle')}</h4>
                  <p>{t('aboutPreview.communityFirstDesc')}</p>
                </div>
              </div>
            </div>

            <Link to="/about" className="btn btn-primary">
              {t('aboutPreview.learnOurStory')}
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutPreview;
