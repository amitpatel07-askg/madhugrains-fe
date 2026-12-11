import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import ShopGrid from '../../../shop/ShopGrid';

// Home page shop: pick a pack size, see the price (or "ask today's rate") and add it to the order list.
const ShopSection = () => {
  const { t } = useLanguage();
  return (
    <section className="hm-section hm-products" id="our-products">
      <div className="container">
        <header className="hm-head reveal">
          <span className="hm-eyebrow">{t('productCategories.sectionSubtitle')}</span>
          <h2 className="hm-title">{t('productCategories.sectionTitle')}</h2>
          <p className="hm-lead">{t('productCategories.sectionDescription')}</p>
        </header>
        <div className="reveal">
          <ShopGrid />
        </div>
        <div className="hm-center">
          <Link to="/products" className="btn btn-outline btn-lg hm-pill">
            {t('productCategories.viewAllProducts')}
            <ArrowRight size={20} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ShopSection;
