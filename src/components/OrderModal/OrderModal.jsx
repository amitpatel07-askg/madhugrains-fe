import React, { useState } from 'react';
import { X, Package, User, Mail, Phone, MapPin, FileText, CheckCircle, Loader } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './OrderModal.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const OrderModal = ({ isOpen, onClose, product }) => {
  const { t } = useLanguage();
  const [step, setStep] = useState(1); // 1: form, 2: success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    packaging_size: product?.packaging?.[0] || '1 Kg Pack',
    quantity: 1,
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    customer_address: '',
    customer_city: '',
    customer_pincode: '',
    notes: ''
  });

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

    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product_id: product.id,
          product_name: product.name,
          ...formData
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to place order');
      }

      setStep(2);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setFormData({
      packaging_size: product?.packaging?.[0] || '1 Kg Pack',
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
              {error && (
                <div className="order-error">
                  <span>{error}</span>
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
                    <label><Mail size={14} /> {t('order.email')}</label>
                    <input
                      type="email"
                      name="customer_email"
                      value={formData.customer_email}
                      onChange={handleChange}
                      placeholder={t('order.emailPlaceholder')}
                      required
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
