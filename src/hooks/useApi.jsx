/**
 * Custom React Hooks for API Integration
 *
 * These hooks provide a clean interface for components to interact
 * with the API services, handling loading states and errors.
 */

import { useState, useCallback } from 'react';
import { ApiError } from '../services/api';

/**
 * Generic hook for API calls with loading and error states
 *
 * @param {Function} apiFunction - The API function to call
 * @returns {Object} - { data, loading, error, execute, reset }
 *
 * Usage:
 * const { data, loading, error, execute } = useApi(contactApi.submit);
 * execute(formData);
 */
export function useApi(apiFunction) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError(null);

      try {
        const result = await apiFunction(...args);
        setData(result);
        return result;
      } catch (err) {
        const apiError =
          err instanceof ApiError
            ? err
            : new ApiError(err.message || 'An unexpected error occurred', 0);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [apiFunction]
  );

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return { data, loading, error, execute, reset };
}

/**
 * Hook for contact form submission
 *
 * Usage:
 * const { submit, loading, success, error } = useContactForm();
 * submit({ name, email, message });
 */
export function useContactForm() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  const submit = useCallback(async (formData) => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // Simulate API call for now - replace with actual API when backend is ready
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // When backend is ready:
      // await contactApi.submit(formData);

      setSuccess(true);
      return true;
    } catch (err) {
      setError(err.message || 'Failed to submit form. Please try again.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setLoading(false);
    setSuccess(false);
    setError(null);
  }, []);

  return { submit, loading, success, error, reset };
}

/**
 * Hook for product data fetching
 *
 * Usage:
 * const { products, loading, error, refetch } = useProducts();
 * const { products, loading } = useProducts('atta'); // By category
 */
export function useProducts(category = null) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // For now, return static data - replace with API call when backend is ready
      const staticProducts = [
        {
          id: 'rice',
          name: 'Premium Rice',
          category: 'rice',
          price: 80,
          unit: 'kg',
          inStock: true,
        },
        {
          id: 'atta',
          name: 'Premium Chakki Atta',
          category: 'atta',
          price: 55,
          unit: 'kg',
          inStock: true,
        },
        {
          id: 'gram-dal',
          name: 'Gram Dal',
          category: 'dal',
          price: 130,
          unit: 'kg',
          inStock: true,
        },
        {
          id: 'besan',
          name: 'Fresh Besan',
          category: 'besan',
          price: 90,
          unit: 'kg',
          inStock: true,
        },
      ];

      // Filter by category if provided
      const filteredProducts = category
        ? staticProducts.filter((p) => p.category === category)
        : staticProducts;

      // When backend is ready:
      // const data = category
      //   ? await productsApi.getByCategory(category)
      //   : await productsApi.getAll();

      setProducts(filteredProducts);
    } catch (err) {
      setError(err.message || 'Failed to fetch products');
    } finally {
      setLoading(false);
    }
  }, [category]);

  // Auto-fetch on mount - uncomment when needed
  // useEffect(() => {
  //   fetchProducts();
  // }, [fetchProducts]);

  return { products, loading, error, refetch: fetchProducts };
}

/**
 * Hook for checking service area availability
 *
 * Usage:
 * const { check, available, loading } = useServiceArea();
 * check('461775');
 */
export function useServiceArea() {
  const [available, setAvailable] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [areaInfo, setAreaInfo] = useState(null);

  const check = useCallback(async (pincode) => {
    setLoading(true);
    setError(null);

    try {
      // Static service areas for now - Bainganiya hub with pan-MP delivery
      const serviceAreas = {
        '461771': { city: 'Bainganiya', deliveryDays: 1, available: true },
        '461001': { city: 'Madhya Pradesh', deliveryDays: 2, available: true },
      };

      // When backend is ready:
      // const result = await serviceAreasApi.checkPincode(pincode);

      const result = serviceAreas[pincode];

      if (result) {
        setAvailable(true);
        setAreaInfo(result);
      } else {
        setAvailable(false);
        setAreaInfo(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to check service area');
      setAvailable(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setAvailable(null);
    setAreaInfo(null);
    setError(null);
  }, []);

  return { check, available, areaInfo, loading, error, reset };
}

export default {
  useApi,
  useContactForm,
  useProducts,
  useServiceArea,
};
