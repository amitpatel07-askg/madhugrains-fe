import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useCart } from '../../../shop/CartContext';
import './chakki/chakki.css';

// Same product ids and pack names as the shop cards; the Order button adds the picked pack to the order list.
const PACKS = ['1 Kg Pack', '5 Kg Pack', '10 Kg Pack', '25 Kg Bulk'];

// "चक्की और सूप": a stone mill grinding atta beside a bamboo winnowing fan tossing rice.
// The drawing code is loaded only when the section is about to scroll into view.
const ChakkiSoop = () => {
  const { language } = useLanguage();
  const cart = useCart();
  const sectionRef = useRef(null);
  const animRef = useRef(null);
  const langRef = useRef(language);
  const cartRef = useRef(cart);

  langRef.current = language;
  cartRef.current = cart;

  useEffect(() => {
    const el = sectionRef.current;
    let cancelled = false;
    let io = null;

    const start = () => {
      import('./chakki/chakkiAnim.js')
        .then(({ mount }) => {
          if (cancelled || animRef.current) return;
          animRef.current = mount(el, {
            lang: langRef.current,
            onOrder: (product, kg) => {
              const pack = (kg && PACKS.find((p) => p.startsWith(`${kg} `))) || '5 Kg Pack';
              if (product === 'atta' || product === 'rice') cartRef.current.add(product, pack);
            },
          });
        })
        .catch(() => {}); // if the chunk can't load, the page simply goes on without it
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

  return <section ref={sectionRef} className="hm-chakki" id="chakki-soop" />;
};

export default ChakkiSoop;
