import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useLocation } from 'react-router-dom';
import {
  Wheat,
  Droplets,
  CircleDot,
  Cookie,
  Package,
  Truck,
  ShieldCheck,
  Phone,
  ArrowRight,
  CheckCircle,
  PlayCircle,
  X,
  ShoppingCart,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import ProcessJourney from '../../components/ProcessJourney';
import OrderModal from '../../components/OrderModal';
import './Products.css';

const Products = () => {
  const location = useLocation();
  const [showJourney, setShowJourney] = useState(null); // null or product type
  const [orderProduct, setOrderProduct] = useState(null); // product to order
  const { t } = useLanguage();

  // Scroll to product section if hash is present
  useEffect(() => {
    if (location.hash) {
      const element = document.querySelector(location.hash);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
    }
  }, [location]);

  const products = [
    {
      id: 'rice',
      icon: <Droplets size={48} />,
      name: t('products.rice'),
      subtitle: t('products.riceSubtitle'),
      description: t('products.riceDesc'),
      image: '/images/products/rice.png',
      features: [
        'Long grain variety',
        'Naturally aged',
        'Non-polished for nutrition',
        'Authentic aroma',
        'Fluffy when cooked',
        'No artificial processing',
      ],
      packaging: ['1 Kg Pack', '5 Kg Pack', '10 Kg Pack', '25 Kg Bulk'],
      nutritionHighlights: [
        { label: 'Carbs', value: '78g/100g' },
        { label: 'Protein', value: '7g/100g' },
        { label: 'Fiber', value: '0.4g/100g' },
      ],
      useCases: ['Biryani', 'Pulao', 'Plain Rice', 'Khichdi'],
      color: 'cream',
      journeyType: 'rice',
    },
    {
      id: 'atta',
      icon: <Wheat size={48} />,
      name: t('products.atta'),
      subtitle: t('products.attaSubtitle'),
      description: t('products.attaDesc'),
      image: '/images/products/atta.jpg',
      features: [
        'Stone-ground for authentic taste',
        'Rich in dietary fiber',
        'High protein content',
        'No chemical bleaching',
        'Fresh milling process',
        'Traditional chakki ground',
      ],
      packaging: ['1 Kg Pack', '5 Kg Pack', '10 Kg Pack', '25 Kg Bulk'],
      nutritionHighlights: [
        { label: 'Protein', value: '12g/100g' },
        { label: 'Fiber', value: '2.5g/100g' },
        { label: 'Iron', value: '4.5mg/100g' },
      ],
      useCases: ['Rotis & Chapatis', 'Parathas', 'Puris', 'Breads'],
      color: 'golden',
      journeyType: 'wheat',
    },
    {
      id: 'gram-dal',
      icon: <CircleDot size={48} />,
      name: t('products.gramDal'),
      subtitle: t('products.gramDalSubtitle'),
      description: t('products.gramDalDesc'),
      image: '/images/products/gram-dal.png',
      features: [
        'Double-cleaned & sorted',
        'High protein content',
        'Stone-free guarantee',
        'Quick cooking variety',
        'Farm-fresh quality',
        'No artificial polish',
      ],
      packaging: ['500g Pack', '1 Kg Pack', '5 Kg Pack', '25 Kg Bulk'],
      nutritionHighlights: [
        { label: 'Protein', value: '22g/100g' },
        { label: 'Fiber', value: '18g/100g' },
        { label: 'Iron', value: '5.3mg/100g' },
      ],
      useCases: ['Chana Dal Fry', 'Dal Tadka', 'Puran Poli', 'Soups'],
      color: 'yellow',
      journeyType: 'wheat',
    },
    {
      id: 'besan',
      icon: <Cookie size={48} />,
      name: t('products.besan'),
      subtitle: t('products.besanSubtitle'),
      description: t('products.besanDesc'),
      image: '/images/products/besan.png',
      features: [
        'Freshly ground',
        'Fine smooth texture',
        'Rich nutty flavor',
        'Pure gram content',
        'No additives',
        'Ideal for all recipes',
      ],
      packaging: ['500g Pack', '1 Kg Pack', '5 Kg Pack', '25 Kg Bulk'],
      nutritionHighlights: [
        { label: 'Protein', value: '22g/100g' },
        { label: 'Fiber', value: '10g/100g' },
        { label: 'Iron', value: '4.8mg/100g' },
      ],
      useCases: ['Pakoras', 'Laddu', 'Kadhi', 'Face Packs'],
      color: 'brown',
      journeyType: 'wheat',
    },
    {
      id: 'daliya',
      icon: <Wheat size={48} />,
      name: t('products.daliya'),
      subtitle: t('products.daliyaSubtitle'),
      description: t('products.daliyaDesc'),
      image: '/images/products/daliya-product.png',
      features: [
        'High fiber content',
        'Easy to digest',
        'Rich in nutrients',
        'No artificial additives',
        'Fresh processing',
        'Premium wheat quality',
      ],
      packaging: ['500g Pack', '1 Kg Pack', '5 Kg Pack', '25 Kg Bulk'],
      nutritionHighlights: [
        { label: 'Protein', value: '12g/100g' },
        { label: 'Fiber', value: '18g/100g' },
        { label: 'Iron', value: '3.9mg/100g' },
      ],
      useCases: ['Daliya Khichdi', 'Sweet Daliya', 'Upma', 'Porridge'],
      color: 'golden',
      journeyType: 'wheat',
    },
  ];

  return (
    <>
      <Helmet>
        <title>Buy Premium Atta, Rice, Besan, Dal & Daliya Online | Madhu Grains Products</title>
        <meta
          name="description"
          content="Shop premium quality Atta (wheat flour), Rice, Besan (gram flour), Chana Dal & Daliya (broken wheat) from Madhu Grains. 100% natural, stone-ground, farm-fresh grains. Best prices for wholesale & retail. Order now!"
        />
        <meta
          name="keywords"
          content="buy atta online, buy rice online, buy besan online, buy dal online, buy daliya online, wheat flour, chakki atta, basmati rice, gram flour, chickpea flour, chana dal, broken wheat, dalia, premium grains, wholesale grains, retail grains, organic flour, natural grains, madhu grains products"
        />
        <link rel="canonical" href="https://madhugrains.com/products" />

        {/* Open Graph */}
        <meta property="og:title" content="Buy Premium Atta, Rice, Besan, Dal & Daliya | Madhu Grains Products" />
        <meta property="og:description" content="Shop premium quality Atta, Rice, Besan, Dal & Daliya. 100% natural, stone-ground, farm-fresh grains at best prices." />
        <meta property="og:url" content="https://madhugrains.com/products" />
        <meta property="og:type" content="website" />

        {/* Twitter */}
        <meta name="twitter:title" content="Buy Premium Atta, Rice, Besan, Dal & Daliya | Madhu Grains" />
        <meta name="twitter:description" content="Shop premium quality Atta, Rice, Besan, Dal & Daliya. 100% natural, stone-ground, farm-fresh grains." />
      </Helmet>

      <main className="products-page">
        {/* Hero Section */}
        <section className="products-hero">
          <div className="container">
            <div className="products-hero-content">
              <span className="section-subtitle">{t('products.pageTitle')}</span>
              <h1 className="products-hero-title">
                {t('products.heroTitle1')} <span className="text-golden">{t('products.heroTitle2')}</span> {t('products.heroTitle3')}
              </h1>
              <p className="products-hero-description">
                {t('products.heroDescription')}
              </p>
            </div>
          </div>
          <div className="products-hero-pattern"></div>
        </section>

        {/* Quality Promise Banner */}
        <section className="quality-banner">
          <div className="container">
            <div className="quality-grid">
              <div className="quality-item">
                <Package size={24} />
                <span>{t('products.freshPackaging')}</span>
              </div>
              <div className="quality-item">
                <ShieldCheck size={24} />
                <span>{t('products.qualityTested')}</span>
              </div>
              <div className="quality-item">
                <Truck size={24} />
                <span>{t('products.homeDelivery')}</span>
              </div>
              <div className="quality-item">
                <Phone size={24} />
                <span>{t('products.bulkOrders')}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Products List */}
        <section className="products-list section">
          <div className="container">
            {products.map((product, index) => (
              <article
                key={product.id}
                id={product.id}
                className={`product-detail ${index % 2 === 1 ? 'product-reverse' : ''}`}
              >
                <div className="product-detail-grid">
                  {/* Product Image */}
                  <div className="product-detail-image">
                    <div className={`product-image-wrapper product-image-${product.color}`}>
                      <img
                        src={product.image}
                        alt={`${product.name} - Premium quality ${product.id === 'atta' ? 'wheat flour' : product.id === 'besan' ? 'gram flour' : product.id === 'gram-dal' ? 'chana dal' : product.id === 'daliya' ? 'broken wheat' : product.id} from Madhu Grains`}
                        title={`Buy ${product.name} Online - Madhu Grains`}
                        loading="lazy"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                      <div className="product-placeholder" style={{ display: 'none' }}>
                        {product.icon}
                        <span>{product.name}</span>
                      </div>
                    </div>
                  </div>

                  {/* Product Content */}
                  <div className="product-detail-content">
                    <div className={`product-icon-badge product-icon-${product.color}`}>
                      {product.icon}
                    </div>
                    <span className="product-subtitle">{product.subtitle}</span>
                    <h2 className="product-name">{product.name}</h2>
                    <p className="product-description">{product.description}</p>

                    {/* Varieties if any */}
                    {product.varieties && (
                      <div className="product-varieties">
                        <h4>Available Varieties:</h4>
                        <div className="varieties-list">
                          {product.varieties.map((variety, i) => (
                            <span key={i} className="variety-tag">
                              {variety}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Features Grid */}
                    <div className="product-features-grid">
                      {product.features.map((feature, i) => (
                        <div key={i} className="product-feature-item">
                          <CheckCircle size={16} />
                          <span>{feature}</span>
                        </div>
                      ))}
                    </div>

                    {/* Nutrition Highlights */}
                    {/* <div className="nutrition-highlights">
                      <h4>Nutrition Highlights (per 100g)</h4>
                      <div className="nutrition-grid">
                        {product.nutritionHighlights.map((item, i) => (
                          <div key={i} className="nutrition-item">
                            <span className="nutrition-value">{item.value}</span>
                            <span className="nutrition-label">{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div> */}

                    {/* Use Cases */}
                    <div className="product-use-cases">
                      <h4>{t('products.perfectFor')}</h4>
                      <div className="use-cases-list">
                        {product.useCases.map((useCase, i) => (
                          <span key={i} className="use-case-tag">
                            {useCase}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Packaging Options */}
                    <div className="product-packaging">
                      <h4>{t('products.availableSizes')}</h4>
                      <div className="packaging-list">
                        {product.packaging.map((size, i) => (
                          <span key={i} className="packaging-tag">
                            {size}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="product-actions">
                      <button
                        className="btn btn-primary"
                        onClick={() => setOrderProduct(product)}
                      >
                        <ShoppingCart size={18} />
                        {t('products.orderNow')}
                      </button>
                      <button
                        className="btn btn-journey"
                        onClick={() => setShowJourney(product.journeyType)}
                      >
                        <PlayCircle size={18} />
                        {t('products.watchJourney')}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Wholesale Section */}
        <section className="wholesale-section section bg-green">
          <div className="container">
            <div className="wholesale-content">
              <div className="wholesale-text">
                <span className="section-subtitle" style={{ color: 'var(--color-golden-wheat)' }}>
                  {t('wholesale.forBusiness')}
                </span>
                <h2 className="section-title section-title-light">
                  {t('wholesale.title')}
                </h2>
                <p className="section-description section-description-light">
                  {t('wholesale.description')}
                </p>
                <div className="wholesale-features">
                  <div className="wholesale-feature">
                    <CheckCircle size={20} />
                    <span>{t('wholesale.pricing')}</span>
                  </div>
                  <div className="wholesale-feature">
                    <CheckCircle size={20} />
                    <span>{t('wholesale.supply')}</span>
                  </div>
                  <div className="wholesale-feature">
                    <CheckCircle size={20} />
                    <span>{t('wholesale.manager')}</span>
                  </div>
                  <div className="wholesale-feature">
                    <CheckCircle size={20} />
                    <span>{t('wholesale.payment')}</span>
                  </div>
                </div>
                <div className="wholesale-actions">
                  <Link to="/contact" className="btn btn-secondary">
                    {t('wholesale.requestQuote')}
                    <ArrowRight size={18} />
                  </Link>
                  <a href="tel:+917489254540" className="btn btn-outline-light">
                    <Phone size={18} />
                    {t('wholesale.callNow')}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Process Journey Modal */}
        {showJourney && (
          <div className="journey-modal-overlay" onClick={() => setShowJourney(null)}>
            <div className="journey-modal" onClick={(e) => e.stopPropagation()}>
              <button
                className="journey-modal-close"
                onClick={() => setShowJourney(null)}
                aria-label="Close"
              >
                <X size={24} />
              </button>
              <ProcessJourney productType={showJourney} />
            </div>
          </div>
        )}

        {/* Order Modal */}
        <OrderModal
          isOpen={!!orderProduct}
          onClose={() => setOrderProduct(null)}
          product={orderProduct}
        />
      </main>
    </>
  );
};

export default Products;
