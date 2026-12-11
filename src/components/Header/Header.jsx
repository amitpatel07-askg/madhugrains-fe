import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Phone, Languages, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../shop/CartContext';
import '../../shop/cart.css';
import './Header.css';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const { language, toggleLanguage, t } = useLanguage();
  const cart = useCart();
  const cartRef = useRef(null);

  // Give the order-list button a little bump whenever something is added.
  useEffect(() => {
    const el = cartRef.current;
    if (!el || !cart.lastAdded) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }, [cart.lastAdded]);

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location]);

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMenuOpen]);

  // Philosophy is linked from the footer only: with "Our Difference" added there is no room for it up here.
  const navLinks = [
    { path: '/', label: t('nav.home') },
    { path: '/about', label: t('nav.about') },
    { path: '/products', label: t('nav.products') },
    { path: '/our-difference', label: language === 'hi' ? 'हमारी खासियत' : 'Our Difference' },
    { path: '/wholesale', label: language === 'hi' ? 'थोक' : 'Wholesale' },
    { path: '/blog/', label: language === 'hi' ? 'ब्लॉग' : 'Blog' },
    { path: '/contact', label: t('nav.contact') },
  ];

  return (
    <header className={`header ${isScrolled ? 'header-scrolled' : ''}`}>
      <div className="header-container">
        {/* Logo */}
        <Link to="/" className="header-logo">
          <div className="logo-icon">
            <img
              src="/images/logo.webp"
              alt="Madhu Grains Logo"
            />
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="header-nav">
          <ul className="nav-list">
            {navLinks.map((link) => (
              <li key={link.path} className="nav-item">
                <NavLink
                  to={link.path}
                  className={({ isActive }) =>
                    `nav-link ${isActive ? 'nav-link-active' : ''}`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Header Actions */}
        <div className="header-actions">
          {/* Language Toggle */}
          <button
            className="language-toggle"
            onClick={toggleLanguage}
            aria-label={language === 'en' ? 'Switch to Hindi' : 'Switch to English'}
          >
            <Languages size={18} />
            <span>{language === 'en' ? 'हिंदी' : 'EN'}</span>
          </button>
          <a href="tel:+917489254540" className="header-phone">
            <Phone size={18} />
            <span>+91 74892 54540</span>
          </a>
          <Link to="/contact" className="btn btn-primary btn-sm header-cta">
            {language === 'en' ? 'Get Quote' : 'कोटेशन'}
          </Link>
        </div>

        {/* Order list */}
        <button
          type="button"
          ref={cartRef}
          className="header-cart"
          onClick={() => cart.setOpen(true)}
          aria-label={`${language === 'hi' ? 'ऑर्डर लिस्ट' : 'Order list'}${cart.count ? ` (${cart.count})` : ''}`}
        >
          <ShoppingBag size={20} />
          {cart.count > 0 && <span className="header-cart-badge">{cart.count > 99 ? '99+' : cart.count}</span>}
        </button>

        {/* Mobile Menu Toggle */}
        <button
          className="mobile-menu-toggle"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Navigation */}
      <div className={`mobile-nav ${isMenuOpen ? 'mobile-nav-open' : ''}`}>
        <nav className="mobile-nav-content">
          <ul className="mobile-nav-list">
            {navLinks.map((link) => (
              <li key={link.path} className="mobile-nav-item">
                <NavLink
                  to={link.path}
                  className={({ isActive }) =>
                    `mobile-nav-link ${isActive ? 'mobile-nav-link-active' : ''}`
                  }
                  onClick={() => setIsMenuOpen(false)}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="mobile-nav-actions">
            {/* Mobile Language Toggle */}
            <button
              className="language-toggle mobile-language-toggle"
              onClick={toggleLanguage}
            >
              <Languages size={20} />
              <span>{language === 'en' ? 'हिंदी में देखें' : 'View in English'}</span>
            </button>
            <a href="tel:+917489254540" className="mobile-phone">
              <Phone size={20} />
              <span>+91 74892 54540</span>
            </a>
            <Link
              to="/contact"
              className="btn btn-primary mobile-cta"
              onClick={() => setIsMenuOpen(false)}
            >
              {language === 'en' ? 'Get Quote' : 'कोटेशन'}
            </Link>
          </div>
        </nav>
      </div>

      {/* Mobile Overlay */}
      {isMenuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Floating Language Toggle for Mobile */}
      <button
        className="floating-language-toggle"
        onClick={toggleLanguage}
        aria-label={language === 'en' ? 'Switch to Hindi' : 'Switch to English'}
      >
        <Languages size={20} />
        <span>{language === 'en' ? 'हिं' : 'EN'}</span>
      </button>
    </header>
  );
};

export default Header;
