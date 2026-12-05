import React, { useState, useEffect } from 'react';
import { X, Package, User, Mail, Phone, MapPin, FileText, CheckCircle, Loader } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiPost, whatsappLink } from '../../lib/api';
import './OrderModal.css';

const OrderModal = ({ isOpen, onClose, product }) => {
  const { t, language } = useLanguage();
  const [step, setStep] = useState(1); // 1: form, 2: success
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    packaging_size: product?.defaultPack || product?.packaging?.[0] || '1 Kg Pack',
    quantity: 1,
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    customer_address: '',
    customer_city: '',
    customer_pincode: '',
    notes: ''
  });

  // Start each product on its own first pack size (Dal/Besan/Daliya start at 500 g, Atta/Rice at 1 kg),
  // or on the pack the visitor has already picked (product.defaultPack, from the balance on the home page).
  useEffect(() => {
    if (product) setFormData(prev => ({ ...prev, packaging_size: product.defaultPack || product.packaging?.[0] || '1 Kg Pack' }));
  }, [product]);

  if (!isOpen || !product) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setOffline(false);

    try {
      await apiPost('/orders', {
        product_id: product.id,
        product_name: product.name,
        ...formData,
        source_page: window.location.pathname,
        website: e.target.elements.website?.value || '',
      });
      setStep(2);
    } catch (err) {
      if (err.status === 400) setError(err.message);
      else {
        // Server asleep/unreachable: offer WhatsApp with the order details filled in, so the order isn't lost.
        setOffline(true);
        setError(language === 'hi'
          ? 'अभी ऑर्डर भेजा नहीं जा सका। नीचे WhatsApp बटन से यही ऑर्डर भेज दीजिए।'
          : "We couldn't send your order just now. Please send the same order on WhatsApp below.");
      }
    } finally {
      setLoading(false);
    }
  };

  const whatsappOrder = whatsappLink([
    'Hi Madhu Grains, I want to order:',
    `${product.name} – ${formData.packaging_size} × ${formData.quantity}`,
    formData.customer_name && `Name: ${formData.customer_name}`,
    formData.customer_phone && `Phone: ${formData.customer_phone}`,
    [formData.customer_address, formData.customer_city, formData.customer_pincode].filter(Boolean).join(', '),
    formData.notes,
  ].filter(Boolean).join('\n'));

  const handleClose = () => {
    setStep(1);
    setFormData({
      packaging_size: product?.defaultPack || product?.packaging?.[0] || '1 Kg Pack',
      quantity: 1,
      customer_name: '',
      customer_email: '',
      customer_phone: '',
      customer_address: '',
      customer_city: '',
      customer_pincode: '',
      notes: ''
    });
    setError('');
    setOffline(false);
    onClose();
  };

  return (
    <div className="order-modal-overlay" onClick={handleClose}>
      <div className="order-modal" onClick={(e) => e.stopPropagation()}>
        <button className="order-modal-close" onClick={handleClose}>
          <X size={24} />
        </button>

        {step === 1 ? (
          <>
            <div className="order-modal-header">
              <div className="order-product-preview">
                <div className={`order-product-icon product-icon-${product.color}`}>
                  {product.icon}
                </div>
                <div>
                  <h2>{t('order.title')}</h2>
                  <p className="order-product-name">{product.name}</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="order-form">
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
              {error && (
                <div className="order-error">
                  <span>{error}</span>
                  {offline && (
                    <a href={whatsappOrder} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp order-whatsapp-fallback">
                      {language === 'hi' ? 'WhatsApp पर ऑर्डर भेजें' : 'Send order on WhatsApp'}
                    </a>
                  )}
                </div>
              )}

              <div className="order-form-section">
                <h4><Package size={18} /> {t('order.productDetails')}</h4>
                <div className="order-form-row">
                  <div className="order-form-group">
                    <label>{t('order.packagingSize')}</label>
                    <select
                      name="packaging_size"
                      value={formData.packaging_size}
                      onChange={handleChange}
                      required
                    >
                      {product.packaging?.map((size, i) => (
                        <option key={i} value={size}>{size}</option>
                      ))}
                    </select>
                  </div>
                  <div className="order-form-group">
                    <label>{t('order.quantity')}</label>
                    <input
                      type="number"
                      name="quantity"
                      value={formData.quantity}
                      onChange={handleChange}
                      min="1"
                      max="100"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="order-form-section">
                <h4><User size={18} /> {t('order.yourDetails')}</h4>
                <div className="order-form-group">
                  <label><User size={14} /> {t('order.fullName')}</label>
                  <input
                    type="text"
                    name="customer_name"
                    value={formData.customer_name}
                    onChange={handleChange}
                    placeholder={t('order.fullNamePlaceholder')}
                    required
                  />
                </div>
                <div className="order-form-row">
                  <div className="order-form-group">
                    <label><Mail size={14} /> {t('order.email')} <span className="order-optional">({language === 'hi' ? 'वैकल्पिक' : 'optional'})</span></label>
                    <input
                      type="email"
                      name="customer_email"
                      value={formData.customer_email}
                      onChange={handleChange}
                      placeholder={t('order.emailPlaceholder')}
                    />
                  </div>
                  <div className="order-form-group">
                    <label><Phone size={14} /> {t('order.phone')}</label>
                    <input
                      type="tel"
                      name="customer_phone"
                      value={formData.customer_phone}
                      onChange={handleChange}
                      placeholder={t('order.phonePlaceholder')}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="order-form-section">
                <h4><MapPin size={18} /> {t('order.deliveryAddress')}</h4>
                <div className="order-form-group">
                  <label>{t('order.address')}</label>
                  <textarea
                    name="customer_address"
                    value={formData.customer_address}
                    onChange={handleChange}
                    placeholder={t('order.addressPlaceholder')}
                    rows="2"
                  />
                </div>
                <div className="order-form-row">
                  <div className="order-form-group">
                    <label>{t('order.city')}</label>
                    <input
                      type="text"
                      name="customer_city"
                      value={formData.customer_city}
                      onChange={handleChange}
                      placeholder={t('order.cityPlaceholder')}
                    />
                  </div>
                  <div className="order-form-group">
                    <label>{t('order.pincode')}</label>
                    <input
                      type="text"
                      name="customer_pincode"
                      value={formData.customer_pincode}
                      onChange={handleChange}
                      placeholder={t('order.pincodePlaceholder')}
                    />
                  </div>
                </div>
              </div>

              <div className="order-form-section">
                <h4><FileText size={18} /> {t('order.additionalNotes')}</h4>
                <div className="order-form-group">
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    placeholder={t('order.notesPlaceholder')}
                    rows="2"
                  />
                </div>
              </div>

              <button type="submit" className="order-submit-btn" disabled={loading}>
                {loading ? (
                  <>
                    <Loader className="spin" size={18} />
                    {t('order.processing')}
                  </>
                ) : (
                  <>
                    <Package size={18} />
                    {t('order.placeOrder')}
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          <div className="order-success">
            <div className="order-success-icon">
              <CheckCircle size={64} />
            </div>
            <h2>{t('order.successTitle')}</h2>
            <p>{t('order.successMessage')}</p>
            <div className="order-success-details">
              <p><strong>{t('order.product')}:</strong> {product.name}</p>
              <p><strong>{t('order.size')}:</strong> {formData.packaging_size}</p>
              <p><strong>{t('order.qty')}:</strong> {formData.quantity}</p>
            </div>
            <button className="order-done-btn" onClick={handleClose}>
              {t('order.done')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderModal;
