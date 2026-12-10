import React, { useState } from 'react';
import { Wheat, Disc, Package, MessageCircle, LayoutGrid } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import ProductCard from './ProductCard';
import { CATEGORIES, SHOP_PRODUCTS, shopProduct } from './catalog';
import './shop.css';

const TAB_IMAGE = {
  flour: () => shopProduct('atta')?.image,
  rice: () => shopProduct('rice')?.image,
  dal: () => shopProduct('gram-dal')?.image,
};

const TRUST = [
  { icon: Wheat, en: ['From our own farm', 'Bainganiya, Narmadapuram (MP)'], hi: ['हमारे अपने खेत से', 'बैंगनिया, नर्मदापुरम (म.प्र.)'] },
  { icon: Disc, en: ['Stone chakki atta', 'Ground in small batches'], hi: ['पत्थर की चक्की का आटा', 'छोटे-छोटे बैच में पिसाई'] },
  { icon: Package, en: ['500 g to 25 kg', 'For homes, shops, dhabas and mess'], hi: ['500 ग्राम से 25 किलो', 'घर, दुकान, ढाबे और मेस के लिए'] },
  { icon: MessageCircle, en: ['Order your way', 'Here, on WhatsApp or by phone'], hi: ['जैसे चाहें ऑर्डर करें', 'यहीं, WhatsApp पर या फ़ोन से'] },
];

// Category tabs + product cards (+ a short strip of facts). Used on the home page and the Products page.
const ShopGrid = ({ showTrust = true }) => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const [cat, setCat] = useState('all');

  const list = cat === 'all' || cat === 'bulk' ? SHOP_PRODUCTS : SHOP_PRODUCTS.filter((p) => p.category === cat);

  return (
    <div className="shop">
      <div className="shop-tabs" role="tablist" aria-label={lang === 'hi' ? 'सामान की श्रेणी' : 'Product categories'}>
        {CATEGORIES.map((c) => {
          const img = TAB_IMAGE[c.key]?.();
          return (
            <button
              key={c.key}
              type="button"
              role="tab"
              aria-selected={cat === c.key}
              className={`shop-tab${cat === c.key ? ' is-on' : ''}`}
              onClick={() => setCat(c.key)}
            >
              {img ? (
                <img src={img} alt="" width="34" height="34" loading="lazy" />
              ) : (
                <span className="shop-tab-dot" aria-hidden="true">
                  {c.key === 'bulk' ? <Package size={17} /> : <LayoutGrid size={17} />}
                </span>
              )}
              {c[lang]}
            </button>
          );
        })}
      </div>

      <div className="shop-grid">
        {list.map((p) => (
          <ProductCard key={`${p.id}-${cat === 'bulk' ? 'bulk' : 'std'}`} product={p} startPack={cat === 'bulk' ? '25 Kg Bulk' : undefined} />
        ))}
      </div>

      {showTrust && (
        <div className="shop-trust">
          {TRUST.map(({ icon: Icon, ...t }) => (
            <div key={t.en[0]} className="shop-trust-item">
              <Icon size={26} aria-hidden="true" />
              <div>
                <strong>{t[lang][0]}</strong>
                <span>{t[lang][1]}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ShopGrid;
