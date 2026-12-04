import React, { useEffect, useRef, useState } from 'react';
import { Wheat, Droplets } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import OrderModal from '../../../components/OrderModal';
import attaImg from '../img/atta.jpg';
import riceImg from '../img/rice.jpg';
import './tarazu/tarazu.css';

// Same ids, pack names and colours as the product cards, so the order form behaves identically.
const PACKS = ['1 Kg Pack', '5 Kg Pack', '10 Kg Pack', '25 Kg Bulk'];
const PRODUCTS = {
  atta: { id: 'atta', nameKey: 'products.atta', color: 'golden', icon: <Wheat size={40} /> },
  rice: { id: 'rice', nameKey: 'products.rice', color: 'cream', icon: <Droplets size={40} /> },
};

// The brass balance ("tarazu"): pick a weight, watch atta or rice being weighed, order that pack.
// The drawing code is loaded only when the section is about to scroll into view.
const GrainBalance = () => {
  const { t, language } = useLanguage();
  const sectionRef = useRef(null);
  const animRef = useRef(null);
  const langRef = useRef(language);
  const [order, setOrder] = useState(null);

  langRef.current = language;

  useEffect(() => {
    const el = sectionRef.current;
    let cancelled = false;
    let io = null;

    const start = () => {
      import('./tarazu/tarazuAnim.js')
        .then(({ mount }) => {
          if (cancelled || animRef.current) return;
          animRef.current = mount(el, {
            lang: langRef.current,
            titleId: 'hm-balance-title',
            images: { atta: attaImg, rice: riceImg },
            onOrder: (product, kg) => setOrder({ product, kg }),
          });
        })
        .catch(() => {}); // if the chunk can't load, the page simply has no balance
    };

    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          io.disconnect();
          start();
        }
      }, { rootMargin: '900px 0px' });
      io.observe(el);
    } else {
      start();
    }

    return () => {
      cancelled = true;
      if (io) io.disconnect();
      if (animRef.current) animRef.current.destroy();
      animRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (animRef.current) animRef.current.setLang(language);
  }, [language]);

  const product = order && PRODUCTS[order.product];

  return (
    <>
      <section ref={sectionRef} className="sg-section" id="weigh" aria-labelledby="hm-balance-title" />

      {product && (
        <OrderModal
          key={`${product.id}-${order.kg || 0}`}
          isOpen
          onClose={() => setOrder(null)}
          product={{
            id: product.id,
            name: t(product.nameKey),
            packaging: PACKS,
            defaultPack: PACKS.find((p) => p.startsWith(`${order.kg} `)),
            color: product.color,
            icon: product.icon,
          }}
        />
      )}
    </>
  );
};

export default GrainBalance;
