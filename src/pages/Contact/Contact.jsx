import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  Instagram,
  Facebook,
  CheckCircle,
  AlertCircle,
  User,
  Building,
  Package,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiPost, whatsappLink } from '../../lib/api';
import './Contact.css';

const Contact = () => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    inquiryType: 'general',
    message: '',
  });

  const [formStatus, setFormStatus] = useState({
    submitted: false,
    error: false,
    loading: false,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormStatus({ submitted: false, error: false, loading: true });

    try {
      await apiPost('/contact', {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        subject: formData.inquiryType,
        message: formData.message,
        source: 'contact',
        source_page: window.location.pathname,
        website: e.target.elements.website?.value || '',
      });
      setFormStatus({ submitted: true, error: false, loading: false });
      setFormData({
        name: '',
        email: '',
        phone: '',
        company: '',
        inquiryType: 'general',
        message: '',
      });
    } catch (error) {
      // 400 = something in the form needs fixing (the server says what); otherwise offer WhatsApp so the message isn't lost.
      setFormStatus({ submitted: false, error: error.status === 400 ? error.message : true, loading: false });
    }
  };

  const whatsappFallback = whatsappLink(
    [
      'Hi Madhu Grains,',
      formData.name && `Name: ${formData.name}`,
      formData.phone && `Phone: ${formData.phone}`,
      formData.company && `Company: ${formData.company}`,
      `Enquiry: ${formData.inquiryType}`,
      formData.message,
    ].filter(Boolean).join('\n')
  );

  const contactInfo = [
    {
      icon: <Phone size={24} />,
      title: t('contactPage.phone'),
      details: ['+91 74892 54540'],
      action: 'tel:+917489254540',
      actionText: t('contactPage.callNow'),
    },
    {
      icon: <Mail size={24} />,
      title: t('contactPage.email'),
      details: ['amitpatelgurjar07@gmail.com'],
      action: 'mailto:amitpatelgurjar07@gmail.com',
      actionText: t('contactPage.sendEmail'),
    },
    {
      icon: <MapPin size={24} />,
      title: t('contactPage.location'),
      details: ['Bainganiya, Madhya Pradesh', 'India - 461771'],
      action: 'https://maps.google.com/?q=Q7QR+W63,+Baigniya,+Bainganiya,+Madhya+Pradesh+461771',
      actionText: t('contactPage.getDirections'),
    },
    {
      icon: <Clock size={24} />,
      title: t('contactPage.businessHours'),
      details: [t('contactPage.mondayToSaturday'), t('contactPage.sundayClosed')],
      action: null,
      actionText: null,
    },
  ];

  const inquiryTypes = [
    { value: 'general', label: t('contactPage.generalInquiry') },
    { value: 'retail', label: t('contactPage.retailOrder') },
    { value: 'wholesale', label: t('contactPage.wholesaleOrder') },
    { value: 'distributor', label: t('contactPage.becomeDistributor') },
    { value: 'feedback', label: t('contactPage.feedback') },
    { value: 'other', label: t('contactPage.other') },
  ];

  return (
    <>
      <Helmet>
        <title>Contact Madhu Grains | Order Atta, Rice, Besan, Dal & Daliya | Wholesale Inquiries</title>
        <meta
          name="description"
          content="Contact Madhu Grains for retail orders, wholesale inquiries, or bulk purchase of Atta, Rice, Besan, Dal & Daliya. Call +91 74892 54540 or WhatsApp us. Fast delivery across India!"
        />
        <meta
          name="keywords"
          content="contact madhu grains, buy atta wholesale, buy rice wholesale, besan supplier contact, dal distributor, daliya bulk order, grain wholesale india, flour supplier contact, order grains online"
        />
        <link rel="canonical" href="https://madhugrains.com/contact" />

        {/* Open Graph */}
        <meta property="og:title" content="Contact Madhu Grains | Order Premium Grains" />
        <meta property="og:description" content="Contact us for retail orders, wholesale inquiries, or bulk purchase of Atta, Rice, Besan, Dal & Daliya." />
        <meta property="og:url" content="https://madhugrains.com/contact" />
        <meta property="og:type" content="website" />

        {/* Twitter */}
        <meta name="twitter:title" content="Contact Madhu Grains | Order Premium Grains" />
        <meta name="twitter:description" content="Contact us for retail orders, wholesale inquiries, or bulk purchase of premium grains." />
      </Helmet>

      <main className="contact-page">
        {/* Hero Section */}
        <section className="contact-hero">
          <div className="container">
            <div className="contact-hero-content">
              <span className="section-subtitle">{t('contactPage.heroSubtitle')}</span>
              <h1 className="contact-hero-title">
                {t('contactPage.heroTitle1')} <span className="text-golden">{t('contactPage.heroTitle2')}</span>
              </h1>
              <p className="contact-hero-description">
                {t('contactPage.heroDescription')}
              </p>
            </div>
          </div>
          <div className="contact-hero-pattern"></div>
        </section>

        {/* Contact Section */}
        <section className="contact-main section">
          <div className="container">
            <div className="contact-grid">
              {/* Contact Form */}
              <div className="contact-form-wrapper">
                <div className="contact-form-card">
                  <h2>{t('contactPage.formTitle')}</h2>
                  <p>{t('contactPage.formDescription')}</p>

                  {formStatus.submitted ? (
                    <div className="form-success">
                      <CheckCircle size={48} />
                      <h3>{t('contactPage.thankYou')}</h3>
                      <p>
                        {t('contactPage.messageSent')}
                      </p>
                      <button
                        className="btn btn-primary"
                        onClick={() =>
                          setFormStatus({ submitted: false, error: false, loading: false })
                        }
                      >
                        {t('contactPage.sendAnother')}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="contact-form">
                      {/* Hidden from people; spam bots fill it in and get ignored. */}
                      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
                      {formStatus.error && (
                        <div className="form-error">
                          <AlertCircle size={20} />
                          <span>
                            {typeof formStatus.error === 'string' ? formStatus.error : t('contactPage.errorMessage')}
                            {formStatus.error === true && (
                              <>
                                {' '}
                                <a href={whatsappFallback} target="_blank" rel="noopener noreferrer" className="form-error-link">
                                  {t('contactPage.chatOnWhatsapp')}
                                </a>
                              </>
                            )}
                          </span>
                        </div>
                      )}

                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="name">
                            <User size={16} />
                            {t('contactPage.fullName')}
                          </label>
                          <input
                            type="text"
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder={t('contactPage.namePlaceholder')}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label htmlFor="phone">
                            <Phone size={16} />
                            {t('contactPage.phoneNumber')}
                          </label>
                          <input
                            type="tel"
                            id="phone"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder={t('contactPage.phonePlaceholder')}
                            required
                          />
                        </div>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="email">
                            <Mail size={16} />
                            {t('contactPage.emailAddress')}
                          </label>
                          <input
                            type="email"
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder={t('contactPage.emailPlaceholder')}
                          />
                        </div>

                        <div className="form-group">
                          <label htmlFor="company">
                            <Building size={16} />
                            {t('contactPage.companyOptional')}
                          </label>
                          <input
                            type="text"
                            id="company"
                            name="company"
                            value={formData.company}
                            onChange={handleChange}
                            placeholder={t('contactPage.companyPlaceholder')}
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label htmlFor="inquiryType">
                          <Package size={16} />
                          {t('contactPage.inquiryType')}
                        </label>
                        <select
                          id="inquiryType"
                          name="inquiryType"
                          value={formData.inquiryType}
                          onChange={handleChange}
                        >
                          {inquiryTypes.map((type) => (
                            <option key={type.value} value={type.value}>
                              {type.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group">
                        <label htmlFor="message">
                          <MessageCircle size={16} />
                          {t('contactPage.yourMessage')}
                        </label>
                        <textarea
                          id="message"
                          name="message"
                          value={formData.message}
                          onChange={handleChange}
                          placeholder={t('contactPage.messagePlaceholder')}
                          rows={5}
                          required
                        ></textarea>
                      </div>

                      <button
                        type="submit"
                        className="btn btn-primary btn-lg submit-btn"
                        disabled={formStatus.loading}
                      >
                        {formStatus.loading ? (
                          <>
                            <span className="loading-spinner"></span>
                            {t('contactPage.sending')}
                          </>
                        ) : (
                          <>
                            <Send size={18} />
                            {t('contactPage.sendMessage')}
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Contact Info */}
              <div className="contact-info-wrapper">
                <div className="contact-info-cards">
                  {contactInfo.map((info, index) => (
                    <div key={index} className="contact-info-card">
                      <div className="info-icon">{info.icon}</div>
                      <div className="info-content">
                        <h3>{info.title}</h3>
                        {info.details.map((detail, i) => (
                          <p key={i}>{detail}</p>
                        ))}
                        {info.action && (
                          <a
                            href={info.action}
                            className="info-action"
                            target={info.action.startsWith('http') ? '_blank' : undefined}
                            rel={info.action.startsWith('http') ? 'noopener noreferrer' : undefined}
                          >
                            {info.actionText}
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* WhatsApp CTA */}
                <div className="whatsapp-cta">
                  <div className="whatsapp-content">
                    <h3>{t('contactPage.whatsappTitle')}</h3>
                    <p>{t('contactPage.whatsappDesc')}</p>
                  </div>
                  <a
                    href="https://wa.me/917489254540?text=Hi%20Madhu%20Grains%2C%20I%20have%20a%20query%20about%20your%20products"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                    </svg>
                    {t('contactPage.chatOnWhatsapp')}
                  </a>
                </div>

                {/* Social Links */}
                <div className="social-connect">
                  <h3>{t('contactPage.followUs')}</h3>
                  <div className="social-links">
                    <a
                      href="https://instagram.com/madhugrains"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-link"
                      aria-label="Instagram"
                    >
                      <Instagram size={24} />
                    </a>
                    <a
                      href="https://facebook.com/madhugrains"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-link"
                      aria-label="Facebook"
                    >
                      <Facebook size={24} />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Map Section */}
        <section className="contact-map">
          <div className="map-container">
            {/* Replace with actual Google Maps embed or keep as placeholder */}
            <div className="map-placeholder">
              <MapPin size={48} />
              <h3>{t('contactPage.ourLocation')}</h3>
              <p>Bainganiya, Madhya Pradesh 461771</p>
              <a
                href="https://maps.google.com/?q=Q7QR+W63,+Baigniya,+Bainganiya,+Madhya+Pradesh+461771"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
              >
                {t('contactPage.openInMaps')}
              </a>
            </div>
          </div>
        </section>
      </main>
    </>
  );
};

export default Contact;
