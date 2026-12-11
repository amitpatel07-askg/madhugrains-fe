import React, { useEffect, useState } from 'react';
import SEO from '../../components/SEO';
import { PRODUCT_PAGES, productById } from '../../seo/productPages';
import { SITE_URL, breadcrumbSchema } from '../../seo/site';
import { Link, useLocation } from 'react-router-dom';
import {
  Wheat,
  Droplets,
  CircleDot,
  Cookie,
  Phone,
  ArrowRight,
  CheckCircle,
  PlayCircle,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import ProcessJourney from '../../components/ProcessJourney';
import ShopGrid from '../../shop/ShopGrid';
import './Products.css';

const Products = () => {
  const location = useLocation();
  const [showJourney, setShowJourney] = useState(null); // null or product type
  const { t, language } = useLanguage();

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

  const hi = language === 'hi';
  const L = (en, hiText) => (hi ? hiText : en);
  const slugOf = (id) => productById(id)?.slug;

  // Features and uses describe the product and how it is made. No health, nutrition, "fresh", "pure", "natural" or
  // "chemical-free" claims (FSSAI Advertising & Claims Regulations 2018).
  const products = [
    {
      id: 'rice',
      icon: <Droplets size={48} />,
      name: t('products.rice'),
      subtitle: t('products.riceSubtitle'),
      description: t('products.riceDesc'),
      features: [
        L('Long grain rice', 'लंबे दाने का चावल'),
        L('From our family farm in Bainganiya', 'बैंगनिया के हमारे परिवार के खेत से'),
        L('Cleaned and sorted', 'साफ़ और छंटा हुआ'),
        L('25 kg bags for hotels and mess', 'होटल और मेस के लिए 25 किलो की बोरी'),
      ],
      packaging: ['1 Kg Pack', '5 Kg Pack', '10 Kg Pack', '25 Kg Bulk'],
      useCases: [L('Plain Rice', 'सादा चावल'), L('Jeera Rice', 'जीरा राइस'), L('Pulao', 'पुलाव'), L('Khichdi', 'खिचड़ी')],
      color: 'cream',
      journeyType: 'rice',
    },
    {
      id: 'atta',
      icon: <Wheat size={48} />,
      name: t('products.atta'),
      subtitle: t('products.attaSubtitle'),
      description: t('products.attaDesc'),
      features: [
        L('Ground on a stone chakki', 'पत्थर की चक्की पर पिसा'),
        L('Whole wheat, bran included', 'पूरा गेहूं, चोकर समेत'),
        L('Wheat from our family farm', 'हमारे परिवार के खेत का गेहूं'),
        L('Ground in small batches', 'छोटे-छोटे बैच में पिसाई'),
      ],
      packaging: ['1 Kg Pack', '5 Kg Pack', '10 Kg Pack', '25 Kg Bulk'],
      useCases: [L('Rotis & Chapatis', 'रोटी और चपाती'), L('Parathas', 'पराठे'), L('Puris', 'पूरी'), L('Halwa', 'हलवा')],
      color: 'golden',
      journeyType: 'wheat',
    },
    {
      id: 'gram-dal',
      icon: <CircleDot size={48} />,
      name: t('products.gramDal'),
      subtitle: t('products.gramDalSubtitle'),
      description: t('products.gramDalDesc'),
      features: [
        L('Chana from farms around Bainganiya', 'बैंगनिया के आसपास के खेतों का चना'),
        L('Cleaned and sorted', 'साफ़ और छंटी हुई'),
        L('500 g to 25 kg packs', '500 ग्राम से 25 किलो तक के पैक'),
        L('Bulk supply for dhabas and caterers', 'ढाबे और कैटरर के लिए थोक सप्लाई'),
      ],
      packaging: ['500g Pack', '1 Kg Pack', '5 Kg Pack', '25 Kg Bulk'],
      useCases: [L('Chana Dal Fry', 'चना दाल फ्राई'), L('Dal Tadka', 'दाल तड़का'), L('Puran Poli', 'पूरन पोली'), L('Namkeen', 'नमकीन')],
      color: 'yellow',
      journeyType: 'wheat',
    },
    {
      id: 'besan',
      icon: <Cookie size={48} />,
      name: t('products.besan'),
      subtitle: t('products.besanSubtitle'),
      description: t('products.besanDesc'),
      features: [
        L('Ground from chana dal', 'चना दाल से पिसा'),
        L('Fine, smooth texture', 'बारीक और मुलायम'),
        L('500 g to 25 kg packs', '500 ग्राम से 25 किलो तक के पैक'),
        L('Bulk supply for sweet and namkeen shops', 'मिठाई और नमकीन की दुकानों के लिए थोक सप्लाई'),
      ],
      packaging: ['500g Pack', '1 Kg Pack', '5 Kg Pack', '25 Kg Bulk'],
      useCases: [L('Pakoras', 'पकौड़े'), L('Laddoo', 'लड्डू'), L('Kadhi', 'कढ़ी'), L('Cheela', 'चीला')],
      color: 'brown',
      journeyType: 'wheat',
    },
    {
      id: 'daliya',
      icon: <Wheat size={48} />,
      name: t('products.daliya'),
      subtitle: t('products.daliyaSubtitle'),
      description: t('products.daliyaDesc'),
      features: [
        L('Broken wheat from our family farm', 'हमारे परिवार के खेत का टूटा गेहूं'),
        L('Cleaned and sorted', 'साफ़ और छंटा हुआ'),
        L('500 g to 25 kg packs', '500 ग्राम से 25 किलो तक के पैक'),
        L('25 kg bags for hostels and mess', 'हॉस्टल और मेस के लिए 25 किलो की बोरी'),
      ],
      packaging: ['500g Pack', '1 Kg Pack', '5 Kg Pack', '25 Kg Bulk'],
      useCases: [L('Daliya Khichdi', 'दलिया खिचड़ी'), L('Sweet Daliya', 'मीठा दलिया'), L('Upma', 'उपमा'), L('Lapsi', 'लापसी')],
      color: 'golden',
      journeyType: 'wheat',
    },
  ];

  return (
    <>
      <SEO
        title="Buy Chakki Atta, Rice, Chana Dal, Besan & Daliya – Retail & Wholesale | Madhu Grains"
        description="All Madhu Grains products: stone chakki atta, long grain rice, chana dal, besan and daliya from Bainganiya, Narmadapuram (MP), in 500 g to 25 kg packs. Order online or on WhatsApp."
        path="/products"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'Madhu Grains products',
            itemListElement: PRODUCT_PAGES.map((pp, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: `${SITE_URL}/${pp.slug}`,
              name: pp.en.name,
            })),
          },
          breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }]),
        ]}
      />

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

        {/* Shop: category tabs, product cards with pack sizes, and the order list */}
        <section className="products-shop section">
          <div className="container">
            <ShopGrid />
          </div>
        </section>

        {/* Short descriptions, each linking to its product page */}
        <section className="products-about section">
          <div className="container">
            <h2 className="products-about-title">{L('About our products', 'हमारे सामान के बारे में')}</h2>
            <div className="products-about-grid">
              {PRODUCT_PAGES.map((pp) => products.find((x) => x.id === pp.id)).filter(Boolean).map((product) => (
                <article key={product.id} id={product.id} className="products-about-item">
                  <span className={`product-icon-badge product-icon-${product.color}`}>{product.icon}</span>
                  <div>
                    <span className="product-subtitle">{product.subtitle}</span>
                    <h3>
                      <Link to={`/${slugOf(product.id)}`}>{product.name}</Link>
                    </h3>
                    <p>{product.description}</p>
                    <p className="products-about-uses">
                      <strong>{t('products.perfectFor')}</strong> {product.useCases.join(' · ')}
                    </p>
                    <Link className="product-more-link" to={`/${slugOf(product.id)}`}>
                      {L('Pack sizes, how we make it, questions', 'पैक, कैसे बनता है, सवाल-जवाब')} <ArrowRight size={16} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            <div className="products-journeys">
              <p>{L('Watch the journey from the field to your kitchen:', 'खेत से आपकी रसोई तक का सफ़र देखें:')}</p>
              <button className="btn btn-journey" onClick={() => setShowJourney('wheat')}>
                <PlayCircle size={18} />
                {L('Wheat to atta', 'गेहूं से आटा')}
              </button>
              <button className="btn btn-journey" onClick={() => setShowJourney('rice')}>
                <PlayCircle size={18} />
                {L('Paddy to rice', 'धान से चावल')}
              </button>
            </div>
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

      </main>
    </>
  );
};

export default Products;
