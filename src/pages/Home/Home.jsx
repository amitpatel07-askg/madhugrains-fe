import React, { useEffect } from 'react';
import SEO from '../../components/SEO';
import { organizationSchema, websiteSchema, localBusinessSchema } from '../../seo/site';
import { useLanguage } from '../../context/LanguageContext';
import HeroSection from './sections/HeroSection';
import ProductMarquee from './sections/ProductMarquee';
import ChakkiSoop from './sections/ChakkiSoop';
import ShopSection from './sections/ShopSection';
import AboutPreview from './sections/AboutPreview';
import FarmToHomePromise from './sections/FarmToHomePromise';
import HowToOrder from './sections/HowToOrder';
import WhoWeSupply from './sections/WhoWeSupply';
import HomeFaq from './sections/HomeFaq';
import VideoSection from './sections/VideoSection';
import QuoteSection from './sections/QuoteSection';
import BlogStrip from './sections/BlogStrip';
import './Home.css';

// Fades blocks marked .reveal in as they scroll into view (skipped for people who prefer reduced motion).
function useReveal(deps) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.home-page .reveal:not(.is-in)'));
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      }),
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

const Home = () => {
  const { language } = useLanguage();
  useReveal([language]);

  return (
    <>
      <SEO
        title="Chakki Atta, Rice & Chana Dal – Wholesale & Retail | Madhu Grains, Narmadapuram MP"
        description="Stone chakki atta, long grain rice, chana dal, besan and daliya from our family farm in Bainganiya, Narmadapuram (MP). 1 kg to 25 kg packs for homes, kirana shops, hotels and mess. Order on WhatsApp."
        path="/"
        imageAlt="Madhu Grains chakki atta and rice from Bainganiya, Madhya Pradesh"
        jsonLd={[organizationSchema(), websiteSchema(), localBusinessSchema()]}
      />

      <div className="home-page">
        <HeroSection />
        <ProductMarquee />
        <ShopSection />
        <ChakkiSoop />
        <HowToOrder />
        <WhoWeSupply />
        <AboutPreview />
        <FarmToHomePromise />
        <VideoSection />
        <BlogStrip />
        <HomeFaq />
        <QuoteSection />
      </div>
    </>
  );
};

export default Home;
