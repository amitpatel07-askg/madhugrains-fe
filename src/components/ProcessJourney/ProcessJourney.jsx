import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sprout,
  Sun,
  CloudRain,
  Wheat,
  Tractor,
  Truck,
  Factory,
  Sparkles,
  Package,
  Home,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './ProcessJourney.css';

const ProcessJourney = ({ productType = 'wheat' }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [videoError, setVideoError] = useState({});
  const intervalRef = useRef(null);
  const videoRef = useRef(null);
  const { t } = useLanguage();

  // Define process steps based on product type
  const getProcessSteps = (type) => {
    const baseSteps = {
      wheat: [
        {
          id: 1,
          icon: <Sprout size={40} />,
          title: t('journey.step1Title'),
          subtitle: t('journey.step1Subtitle'),
          description: t('journey.step1Desc'),
          animation: 'sprout',
          color: '#4CAF50',
          video: '/videos/seed-sowing.mp4',
        },
        {
          id: 2,
          icon: <Sun size={40} />,
          title: t('journey.step2Title'),
          subtitle: t('journey.step2Subtitle'),
          description: t('journey.step2Desc'),
          animation: 'sun',
          color: '#FFC107',
          video: '/videos/growing.mp4',
        },
        {
          id: 3,
          icon: <Wheat size={40} />,
          title: t('journey.step3Title'),
          subtitle: t('journey.step3Subtitle'),
          description: t('journey.step3Desc'),
          animation: 'wheat',
          color: '#D4A84B',
          video: '/videos/harvest.mp4',
        },
        {
          id: 4,
          icon: <Tractor size={40} />,
          title: t('journey.step4Title'),
          subtitle: t('journey.step4Subtitle'),
          description: t('journey.step4Desc'),
          animation: 'tractor',
          color: '#8BC34A',
          video: '/videos/harvesting.mp4',
        },
        {
          id: 5,
          icon: <Truck size={40} />,
          title: t('journey.step5Title'),
          subtitle: t('journey.step5Subtitle'),
          description: t('journey.step5Desc'),
          animation: 'truck',
          color: '#795548',
          video: '/videos/transport.mp4',
        },
        {
          id: 6,
          icon: <Factory size={40} />,
          title: t('journey.step6Title'),
          subtitle: t('journey.step6Subtitle'),
          description: t('journey.step6Desc'),
          animation: 'factory',
          color: '#607D8B',
          video: '/videos/cleaning.mp4',
        },
        {
          id: 7,
          icon: <Sparkles size={40} />,
          title: t('journey.step7Title'),
          subtitle: t('journey.step7Subtitle'),
          description: t('journey.step7Desc'),
          animation: 'sparkles',
          color: '#FF9800',
          video: '/videos/grinding.mp4',
        },
        {
          id: 8,
          icon: <Package size={40} />,
          title: t('journey.step8Title'),
          subtitle: t('journey.step8Subtitle'),
          description: t('journey.step8Desc'),
          animation: 'package',
          color: '#9C27B0',
          video: '/videos/packaging.mp4',
        },
        {
          id: 9,
          icon: <Home size={40} />,
          title: t('journey.step9Title'),
          subtitle: t('journey.step9Subtitle'),
          description: t('journey.step9Desc'),
          animation: 'home',
          color: '#2E5B2E',
          video: '/videos/delivery.mp4',
        },
      ],
      rice: [
        {
          id: 1,
          icon: <CloudRain size={40} />,
          title: 'Paddy Plantation',
          subtitle: 'The Beginning',
          description: 'Rice saplings are planted in flooded paddy fields during the monsoon season.',
          animation: 'sprout',
          color: '#4CAF50',
        },
        {
          id: 2,
          icon: <Sun size={40} />,
          title: 'Growing Season',
          subtitle: 'Nature\'s Care',
          description: 'With abundant water and sunshine, the rice plants mature over 3-4 months.',
          animation: 'sun',
          color: '#FFC107',
        },
        {
          id: 3,
          icon: <Wheat size={40} />,
          title: 'Golden Paddy',
          subtitle: 'Ready to Harvest',
          description: 'The paddy turns golden brown, signaling it\'s ready for harvest.',
          animation: 'wheat',
          color: '#D4A84B',
        },
        {
          id: 4,
          icon: <Tractor size={40} />,
          title: 'Harvesting',
          subtitle: 'Farm Collection',
          description: 'Paddy is carefully harvested and dried naturally under the sun.',
          animation: 'tractor',
          color: '#8BC34A',
        },
        {
          id: 5,
          icon: <Truck size={40} />,
          title: 'To Processing Unit',
          subtitle: 'Safe Transport',
          description: 'Dried paddy is transported to our rice mill for processing.',
          animation: 'truck',
          color: '#795548',
        },
        {
          id: 6,
          icon: <Factory size={40} />,
          title: 'De-husking & Milling',
          subtitle: 'Quality Processing',
          description: 'Paddy is de-husked and milled to produce clean, polished rice.',
          animation: 'factory',
          color: '#607D8B',
        },
        {
          id: 7,
          icon: <Sparkles size={40} />,
          title: 'Grading & Sorting',
          subtitle: 'Premium Selection',
          description: 'Rice is graded by size and quality, removing broken grains.',
          animation: 'sparkles',
          color: '#FF9800',
        },
        {
          id: 8,
          icon: <Package size={40} />,
          title: 'Fresh Packaging',
          subtitle: 'Sealed Quality',
          description: 'Premium rice is packed in moisture-proof bags to maintain freshness.',
          animation: 'package',
          color: '#9C27B0',
        },
        {
          id: 9,
          icon: <Home size={40} />,
          title: 'To Your Kitchen',
          subtitle: 'Farm to Home',
          description: 'Fresh, aromatic rice delivered to your doorstep for perfect biryanis!',
          animation: 'home',
          color: '#2E5B2E',
        },
      ],
    };

    return baseSteps[type] || baseSteps.wheat;
  };

  const steps = getProcessSteps(productType);

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentStep((prev) => (prev + 1) % steps.length);
      }, 4000); // Change step every 4 seconds
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPlaying, steps.length]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const goToStep = (index) => {
    setCurrentStep(index);
    setIsPlaying(false);
  };

  const currentStepData = steps[currentStep];

  return (
    <section className="process-journey-section">
      <div className="process-journey-container">
        {/* Header */}
        <div className="process-journey-header">
          <span className="process-journey-subtitle">{t('journey.ourJourney')}</span>
          <h2 className="process-journey-title">
            {t('journey.title1')} <span className="text-golden">{t('journey.title2')}</span> {t('journey.title3')} <span className="text-green">{t('journey.title4')}</span>
          </h2>
          <p className="process-journey-description">
            {t('journey.description')}
          </p>
        </div>

        {/* Main Animation Area */}
        <div className="process-main-display">
          {/* Video/Animation Container */}
          <div className="process-animation-container">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, scale: 0.8, rotateY: -90 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                exit={{ opacity: 0, scale: 0.8, rotateY: 90 }}
                transition={{ duration: 0.6, ease: 'easeInOut' }}
                className="process-step-display"
                style={{ '--step-color': currentStepData.color }}
              >
                {/* Animated Background Elements */}
                <div className="process-bg-animation">
                  <div className="floating-particle particle-1"></div>
                  <div className="floating-particle particle-2"></div>
                  <div className="floating-particle particle-3"></div>
                  <div className="floating-particle particle-4"></div>
                </div>

                {/* Icon Animation */}
                <motion.div
                  className="process-icon-wrapper"
                  animate={{
                    y: [0, -10, 0],
                    rotate: currentStepData.animation === 'tractor' ? [0, 0, 0] : [0, 5, -5, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                >
                  <div
                    className="process-icon-circle"
                    style={{ backgroundColor: currentStepData.color }}
                  >
                    {currentStepData.icon}
                  </div>
                </motion.div>

                {/* Step Info */}
                <motion.div
                  className="process-step-info"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <span className="process-step-number">Step {currentStepData.id} of {steps.length}</span>
                  <h3 className="process-step-title">{currentStepData.title}</h3>
                  <span className="process-step-subtitle">{currentStepData.subtitle}</span>
                  <p className="process-step-description">{currentStepData.description}</p>
                </motion.div>

                {/* Video Display */}
                <div className="video-display-area">
                  {currentStepData.video && !videoError[currentStep] ? (
                    <div className="video-container">
                      <video
                        ref={videoRef}
                        key={currentStepData.video}
                        autoPlay
                        loop
                        muted={isMuted}
                        playsInline
                        onError={() => setVideoError(prev => ({ ...prev, [currentStep]: true }))}
                        className="process-video"
                      >
                        <source src={currentStepData.video} type="video/mp4" />
                      </video>
                      <button
                        className="video-mute-btn"
                        onClick={() => setIsMuted(!isMuted)}
                        aria-label={isMuted ? 'Unmute' : 'Mute'}
                      >
                        {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                      </button>
                    </div>
                  ) : (
                    <div className="video-placeholder-box">
                      <Play size={32} />
                      <span>{t('journey.videoComingSoon')}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Control Bar */}
          <div className="process-controls">
            <button
              className="process-play-btn"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            </button>
          </div>
        </div>

        {/* Timeline Navigation */}
        <div className="process-timeline">
          <div className="timeline-track">
            <motion.div
              className="timeline-progress"
              animate={{
                width: `${((currentStep + 1) / steps.length) * 100}%`,
              }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <div className="timeline-steps">
            {steps.map((step, index) => (
              <button
                key={step.id}
                className={`timeline-step ${index === currentStep ? 'active' : ''} ${
                  index < currentStep ? 'completed' : ''
                }`}
                onClick={() => goToStep(index)}
                style={{ '--step-color': step.color }}
              >
                <div className="timeline-step-icon">{step.icon}</div>
                <span className="timeline-step-label">{step.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="process-stats">
          <div className="process-stat">
            <span className="stat-value">100%</span>
            <span className="stat-label">{t('journey.naturalProcess')}</span>
          </div>
          <div className="process-stat">
            <span className="stat-value">0%</span>
            <span className="stat-label">{t('journey.chemicalsAdded')}</span>
          </div>
          <div className="process-stat">
            <span className="stat-value">48hrs</span>
            <span className="stat-label">{t('journey.farmToPack')}</span>
          </div>
          <div className="process-stat">
            <span className="stat-value">24hrs</span>
            <span className="stat-label">{t('journey.deliveryTime')}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProcessJourney;
