import React, { useState } from 'react';
import { User, Phone, Wheat } from 'lucide-react';

const LeadCaptureForm = ({ onSubmit, language, isMandatory = false }) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    interest: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.name && formData.phone) {
      setIsSubmitting(true);
      // Only include email if it's not empty
      const submitData = {
        name: formData.name,
        phone: formData.phone,
        interest: formData.interest || null
      };
      // Only add email if it has a value
      if (formData.email && formData.email.trim()) {
        submitData.email = formData.email;
      }
      await onSubmit(submitData);
      setIsSubmitting(false);
    }
  };

  const isHindi = language === 'hi';

  return (
    <div className="lead-capture-form">
      <div className="lead-capture-header">
        <Wheat size={18} color="var(--color-golden-wheat)" />
        <div>
          <h5>
            {isHindi
              ? (isMandatory ? 'जारी रखने के लिए जानकारी भरें' : 'व्यक्तिगत सहायता के लिए')
              : (isMandatory ? 'Fill details to continue' : 'Get personalized assistance')}
          </h5>
          {isMandatory && (
            <p className="lead-capture-mandatory-text">
              {isHindi
                ? 'आगे बढ़ने के लिए यह आवश्यक है'
                : 'Required to proceed with chat'}
            </p>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="name"
          placeholder={isHindi ? 'आपका नाम *' : 'Your Name *'}
          value={formData.name}
          onChange={handleChange}
          required
          autoComplete="name"
        />

        <input
          type="tel"
          name="phone"
          placeholder={isHindi ? 'फोन नंबर *' : 'Phone Number *'}
          value={formData.phone}
          onChange={handleChange}
          required
          autoComplete="tel"
          pattern="[0-9]{10}"
          title={isHindi ? '10 अंकों का मोबाइल नंबर' : '10-digit mobile number'}
        />

        <select
          name="interest"
          value={formData.interest}
          onChange={handleChange}
        >
          <option value="">
            {isHindi ? 'किस उत्पाद में रुचि है...' : 'Interested In...'}
          </option>
          <option value="atta">
            {isHindi ? 'प्रीमियम चक्की आटा' : 'Premium Chakki Atta'}
          </option>
          <option value="rice">
            {isHindi ? 'प्रीमियम चावल' : 'Premium Rice'}
          </option>
          <option value="gram-dal">
            {isHindi ? 'चना दाल' : 'Gram Dal'}
          </option>
          <option value="besan">
            {isHindi ? 'ताज़ा बेसन' : 'Fresh Besan'}
          </option>
          <option value="daliya">
            {isHindi ? 'प्रीमियम दलिया' : 'Premium Daliya'}
          </option>
          <option value="all">
            {isHindi ? 'सभी उत्पाद' : 'All Products'}
          </option>
          <option value="bulk">
            {isHindi ? 'थोक ऑर्डर' : 'Bulk/Wholesale Order'}
          </option>
        </select>

        <div className="lead-capture-actions">
          <button
            type="submit"
            className="lead-capture-submit"
            disabled={!formData.name || !formData.phone || isSubmitting}
            style={{ flex: 1 }}
          >
            {isSubmitting
              ? (isHindi ? 'भेज रहे हैं...' : 'Sending...')
              : (isHindi ? 'जारी रखें' : 'Continue')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default LeadCaptureForm;
