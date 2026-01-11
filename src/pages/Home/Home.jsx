import React from 'react';
import { Helmet } from 'react-helmet-async';
import HeroSection from './sections/HeroSection';
import AboutPreview from './sections/AboutPreview';
import FarmToHomePromise from './sections/FarmToHomePromise';
import ProductCategories from './sections/ProductCategories';
import WhyChooseUs from './sections/WhyChooseUs';
import VideoSection from './sections/VideoSection';
import Testimonials from './sections/Testimonials';
import './Home.css';

const Home = () => {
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

      <main className="home-page">
        <HeroSection />
        <AboutPreview />
        <FarmToHomePromise />
        <ProductCategories />
        <WhyChooseUs />
        <VideoSection />
        <Testimonials />
      </main>
    </>
  );
};

export default Home;
