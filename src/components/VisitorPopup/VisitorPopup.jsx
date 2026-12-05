import React, { useState, useEffect, useRef } from 'react';
import { X, User, Phone, Mail, CheckCircle, Loader, FileText } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import popupImage from '../../assets/images/popupimage.jpg';
import { apiPost, whatsappLink } from '../../lib/api';
import './VisitorPopup.css';

// Configuration for popup trigger
const SCROLL_THRESHOLD = 40; // Show after scrolling 40% of page
const MIN_TIME_ON_PAGE = 15000; // Minimum 15 seconds on page
const MAX_WAIT_TIME = 45000; // Maximum wait time before showing anyway (45 seconds)

const VisitorPopup = () => {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [showMiniIcon, setShowMiniIcon] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [step, setStep] = useState(1); // 1: form, 2: success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    interest: ''
  });

  const hasTriggeredRef = useRef(false);
  const startTimeRef = useRef(Date.now());
  const scrollReachedRef = useRef(false);

  useEffect(() => {
    // Check if form was already submitted
    const formAlreadySubmitted = sessionStorage.getItem('visitorFormSubmitted');
    if (formAlreadySubmitted) {
      setFormSubmitted(true);
      return;
    }

    // Check if popup was dismissed without submitting - show mini icon
    const popupDismissed = sessionStorage.getItem('visitorPopupDismissed');
    if (popupDismissed) {
      setShowMiniIcon(true);
      return;
    }

    // Check if popup was already shown in this session
    const popupShown = sessionStorage.getItem('visitorPopupShown');

    if (popupShown || hasTriggeredRef.current) {
      return;
    }

    // Wait for language popup to be dismissed first
    const checkLanguagePopup = () => {
      const languagePopupShown = sessionStorage.getItem('languagePopupShown');
      return languagePopupShown === 'true';
    };

    const showPopup = () => {
      if (!hasTriggeredRef.current && checkLanguagePopup()) {
        hasTriggeredRef.current = true;
        setIsOpen(true);
      }
    };

    // Check scroll position
    const handleScroll = () => {
      if (hasTriggeredRef.current) return;

      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollPercent = (window.scrollY / scrollHeight) * 100;

      if (scrollPercent >= SCROLL_THRESHOLD) {
        scrollReachedRef.current = true;

        // Check if minimum time has passed
        const timeSpent = Date.now() - startTimeRef.current;
        if (timeSpent >= MIN_TIME_ON_PAGE && checkLanguagePopup()) {
          showPopup();
        }
      }
    };

    // Check time periodically
    const timeCheckInterval = setInterval(() => {
      if (hasTriggeredRef.current) {
        clearInterval(timeCheckInterval);
        return;
      }

      const timeSpent = Date.now() - startTimeRef.current;

      // If scroll threshold reached and time threshold met
      if (scrollReachedRef.current && timeSpent >= MIN_TIME_ON_PAGE && checkLanguagePopup()) {
        showPopup();
        clearInterval(timeCheckInterval);
      }
    }, 1000);

    // Maximum wait time fallback - show popup after MAX_WAIT_TIME regardless
    const maxWaitTimer = setTimeout(() => {
      if (!hasTriggeredRef.current && checkLanguagePopup()) {
        showPopup();
      }
    }, MAX_WAIT_TIME);

    // Add scroll listener
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearInterval(timeCheckInterval);
      clearTimeout(maxWaitTimer);
    };
  }, []);

  const handleClose = () => {
    // Start closing animation
    setIsClosing(true);

    // After animation completes, hide popup and show mini icon
    setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      setShowMiniIcon(true);
      sessionStorage.setItem('visitorPopupShown', 'true');
      sessionStorage.setItem('visitorPopupDismissed', 'true');
    }, 300);
  };

  const handleMiniIconClick = () => {
    setShowMiniIcon(false);
    setIsOpen(true);
    setStep(1);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await apiPost('/visitors', {
        ...formData,
        source_page: window.location.pathname,
        website: e.target.elements.website?.value || '',
      });

      setStep(2);
      setFormSubmitted(true);
      sessionStorage.setItem('visitorPopupShown', 'true');
      sessionStorage.setItem('visitorFormSubmitted', 'true');
      // Remove dismissed flag since form is now submitted
      sessionStorage.removeItem('visitorPopupDismissed');

      // Auto close after 3 seconds
      setTimeout(() => {
        setIsClosing(true);
        setTimeout(() => {
          setIsOpen(false);
          setIsClosing(false);
          setShowMiniIcon(false);
        }, 300);
      }, 3000);
    } catch (err) {
      setError(err.status === 400 ? err.message : t('visitor.errorMessage'));
      setOffline(err.status !== 400);
    } finally {
      setLoading(false);
    }
  };

  // Don't show mini icon if form was submitted
  if (formSubmitted) return null;

  return (
    <>
      {/* Mini Icon - Shows when popup is dismissed without filling */}
      {showMiniIcon && !isOpen && (
        <button
          className="visitor-mini-icon"
          onClick={handleMiniIconClick}
          title={t('visitor.title')}
        >
          <FileText size={18} />
          <span className="visitor-mini-icon-pulse"></span>
        </button>
      )}

      {/* Main Popup */}
      {isOpen && (
        <div className={`visitor-popup-overlay ${isClosing ? 'visitor-popup-closing' : ''}`}>
          <div className={`visitor-popup ${isClosing ? 'visitor-popup-exit' : ''}`}>
            <button className="visitor-popup-close" onClick={handleClose}>
              <X size={20} />
            </button>

            {step === 1 ? (
              <>
                {/* Header Banner Image */}
                <div className="visitor-popup-banner">
                  <img
                    src={popupImage}
                    alt="Madhu Grains - grain from our family farm"
                  />
                </div>

                <form onSubmit={handleSubmit} className="visitor-popup-form">
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
                  {error && (
                    <div className="visitor-error">
                      {error}
                      {offline && (
                        <>
                          {' '}
                          <a
                            href={whatsappLink(`Hi Madhu Grains, I'm ${formData.name || ''} (${formData.phone || ''}). ${formData.interest || 'I am interested in your products.'}`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="form-error-link"
                          >
                            WhatsApp
                          </a>
                        </>
                      )}
                    </div>
                  )}

                  <div className="visitor-form-group">
                    <label>
                      <User size={14} />
                      {t('visitor.name')}
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder={t('visitor.namePlaceholder')}
                      required
                    />
                  </div>

                  <div className="visitor-form-group">
                    <label>
                      <Phone size={14} />
                      {t('visitor.phone')}
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder={t('visitor.phonePlaceholder')}
                      required
                    />
                  </div>

                  <div className="visitor-form-group">
                    <label>
                      <Mail size={14} />
                      {t('visitor.email')}
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder={t('visitor.emailPlaceholder')}
                    />
                  </div>

                  <div className="visitor-form-group">
                    <label>{t('visitor.interest')}</label>
                    <select
                      name="interest"
                      value={formData.interest}
                      onChange={handleChange}
                    >
                      <option value="">{t('visitor.selectProduct')}</option>
                      <option value="rice">{t('products.rice')}</option>
                      <option value="atta">{t('products.atta')}</option>
                      <option value="gram-dal">{t('products.gramDal')}</option>
                      <option value="besan">{t('products.besan')}</option>
                      <option value="daliya">{t('products.daliya')}</option>
                      <option value="all">{t('visitor.allProducts')}</option>
                    </select>
                  </div>

                  <button type="submit" className="visitor-submit-btn" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader className="spin" size={18} />
                        {t('visitor.submitting')}
                      </>
                    ) : (
                      t('visitor.submit')
                    )}
                  </button>

                  <p className="visitor-skip" onClick={handleClose}>
                    {t('visitor.skip')}
                  </p>
                </form>
              </>
            ) : (
              <div className="visitor-success">
                <div className="visitor-success-icon">
                  <CheckCircle size={48} />
                </div>
                <h2>{t('visitor.thankYou')}</h2>
                <p>{t('visitor.successMessage')}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default VisitorPopup;
