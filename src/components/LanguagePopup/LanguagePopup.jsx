import React, { useState, useEffect, useRef } from 'react';
import { Languages, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './LanguagePopup.css';

const LanguagePopup = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { language, setLanguage } = useLanguage();
  const hasShownRef = useRef(false);

  useEffect(() => {
    // Check if language popup was already shown in this session
    const languagePopupShown = sessionStorage.getItem('languagePopupShown');

    if (languagePopupShown || hasShownRef.current) {
      return;
    }

    // Show language popup immediately when website loads (with small delay for smooth UX)
    const showTimerId = setTimeout(() => {
      if (!hasShownRef.current) {
        hasShownRef.current = true;
        setIsOpen(true);
      }
    }, 500);

    return () => {
      clearTimeout(showTimerId);
    };
  }, []);

  const handleLanguageSelect = (lang) => {
    setLanguage(lang);
    setIsOpen(false);
    sessionStorage.setItem('languagePopupShown', 'true');
    hasShownRef.current = true;
  };

  const handleClose = () => {
    setIsOpen(false);
    sessionStorage.setItem('languagePopupShown', 'true');
    hasShownRef.current = true;
  };

  if (!isOpen) return null;

  return (
    <div className="language-popup-overlay">
      <div className="language-popup">
        <button className="language-popup-close" onClick={handleClose}>
          <X size={20} />
        </button>

        <div className="language-popup-icon">
          <Languages size={32} />
        </div>

        <h3 className="language-popup-title">Choose Your Language</h3>
        <p className="language-popup-subtitle">अपनी भाषा चुनें</p>

        <div className="language-popup-options">
          <button
            className={`language-option ${language === 'en' ? 'language-option-active' : ''}`}
            onClick={() => handleLanguageSelect('en')}
          >
            <span className="language-option-text">English</span>
            <span className="language-option-native">English</span>
          </button>

          <button
            className={`language-option ${language === 'hi' ? 'language-option-active' : ''}`}
            onClick={() => handleLanguageSelect('hi')}
          >
            <span className="language-option-text">Hindi</span>
            <span className="language-option-native">हिंदी</span>
          </button>
        </div>

        <p className="language-popup-note">
          You can change this anytime from the language button
        </p>
      </div>
    </div>
  );
};

export default LanguagePopup;
