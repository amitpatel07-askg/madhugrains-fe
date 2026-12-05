import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import './ProductMarquee.css';

// A slim gold-on-green strip of product names that scrolls slowly (static if the visitor prefers reduced motion).
const ProductMarquee = () => {
  const { t } = useLanguage();
  const items = t('home.marquee');
  const list = Array.isArray(items) ? items : [];

  return (
    <div className="hm-marquee" aria-hidden="true">
      <div className="hm-marquee-track">
        {[0, 1].map((copy) => (
          <ul key={copy} className="hm-marquee-list">
            {list.map((item) => (
              <li key={`${copy}-${item}`}>
                <span className="hm-marquee-star">✦</span>
                {item}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
};

export default ProductMarquee;
