import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Wheat, Droplets, CircleDot, Cookie } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import './ProductCategories.css';

const ProductCategories = () => {
  const { t } = useLanguage();

  const categories = [
    {
      id: 'rice',
      icon: <Droplets size={40} />,
      title: t('productCategories.riceTitle'),
      subtitle: t('productCategories.riceSubtitle'),
      description: t('productCategories.riceDesc'),
      features: [
        t('productCategories.riceFeature1'),
        t('productCategories.riceFeature2'),
        t('productCategories.riceFeature3'),
      ],
      image: '/images/products/rice.png',
      color: 'cream',
    },
    {
      id: 'atta',
      icon: <Wheat size={40} />,
      title: t('productCategories.attaTitle'),
      subtitle: t('productCategories.attaSubtitle'),
      description: t('productCategories.attaDesc'),
      features: [
        t('productCategories.attaFeature1'),
        t('productCategories.attaFeature2'),
        t('productCategories.attaFeature3'),
      ],
      image: '/images/products/atta.jpg',
      color: 'golden',
    },
    {
      id: 'gram-dal',
      icon: <CircleDot size={40} />,
      title: t('productCategories.gramDalTitle'),
      subtitle: t('productCategories.gramDalSubtitle'),
      description: t('productCategories.gramDalDesc'),
      features: [
        t('productCategories.gramDalFeature1'),
        t('productCategories.gramDalFeature2'),
        t('productCategories.gramDalFeature3'),
      ],
      image: '/images/products/gram-dal.png',
      color: 'yellow',
    },
    {
      id: 'besan',
      icon: <Cookie size={40} />,
      title: t('productCategories.besanTitle'),
      subtitle: t('productCategories.besanSubtitle'),
      description: t('productCategories.besanDesc'),
      features: [
        t('productCategories.besanFeature1'),
        t('productCategories.besanFeature2'),
        t('productCategories.besanFeature3'),
      ],
      image: '/images/products/besan.png',
      color: 'brown',
    },
    {
      id: 'daliya',
      icon: <Wheat size={40} />,
      title: t('productCategories.daliyaTitle'),
      subtitle: t('productCategories.daliyaSubtitle'),
      description: t('productCategories.daliyaDesc'),
      features: [
        t('productCategories.daliyaFeature1'),
        t('productCategories.daliyaFeature2'),
        t('productCategories.daliyaFeature3'),
      ],
      image: '/images/products/daliya-product.png',
      color: 'golden',
    },
  ];

  return (
    <section className="product-categories section">
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <span className="section-subtitle">{t('productCategories.sectionSubtitle')}</span>
          <h2 className="section-title">{t('productCategories.sectionTitle')}</h2>
          <p className="section-description">
            {t('productCategories.sectionDescription')}
          </p>
        </div>

        {/* Product Grid */}
        <div className="product-grid">
          {categories.map((category) => (
            <Link
              key={category.id}
              to={`/products#${category.id}`}
              className={`product-card product-card-${category.color}`}
            >
              <div className="product-image">
                <img
                  src={category.image}
                  alt={category.title}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
                <div className="product-image-placeholder" style={{ display: 'none' }}>
                  {category.icon}
                </div>
              </div>

              <div className="product-content">
                <div className="product-icon">{category.icon}</div>
                <span className="product-subtitle">{category.subtitle}</span>
                <h3 className="product-title">{category.title}</h3>
                <p className="product-description">{category.description}</p>

                <div className="product-features">
                  {category.features.map((feature, index) => (
                    <span key={index} className="feature-tag">
                      {feature}
                    </span>
                  ))}
                </div>

                <span className="product-link">
                  {t('productCategories.viewDetails')}
                  <ArrowRight size={16} />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* CTA */}
        <div className="products-cta">
          <Link to="/products" className="btn btn-primary btn-lg">
            {t('productCategories.viewAllProducts')}
            <ArrowRight size={20} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ProductCategories;
