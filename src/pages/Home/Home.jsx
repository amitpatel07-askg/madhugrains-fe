import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLanguage } from '../../context/LanguageContext';
import HeroSection from './sections/HeroSection';
import ProductMarquee from './sections/ProductMarquee';
import GrainBalance from './sections/GrainBalance';
import ProductCategories from './sections/ProductCategories';
import AboutPreview from './sections/AboutPreview';
import FarmToHomePromise from './sections/FarmToHomePromise';
import WhyChooseUs from './sections/WhyChooseUs';
import VideoSection from './sections/VideoSection';
import QuoteSection from './sections/QuoteSection';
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

  const homeStructuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "Madhu Grains - Premium Atta, Rice, Besan, Dal & Daliya",
    "description": "Buy premium quality Atta, Rice, Besan, Dal & Daliya from Madhu Grains. 100% natural, farm-fresh grains with traditional stone grinding.",
    "url": "https://madhugrains.com/",
    "mainEntity": {
      "@type": "Organization",
      "name": "Madhu Grains",
      "url": "https://madhugrains.com"
    }
  };

  return (
    <>
      <Helmet>
        <title>Madhu Grains | Buy Premium Atta, Rice, Besan, Dal & Daliya Online | Farm Fresh Quality</title>
        <meta
          name="description"
          content="Buy premium quality Atta, Rice, Besan, Chana Dal & Daliya from Madhu Grains. 100% natural, farm-fresh grains with traditional stone grinding. Best wholesale & retail prices. Order online today!"
        />
        <meta
          name="keywords"
          content="atta, wheat flour, chakki atta, rice, basmati rice, besan, gram flour, chana dal, dal, daliya, broken wheat, dalia, premium grains, farm fresh, organic flour, natural grains, buy atta online, buy rice online, buy besan online, buy dal online, buy daliya online, madhu grains, indian grains, wholesale grains"
        />
        <link rel="canonical" href="https://madhugrains.com/" />

        {/* Open Graph */}
        <meta property="og:title" content="Madhu Grains | Premium Atta, Rice, Besan, Dal & Daliya" />
        <meta property="og:description" content="Buy premium quality farm-fresh Atta, Rice, Besan, Dal & Daliya. 100% natural with traditional stone grinding. Best prices!" />
        <meta property="og:url" content="https://madhugrains.com/" />
        <meta property="og:type" content="website" />

        {/* Twitter */}
        <meta name="twitter:title" content="Madhu Grains | Premium Atta, Rice, Besan, Dal & Daliya" />
        <meta name="twitter:description" content="Buy premium quality farm-fresh Atta, Rice, Besan, Dal & Daliya. 100% natural with traditional stone grinding." />

        {/* Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify(homeStructuredData)}
        </script>
      </Helmet>

      <div className="home-page">
        <HeroSection />
        <ProductMarquee />
        <GrainBalance />
        <ProductCategories />
        <AboutPreview />
        <FarmToHomePromise />
        <WhyChooseUs />
        <VideoSection />
        <QuoteSection />
      </div>
    </>
  );
};

export default Home;
