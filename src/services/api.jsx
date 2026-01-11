/**
 * API Service Module for Madhu Grains Website
 *
 * This module provides a centralized API client for communicating with
 * the FastAPI backend. All API endpoints are defined here for easy management.
 *
 * FUTURE FASTAPI INTEGRATION:
 * When you set up the FastAPI backend, update the API_BASE_URL in the
 * environment variables and ensure CORS is properly configured on the backend.
 */

// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api/v1';

// Default headers for API requests
const defaultHeaders = {
  'Content-Type': 'application/json',
};

/**
 * Generic API request handler with error handling
 * @param {string} endpoint - API endpoint path
 * @param {object} options - Fetch options
 * @returns {Promise<any>} - Response data
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(
        errorData.message || `HTTP error! status: ${response.status}`,
        response.status,
        errorData
      );
    }

    // Handle empty responses
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    }

    return response;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    // Network or other errors
    throw new ApiError(
      'Network error. Please check your connection and try again.',
      0,
      { originalError: error.message }
    );
  }
}

/**
 * Custom API Error class
 */
class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// ============================================
// API Service Methods
// ============================================

/**
 * Contact Form API
 */
export const contactApi = {
  /**
   * Submit contact form
   * @param {object} formData - Contact form data
   * @returns {Promise<object>} - Response with success message
   */
  submit: async (formData) => {
    return apiRequest('/contact', {
      method: 'POST',
      body: JSON.stringify(formData),
    });
  },

  /**
   * Submit wholesale inquiry
   * @param {object} inquiryData - Wholesale inquiry data
   * @returns {Promise<object>} - Response with inquiry reference
   */
  submitWholesaleInquiry: async (inquiryData) => {
    return apiRequest('/contact/wholesale', {
      method: 'POST',
      body: JSON.stringify(inquiryData),
    });
  },
};

/**
 * Products API
 */
export const productsApi = {
  /**
   * Get all products
   * @returns {Promise<array>} - List of all products
   */
  getAll: async () => {
    return apiRequest('/products');
  },

  /**
   * Get product by ID
   * @param {string} productId - Product ID
   * @returns {Promise<object>} - Product details
   */
  getById: async (productId) => {
    return apiRequest(`/products/${productId}`);
  },

  /**
   * Get products by category
   * @param {string} category - Category slug (atta, rice, dal, besan)
   * @returns {Promise<array>} - Products in category
   */
  getByCategory: async (category) => {
    return apiRequest(`/products/category/${category}`);
  },

  /**
   * Check product availability
   * @param {string} productId - Product ID
   * @param {string} pincode - Delivery pincode
   * @returns {Promise<object>} - Availability status
   */
  checkAvailability: async (productId, pincode) => {
    return apiRequest(`/products/${productId}/availability?pincode=${pincode}`);
  },
};

/**
 * Orders API (for future e-commerce integration)
 */
export const ordersApi = {
  /**
   * Create new order inquiry
   * @param {object} orderData - Order details
   * @returns {Promise<object>} - Order confirmation
   */
  createInquiry: async (orderData) => {
    return apiRequest('/orders/inquiry', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  },

  /**
   * Get order status by reference number
   * @param {string} orderRef - Order reference number
   * @returns {Promise<object>} - Order status
   */
  getStatus: async (orderRef) => {
    return apiRequest(`/orders/${orderRef}/status`);
  },

  /**
   * Request quote for bulk order
   * @param {object} quoteRequest - Quote request details
   * @returns {Promise<object>} - Quote response
   */
  requestQuote: async (quoteRequest) => {
    return apiRequest('/orders/quote', {
      method: 'POST',
      body: JSON.stringify(quoteRequest),
    });
  },
};

/**
 * Service Areas API
 */
export const serviceAreasApi = {
  /**
   * Get all service areas
   * @returns {Promise<array>} - List of service areas
   */
  getAll: async () => {
    return apiRequest('/service-areas');
  },

  /**
   * Check if delivery is available at pincode
   * @param {string} pincode - Delivery pincode
   * @returns {Promise<object>} - Delivery availability
   */
  checkPincode: async (pincode) => {
    return apiRequest(`/service-areas/check?pincode=${pincode}`);
  },
};

/**
 * Newsletter API
 */
export const newsletterApi = {
  /**
   * Subscribe to newsletter
   * @param {string} email - Email address
   * @returns {Promise<object>} - Subscription confirmation
   */
  subscribe: async (email) => {
    return apiRequest('/newsletter/subscribe', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  /**
   * Unsubscribe from newsletter
   * @param {string} token - Unsubscribe token
   * @returns {Promise<object>} - Unsubscription confirmation
   */
  unsubscribe: async (token) => {
    return apiRequest(`/newsletter/unsubscribe?token=${token}`, {
      method: 'POST',
    });
  },
};

/**
 * Testimonials API
 */
export const testimonialsApi = {
  /**
   * Get approved testimonials
   * @param {number} limit - Number of testimonials to fetch
   * @returns {Promise<array>} - List of testimonials
   */
  getApproved: async (limit = 10) => {
    return apiRequest(`/testimonials?limit=${limit}&status=approved`);
  },

  /**
   * Submit new testimonial
   * @param {object} testimonialData - Testimonial data
   * @returns {Promise<object>} - Submission confirmation
   */
  submit: async (testimonialData) => {
    return apiRequest('/testimonials', {
      method: 'POST',
      body: JSON.stringify(testimonialData),
    });
  },
};

// Export all APIs as default
export default {
  contact: contactApi,
  products: productsApi,
  orders: ordersApi,
  serviceAreas: serviceAreasApi,
  newsletter: newsletterApi,
  testimonials: testimonialsApi,
};

// Export ApiError for error handling
export { ApiError };
