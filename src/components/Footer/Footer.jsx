import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Instagram,
  Facebook,
  Youtube,
  ArrowRight,
  Wheat,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './Footer.css';

const Footer = () => {
  const { t, language } = useLanguage();
  const currentYear = new Date().getFullYear();
  // The home page ends with its own call-back form, so the CTA band would repeat it.
  const showCta = useLocation().pathname !== '/';

  const quickLinks = [
    { path: '/', label: t('footer.home') },
    { path: '/about', label: t('footer.aboutUs') },
    { path: '/products', label: t('footer.ourProducts') },
    { path: '/our-difference', label: language === 'hi' ? 'हमारी खासियत' : 'Our Difference' },
    { path: '/atta-calculator', label: language === 'hi' ? 'आटा कैलकुलेटर' : 'Atta Calculator' },
    { path: '/philosophy', label: t('footer.ourPhilosophy') },
    { path: '/contact', label: t('footer.contactUs') },
    { path: '/wholesale', label: language === 'hi' ? 'थोक / होलसेल' : 'Wholesale & Bulk' },
    { path: '/blog/', label: language === 'hi' ? 'ब्लॉग' : 'Blog' },
    { path: '/faq', label: language === 'hi' ? 'सवाल-जवाब' : 'FAQ' },
    { path: '/privacy-policy', label: language === 'hi' ? 'प्राइवेसी पॉलिसी' : 'Privacy Policy' },
  ];

  const products = [
    { label: t('footer.premiumRice'), path: '/long-grain-rice' },
    { label: t('footer.premiumAtta'), path: '/chakki-atta' },
    { label: t('footer.gramDal'), path: '/chana-dal' },
    { label: t('footer.freshBesan'), path: '/besan' },
    { label: t('products.daliya'), path: '/daliya' },
  ];

  return (
    <footer className="footer">
      {/* Footer Top - CTA Section */}
      {showCta && (
      <div className="footer-cta">
        <div className="container">
          <div className="footer-cta-content">
            <div className="footer-cta-text">
              <h3>{t('footer.ctaTitle')}</h3>
              <p>{t('footer.ctaDescription')}</p>
            </div>
            <div className="footer-cta-actions">
              <Link to="/contact" className="btn btn-secondary">
                {t('footer.getInTouch')}
                <ArrowRight size={18} />
              </Link>
              <a
                href="https://wa.me/917489254540?text=Hi%20Madhu%20Grains%2C%20I%20am%20interested%20in%20your%20products"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-light"
              >
                {t('footer.whatsappUs')}
              </a>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Footer Main */}
      <div className="footer-main">
        <div className="container">
          <div className="footer-grid">
            {/* Company Info */}
            <div className="footer-column footer-about">
              <div className="footer-logo">
                <div className="footer-logo-icon">
                  <img
                    src="/images/logo.webp"
                    alt="Madhu Grains Logo"
                  />
                </div>
              </div>
              <p className="footer-description">
                {t('footer.description')}
              </p>
              <div className="footer-social">
                <a
                  href="https://instagram.com/madhugrains"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                  aria-label="Follow us on Instagram"
                >
                  <Instagram size={20} />
                </a>
                <a
                  href="https://facebook.com/madhugrains"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                  aria-label="Follow us on Facebook"
                >
                  <Facebook size={20} />
                </a>
                <a
                  href="https://youtube.com/@madhugrains"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                  aria-label="Subscribe to our YouTube channel"
                >
                  <Youtube size={20} />
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div className="footer-column">
              <h4 className="footer-heading">{t('footer.quickLinks')}</h4>
              <ul className="footer-links">
                {quickLinks.map((link) => (
                  <li key={link.path}>
                    <Link to={link.path} className="footer-link">
                      <ArrowRight size={14} />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Products */}
            <div className="footer-column">
              <h4 className="footer-heading">{t('footer.ourProducts')}</h4>
              <ul className="footer-links">
                {products.map((product) => (
                  <li key={product.label}>
                    <Link to={product.path} className="footer-link">
                      <ArrowRight size={14} />
                      {product.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Info */}
            <div className="footer-column">
              <h4 className="footer-heading">{t('footer.contactUs')}</h4>
              <ul className="footer-contact">
                <li>
                  <MapPin size={18} />
                  <span>
                    Bainganiya, Madhya Pradesh
                    <br />
                    India - 461771
                  </span>
                </li>
                <li>
                  <Phone size={18} />
                  <a href="tel:+917489254540">+91 74892 54540</a>
                </li>
                <li>
                  <Mail size={18} />
                  <a href="mailto:amitpatelgurjar07@gmail.com">amitpatelgurjar07@gmail.com</a>
                </li>
                <li>
                  <Clock size={18} />
                  <span>{t('footer.workingHours')}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Bottom */}
      <div className="footer-bottom">
        <div className="container">
          <div className="footer-bottom-content">
            <p className="footer-tagline">
              <Wheat size={16} />
              {t('footer.bottomTagline')}
            </p>
            <p className="footer-copyright">
              &copy; {currentYear} {t('footer.copyright').replace(/^©\s*\d{4}\s*/, '')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
