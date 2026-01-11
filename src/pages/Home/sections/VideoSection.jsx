import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import './VideoSection.css';

/**
 * VIDEO SECTION - PLACEHOLDER & SPECIFICATIONS
 *
 * VIDEO SPECIFICATIONS FOR PRODUCTION:
 * =====================================
 *
 * Recommended Video Size:
 * - Resolution: 1920x1080 (Full HD) or 1280x720 (HD)
 * - Aspect Ratio: 16:9
 * - Duration: 45-90 seconds
 * - File Format: MP4 (H.264 codec)
 * - File Size: Optimized under 15MB for web
 *
 * Video Content Guidelines:
 * -------------------------
 * 1. Opening (0-5 sec):
 *    - Sunrise over wheat fields
 *    - Madhu Grains logo animation
 *
 * 2. Farm Footage (5-20 sec):
 *    - Golden wheat fields swaying
 *    - Farmers harvesting crops
 *    - Close-up of fresh grains
 *
 * 3. Processing (20-35 sec):
 *    - Traditional stone grinding
 *    - Clean processing facility
 *    - Quality checking process
 *
 * 4. Products (35-50 sec):
 *    - Atta, Rice, Dal, Besan packaging
 *    - Close-up of product quality
 *
 * 5. Family/Kitchen (50-70 sec):
 *    - Happy family enjoying meal
 *    - Fresh rotis being made
 *    - Traditional Indian kitchen
 *
 * 6. Closing (70-90 sec):
 *    - "From Our Farms to Your Kitchen"
 *    - Madhu Grains logo
 *    - Contact/Website info
 *
 * Audio:
 * ------
 * - Background: Soft instrumental Indian music
 * - Voiceover: Hindi (primary) with Hindi subtitles
 * - Alternative: English voiceover version
 *
 * Voiceover Script (Hindi):
 * "मधु ग्रेन्स - हमारे खेतों से आपकी रसोई तक।
 * शुद्धता, ताज़गी और विश्वास का वादा।
 * बिना किसी रसायन के, पारंपरिक तरीकों से तैयार।
 * आपके परिवार के पोषण के लिए, सीधे किसान से।"
 *
 * AI Video Generation Prompt:
 * ===========================
 * "Create a 60-second promotional video for an Indian grain brand 'Madhu Grains'.
 * Show golden wheat fields in Madhya Pradesh, India during sunset. Include scenes
 * of traditional farming, stone grinding of wheat, clean packaging facility, and
 * a happy Indian family enjoying fresh rotis. Color palette: earthy greens, golden
 * wheat colors. Style: warm, authentic, trustworthy. End with logo animation."
 */

const VideoSection = () => {
  const { t } = useLanguage();

  return (
    <section className="video-section section bg-cream">
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <span className="section-subtitle">{t('videoSection.sectionSubtitle')}</span>
          <h2 className="section-title">{t('videoSection.sectionTitle')}</h2>
          <p className="section-description">
            {t('videoSection.sectionDescription')}
          </p>
        </div>

        {/* Video Container */}
        <div className="video-container">
          <div className="video-wrapper">
            {/* Video Player - Autoplays */}
            <div className="video-player">
              <video
                src="/videos/product-intro.mp4"
                poster="/images/video-thumbnail.jpg"
                controls
                autoPlay
                muted
                loop
                playsInline
                className="actual-video"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          </div>

          {/* Video Features */}
          <div className="video-features">
            <div className="video-feature">
              <span className="feature-number">01</span>
              <div className="feature-content">
                <h4>{t('videoSection.feature1Title')}</h4>
                <p>{t('videoSection.feature1Desc')}</p>
              </div>
            </div>
            <div className="video-feature">
              <span className="feature-number">02</span>
              <div className="feature-content">
                <h4>{t('videoSection.feature2Title')}</h4>
                <p>{t('videoSection.feature2Desc')}</p>
              </div>
            </div>
            <div className="video-feature">
              <span className="feature-number">03</span>
              <div className="feature-content">
                <h4>{t('videoSection.feature3Title')}</h4>
                <p>{t('videoSection.feature3Desc')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default VideoSection;
