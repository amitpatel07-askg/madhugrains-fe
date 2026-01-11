import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Star, Quote } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import './Testimonials.css';

const Testimonials = () => {
  const { t } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);

  const testimonials = [
    {
      id: 1,
      name: t('testimonials.customer1Name'),
      location: t('testimonials.customer1Location'),
      role: t('testimonials.customer1Role'),
      rating: 5,
      image: '/images/testimonials/amit.png',
      text: t('testimonials.customer1Text'),
    },
    {
      id: 2,
      name: t('testimonials.customer2Name'),
      location: t('testimonials.customer2Location'),
      role: t('testimonials.customer2Role'),
      rating: 5,
      image: '/images/testimonials/customer-2.jpg',
      text: t('testimonials.customer2Text'),
    },
    {
      id: 3,
      name: t('testimonials.customer3Name'),
      location: t('testimonials.customer3Location'),
      role: t('testimonials.customer3Role'),
      rating: 5,
      image: '/images/testimonials/customer-3.jpg',
      text: t('testimonials.customer3Text'),
    },
    {
      id: 4,
      name: t('testimonials.customer4Name'),
      location: t('testimonials.customer4Location'),
      role: t('testimonials.customer4Role'),
      rating: 5,
      image: '/images/testimonials/customer-4.jpg',
      text: t('testimonials.customer4Text'),
    },
    {
      id: 5,
      name: t('testimonials.customer5Name'),
      location: t('testimonials.customer5Location'),
      role: t('testimonials.customer5Role'),
      rating: 5,
      image: '/images/testimonials/customer-5.jpg',
      text: t('testimonials.customer5Text'),
    },
  ];

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % testimonials.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  const goToSlide = (index) => {
    setCurrentIndex(index);
  };

  return (
    <section className="testimonials section">
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <span className="section-subtitle">{t('testimonials.sectionSubtitle')}</span>
          <h2 className="section-title">{t('testimonials.sectionTitle')}</h2>
          <p className="section-description">
            {t('testimonials.sectionDescription')}
          </p>
        </div>

        {/* Testimonials Slider */}
        <div className="testimonials-slider">
          {/* Main Testimonial Card */}
          <div className="testimonial-main">
            <div className="testimonial-card">
              <div className="quote-icon">
                <Quote size={40} />
              </div>

              <div className="testimonial-content">
                <div className="testimonial-rating">
                  {[...Array(testimonials[currentIndex].rating)].map((_, i) => (
                    <Star key={i} size={18} fill="currentColor" />
                  ))}
                </div>

                <p className="testimonial-text">{testimonials[currentIndex].text}</p>

                <div className="testimonial-author">
                  <div className="author-avatar">
                    <img
                      src={testimonials[currentIndex].image}
                      alt={testimonials[currentIndex].name}
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="avatar-placeholder" style={{ display: 'none' }}>
                      {testimonials[currentIndex].name.charAt(0)}
                    </div>
                  </div>
                  <div className="author-info">
                    <h4 className="author-name">{testimonials[currentIndex].name}</h4>
                    <p className="author-role">{testimonials[currentIndex].role}</p>
                    <p className="author-location">{testimonials[currentIndex].location}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Arrows */}
            <button
              className="slider-arrow slider-arrow-prev"
              onClick={prevSlide}
              aria-label="Previous testimonial"
            >
              <ChevronLeft size={24} />
            </button>
            <button
              className="slider-arrow slider-arrow-next"
              onClick={nextSlide}
              aria-label="Next testimonial"
            >
              <ChevronRight size={24} />
            </button>
          </div>

          {/* Dots Navigation */}
          <div className="slider-dots">
            {testimonials.map((_, index) => (
              <button
                key={index}
                className={`slider-dot ${index === currentIndex ? 'active' : ''}`}
                onClick={() => goToSlide(index)}
                aria-label={`Go to testimonial ${index + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Trust Badges */}
        <div className="trust-badges">
          <div className="trust-badge">
            <span className="badge-value">1000+</span>
            <span className="badge-label">{t('testimonials.happyFamilies')}</span>
          </div>
          <div className="trust-badge">
            <span className="badge-value">50+</span>
            <span className="badge-label">{t('testimonials.retailPartners')}</span>
          </div>
          <div className="trust-badge">
            <span className="badge-value">4.9</span>
            <span className="badge-label">{t('testimonials.averageRating')}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
