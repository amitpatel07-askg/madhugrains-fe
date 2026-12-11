import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import poster from '../img/video-poster.webp';
import './VideoSection.css';

const VideoSection = () => {
  const { t } = useLanguage();
  // The 2 MB video is fetched only when the visitor scrolls near it, not as the page opens.
  const frameRef = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = frameRef.current;
    if (!el || !('IntersectionObserver' in window)) { setNear(true); return undefined; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); }
    }, { rootMargin: '400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const features = [1, 2, 3].map((n) => ({
    title: t(`videoSection.feature${n}Title`),
    desc: t(`videoSection.feature${n}Desc`),
  }));

  return (
    <section className="hm-section hm-video">
      <div className="container hm-video-grid">
        <div className="hm-video-copy reveal">
          <header className="hm-head hm-head--left">
            <span className="hm-eyebrow">{t('videoSection.sectionSubtitle')}</span>
            <h2 className="hm-title">{t('videoSection.sectionTitle')}</h2>
            <p className="hm-lead">{t('videoSection.sectionDescription')}</p>
          </header>

          <ol className="hm-video-points">
            {features.map((f, i) => (
              <li key={f.title}>
                <span className="hm-video-num">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <strong>{f.title}</strong>
                  <small>{f.desc}</small>
                </span>
              </li>
            ))}
          </ol>

          <Link to="/philosophy" className="hm-link">
            {t('home.videoCta')}
            <ArrowRight size={18} />
          </Link>
        </div>

        <div ref={frameRef} className="hm-video-frame reveal" style={{ '--d': '0.1s' }}>
          <video
            src={near ? '/videos/product-intro.mp4' : undefined}
            poster={poster}
            controls
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="Madhu Grains chakki atta – short product video"
          />
        </div>
      </div>
    </section>
  );
};

export default VideoSection;
