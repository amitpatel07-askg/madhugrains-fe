import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Wheat, Droplets, CircleDot, Cookie, Package, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import OrderModal from '../../../components/OrderModal';
import attaImg from '../img/atta.jpg';
import riceImg from '../img/rice.jpg';
import dalImg from '../img/gram-dal.jpg';
import besanImg from '../img/besan.jpg';
import daliyaImg from '../img/daliya.jpg';
import './ProductCategories.css';

const PACKS_1KG = ['1 Kg Pack', '5 Kg Pack', '10 Kg Pack', '25 Kg Bulk'];
const PACKS_500G = ['500g Pack', '1 Kg Pack', '5 Kg Pack', '25 Kg Bulk'];

const ProductCategories = () => {
  const { t } = useLanguage();
  const [orderProduct, setOrderProduct] = useState(null);

  // Same ids, names, packs and colours as the Products page, so the order form behaves identically.
  const products = [
    {
      id: 'atta', key: 'atta', nameKey: 'products.atta', image: attaImg, color: 'golden',
      icon: <Wheat size={40} />, packaging: PACKS_1KG, packs: t('home.packs1kg'),
    },
    {
      id: 'rice', key: 'rice', nameKey: 'products.rice', image: riceImg, color: 'cream',
      icon: <Droplets size={40} />, packaging: PACKS_1KG, packs: t('home.packs1kg'),
    },
    {
      id: 'gram-dal', key: 'gramDal', nameKey: 'products.gramDal', image: dalImg, color: 'yellow',
      icon: <CircleDot size={40} />, packaging: PACKS_500G, packs: t('home.packs500g'),
    },
    {
      id: 'besan', key: 'besan', nameKey: 'products.besan', image: besanImg, color: 'brown',
      icon: <Cookie size={40} />, packaging: PACKS_500G, packs: t('home.packs500g'),
    },
    {
      id: 'daliya', key: 'daliya', nameKey: 'products.daliya', image: daliyaImg, color: 'golden',
      icon: <Wheat size={40} />, packaging: PACKS_500G, packs: t('home.packs500g'),
    },
  ].map((p) => ({
    ...p,
    title: t(`productCategories.${p.key}Title`),
    subtitle: t(`productCategories.${p.key}Subtitle`),
    description: t(`productCategories.${p.key}Desc`),
    features: [1, 2, 3].map((n) => t(`productCategories.${p.key}Feature${n}`)),
  }));

  const openOrder = (p) => setOrderProduct({
    id: p.id,
    name: t(p.nameKey),
    packaging: p.packaging,
    color: p.color,
    icon: p.icon,
  });

  return (
    <section className="hm-section hm-products" id="our-products">
      <div className="container">
        <header className="hm-head reveal">
          <span className="hm-eyebrow">{t('productCategories.sectionSubtitle')}</span>
          <h2 className="hm-title">{t('productCategories.sectionTitle')}</h2>
          <p className="hm-lead">{t('productCategories.sectionDescription')}</p>
        </header>

        <div className="hm-prod-grid reveal">
          {products.map((p, i) => {
            const featured = i === 0;
            return (
              <article
                key={p.id}
                className={`hm-prod${featured ? ' hm-prod--feature' : ''}`}
              >
                <Link to={`/products#${p.id}`} className="hm-prod-media" aria-label={p.title}>
                  <img src={p.image} alt={p.title} loading="lazy" width="720" height="562" />
                  {featured && <span className="hm-prod-badge">{t('home.signature')}</span>}
                </Link>

                <div className="hm-prod-body">
                  <span className="hm-prod-sub">{p.subtitle}</span>
                  <h3 className="hm-prod-title">
                    <Link to={`/products#${p.id}`}>{p.title}</Link>
                  </h3>
                  {featured && <p className="hm-prod-desc">{p.description}</p>}

                  <ul className="hm-prod-feats">
                    {p.features.map((f) => <li key={f}>{f}</li>)}
                  </ul>

                  <p className="hm-prod-packs">
                    <Package size={15} />
                    {p.packs}
                  </p>

                  <div className="hm-prod-actions">
                    <button type="button" className="btn btn-primary btn-sm hm-prod-order" onClick={() => openOrder(p)}>
                      <ShoppingBag size={16} />
                      {t('home.order')}
                    </button>
                    <Link to={`/products#${p.id}`} className="hm-link hm-prod-details">
                      {t('home.details')}
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="hm-center">
          <Link to="/products" className="btn btn-outline btn-lg hm-pill">
            {t('productCategories.viewAllProducts')}
            <ArrowRight size={20} />
          </Link>
        </div>
      </div>

      {/* Mounted per product so the pack-size field starts at that product's first pack */}
      {orderProduct && (
        <OrderModal key={orderProduct.id} isOpen onClose={() => setOrderProduct(null)} product={orderProduct} />
      )}
    </section>
  );
};

export default ProductCategories;
