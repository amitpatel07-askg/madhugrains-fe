import React, { useState, useEffect } from 'react';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  DollarSign,
  Box,
  Tag,
  AlertCircle,
  Check,
} from 'lucide-react';
import './ProductManagement.css';

const API_URL = 'http://localhost:8000/api/v1';

const ProductManagement = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedProduct, setExpandedProduct] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingSize, setEditingSize] = useState(null);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddSize, setShowAddSize] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Form states
  const [productForm, setProductForm] = useState({
    name: '',
    name_hi: '',
    description: '',
    hsn_code: '',
    category: '',
    unit: 'kg',
    is_active: true,
    sort_order: 0,
  });

  const [sizeForm, setSizeForm] = useState({
    size_label: '',
    size_value: '',
    size_unit: 'kg',
    retail_price: '',
    wholesale_price: '',
    min_wholesale_qty: 10,
    stock_qty: 0,
    is_active: true,
    sort_order: 0,
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/products`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      showMessage('error', 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const fetchProductDetails = async (productId) => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/products/${productId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Error fetching product details:', error);
    }
    return null;
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleExpandProduct = async (productId) => {
    if (expandedProduct?.id === productId) {
      setExpandedProduct(null);
    } else {
      const details = await fetchProductDetails(productId);
      setExpandedProduct(details);
    }
  };

  // Product CRUD
  const handleAddProduct = async () => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(productForm),
      });

      if (response.ok) {
        showMessage('success', 'Product added successfully');
        setShowAddProduct(false);
        resetProductForm();
        fetchProducts();
      } else {
        throw new Error('Failed to add product');
      }
    } catch (error) {
      showMessage('error', 'Failed to add product');
    }
  };

  const handleUpdateProduct = async (productId) => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(productForm),
      });

      if (response.ok) {
        showMessage('success', 'Product updated successfully');
        setEditingProduct(null);
        resetProductForm();
        fetchProducts();
        if (expandedProduct?.id === productId) {
          const details = await fetchProductDetails(productId);
          setExpandedProduct(details);
        }
      } else {
        throw new Error('Failed to update product');
      }
    } catch (error) {
      showMessage('error', 'Failed to update product');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Delete this product and all its sizes?')) return;

    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/products/${productId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        showMessage('success', 'Product deleted');
        if (expandedProduct?.id === productId) {
          setExpandedProduct(null);
        }
        fetchProducts();
      } else {
        throw new Error('Failed to delete product');
      }
    } catch (error) {
      showMessage('error', 'Failed to delete product');
    }
  };

  // Size CRUD
  const handleAddSize = async (productId) => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/products/${productId}/sizes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...sizeForm,
          size_value: parseFloat(sizeForm.size_value),
          retail_price: parseFloat(sizeForm.retail_price),
          wholesale_price: sizeForm.wholesale_price ? parseFloat(sizeForm.wholesale_price) : null,
        }),
      });

      if (response.ok) {
        showMessage('success', 'Size added successfully');
        setShowAddSize(null);
        resetSizeForm();
        const details = await fetchProductDetails(productId);
        setExpandedProduct(details);
        fetchProducts();
      } else {
        throw new Error('Failed to add size');
      }
    } catch (error) {
      showMessage('error', 'Failed to add size');
    }
  };

  const handleUpdateSize = async (sizeId) => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/products/sizes/${sizeId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...sizeForm,
          size_value: parseFloat(sizeForm.size_value),
          retail_price: parseFloat(sizeForm.retail_price),
          wholesale_price: sizeForm.wholesale_price ? parseFloat(sizeForm.wholesale_price) : null,
        }),
      });

      if (response.ok) {
        showMessage('success', 'Price updated successfully');
        setEditingSize(null);
        resetSizeForm();
        if (expandedProduct) {
          const details = await fetchProductDetails(expandedProduct.id);
          setExpandedProduct(details);
        }
        fetchProducts();
      } else {
        throw new Error('Failed to update size');
      }
    } catch (error) {
      showMessage('error', 'Failed to update size');
    }
  };

  const handleDeleteSize = async (sizeId) => {
    if (!window.confirm('Delete this size option?')) return;

    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/products/sizes/${sizeId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        showMessage('success', 'Size deleted');
        if (expandedProduct) {
          const details = await fetchProductDetails(expandedProduct.id);
          setExpandedProduct(details);
        }
        fetchProducts();
      } else {
        throw new Error('Failed to delete size');
      }
    } catch (error) {
      showMessage('error', 'Failed to delete size');
    }
  };

  const resetProductForm = () => {
    setProductForm({
      name: '',
      name_hi: '',
      description: '',
      hsn_code: '',
      category: '',
      unit: 'kg',
      is_active: true,
      sort_order: 0,
    });
  };

  const resetSizeForm = () => {
    setSizeForm({
      size_label: '',
      size_value: '',
      size_unit: 'kg',
      retail_price: '',
      wholesale_price: '',
      min_wholesale_qty: 10,
      stock_qty: 0,
      is_active: true,
      sort_order: 0,
    });
  };

  const startEditProduct = (product) => {
    setEditingProduct(product.id);
    setProductForm({
      name: product.name || '',
      name_hi: product.name_hi || '',
      description: product.description || '',
      hsn_code: product.hsn_code || '',
      category: product.category || '',
      unit: product.unit || 'kg',
      is_active: product.is_active,
      sort_order: product.sort_order || 0,
    });
  };

  const startEditSize = (size) => {
    setEditingSize(size.id);
    setSizeForm({
      size_label: size.size_label || '',
      size_value: size.size_value?.toString() || '',
      size_unit: size.size_unit || 'kg',
      retail_price: size.retail_price?.toString() || '',
      wholesale_price: size.wholesale_price?.toString() || '',
      min_wholesale_qty: size.min_wholesale_qty || 10,
      stock_qty: size.stock_qty || 0,
      is_active: size.is_active,
      sort_order: size.sort_order || 0,
    });
  };

  if (loading) {
    return (
      <div className="pm-loading">
        <RefreshCw className="spin" size={32} />
        <p>Loading Products...</p>
      </div>
    );
  }

  return (
    <div className="product-management">
      {/* Message */}
      {message.text && (
        <div className={`pm-message pm-message-${message.type}`}>
          {message.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          {message.text}
        </div>
      )}

      {/* Header */}
      <div className="pm-header">
        <div className="pm-header-left">
          <h2><Package size={24} /> Product & Pricing</h2>
          <span className="pm-count">{products.length} products</span>
        </div>
        <div className="pm-header-actions">
          <button className="pm-refresh-btn" onClick={fetchProducts}>
            <RefreshCw size={18} />
          </button>
          <button className="pm-add-btn" onClick={() => setShowAddProduct(true)}>
            <Plus size={18} /> Add Product
          </button>
        </div>
      </div>

      {/* Add Product Form */}
      {showAddProduct && (
        <div className="pm-form-card">
          <div className="pm-form-header">
            <h3><Plus size={20} /> Add New Product</h3>
            <button className="pm-close-btn" onClick={() => { setShowAddProduct(false); resetProductForm(); }}>
              <X size={20} />
            </button>
          </div>
          <div className="pm-form-grid">
            <div className="pm-form-group">
              <label>Product Name *</label>
              <input
                type="text"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                placeholder="e.g., Chakki Atta"
              />
            </div>
            <div className="pm-form-group">
              <label>Hindi Name</label>
              <input
                type="text"
                value={productForm.name_hi}
                onChange={(e) => setProductForm({ ...productForm, name_hi: e.target.value })}
                placeholder="e.g., चक्की आटा"
              />
            </div>
            <div className="pm-form-group">
              <label>Category</label>
              <input
                type="text"
                value={productForm.category}
                onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                placeholder="e.g., Flour, Grains, Pulses"
              />
            </div>
            <div className="pm-form-group">
              <label>HSN Code</label>
              <input
                type="text"
                value={productForm.hsn_code}
                onChange={(e) => setProductForm({ ...productForm, hsn_code: e.target.value })}
                placeholder="e.g., 1101"
              />
            </div>
            <div className="pm-form-group">
              <label>Unit</label>
              <select
                value={productForm.unit}
                onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
              >
                <option value="kg">Kilogram (kg)</option>
                <option value="g">Gram (g)</option>
                <option value="l">Liter (l)</option>
                <option value="pcs">Pieces (pcs)</option>
              </select>
            </div>
            <div className="pm-form-group full-width">
              <label>Description</label>
              <textarea
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                placeholder="Product description..."
                rows={2}
              />
            </div>
          </div>
          <div className="pm-form-actions">
            <button className="pm-cancel-btn" onClick={() => { setShowAddProduct(false); resetProductForm(); }}>
              Cancel
            </button>
            <button className="pm-save-btn" onClick={handleAddProduct} disabled={!productForm.name}>
              <Save size={18} /> Add Product
            </button>
          </div>
        </div>
      )}

      {/* Products List */}
      <div className="pm-products-list">
        {products.map((product) => (
          <div key={product.id} className={`pm-product-card ${!product.is_active ? 'inactive' : ''}`}>
            {/* Product Header */}
            <div className="pm-product-header" onClick={() => handleExpandProduct(product.id)}>
              <div className="pm-product-expand">
                {expandedProduct?.id === product.id ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
              </div>
              <div className="pm-product-info">
                <div className="pm-product-name">
                  <span className="name-en">{product.name}</span>
                  {product.name_hi && <span className="name-hi">{product.name_hi}</span>}
                </div>
                <div className="pm-product-meta">
                  {product.category && <span className="pm-tag"><Tag size={12} /> {product.category}</span>}
                  <span className="pm-tag"><Box size={12} /> {product.size_count} sizes</span>
                  {product.min_price && (
                    <span className="pm-tag price">
                      <DollarSign size={12} /> ₹{product.min_price} - ₹{product.max_price}
                    </span>
                  )}
                </div>
              </div>
              <div className="pm-product-actions" onClick={(e) => e.stopPropagation()}>
                <button className="pm-edit-btn" onClick={() => startEditProduct(product)}>
                  <Edit2 size={16} />
                </button>
                <button className="pm-delete-btn" onClick={() => handleDeleteProduct(product.id)}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Edit Product Form */}
            {editingProduct === product.id && (
              <div className="pm-edit-form" onClick={(e) => e.stopPropagation()}>
                <div className="pm-form-grid">
                  <div className="pm-form-group">
                    <label>Product Name *</label>
                    <input
                      type="text"
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    />
                  </div>
                  <div className="pm-form-group">
                    <label>Hindi Name</label>
                    <input
                      type="text"
                      value={productForm.name_hi}
                      onChange={(e) => setProductForm({ ...productForm, name_hi: e.target.value })}
                    />
                  </div>
                  <div className="pm-form-group">
                    <label>Category</label>
                    <input
                      type="text"
                      value={productForm.category}
                      onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    />
                  </div>
                  <div className="pm-form-group">
                    <label>HSN Code</label>
                    <input
                      type="text"
                      value={productForm.hsn_code}
                      onChange={(e) => setProductForm({ ...productForm, hsn_code: e.target.value })}
                    />
                  </div>
                  <div className="pm-form-group">
                    <label>Status</label>
                    <select
                      value={productForm.is_active}
                      onChange={(e) => setProductForm({ ...productForm, is_active: e.target.value === 'true' })}
                    >
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="pm-form-actions">
                  <button className="pm-cancel-btn" onClick={() => { setEditingProduct(null); resetProductForm(); }}>
                    Cancel
                  </button>
                  <button className="pm-save-btn" onClick={() => handleUpdateProduct(product.id)}>
                    <Save size={18} /> Save Changes
                  </button>
                </div>
              </div>
            )}

            {/* Expanded Sizes */}
            {expandedProduct?.id === product.id && (
              <div className="pm-sizes-section" onClick={(e) => e.stopPropagation()}>
                <div className="pm-sizes-header">
                  <h4>Size & Pricing Options</h4>
                  <button className="pm-add-size-btn" onClick={() => setShowAddSize(product.id)}>
                    <Plus size={16} /> Add Size
                  </button>
                </div>

                {/* Add Size Form */}
                {showAddSize === product.id && (
                  <div className="pm-size-form">
                    <div className="pm-size-form-grid">
                      <div className="pm-form-group">
                        <label>Size Label *</label>
                        <input
                          type="text"
                          value={sizeForm.size_label}
                          onChange={(e) => setSizeForm({ ...sizeForm, size_label: e.target.value })}
                          placeholder="e.g., 5 kg"
                        />
                      </div>
                      <div className="pm-form-group">
                        <label>Size Value *</label>
                        <input
                          type="number"
                          step="0.1"
                          value={sizeForm.size_value}
                          onChange={(e) => setSizeForm({ ...sizeForm, size_value: e.target.value })}
                          placeholder="e.g., 5"
                        />
                      </div>
                      <div className="pm-form-group">
                        <label>Retail Price (₹) *</label>
                        <input
                          type="number"
                          value={sizeForm.retail_price}
                          onChange={(e) => setSizeForm({ ...sizeForm, retail_price: e.target.value })}
                          placeholder="e.g., 220"
                        />
                      </div>
                      <div className="pm-form-group">
                        <label>Wholesale Price (₹)</label>
                        <input
                          type="number"
                          value={sizeForm.wholesale_price}
                          onChange={(e) => setSizeForm({ ...sizeForm, wholesale_price: e.target.value })}
                          placeholder="e.g., 200"
                        />
                      </div>
                    </div>
                    <div className="pm-form-actions">
                      <button className="pm-cancel-btn" onClick={() => { setShowAddSize(null); resetSizeForm(); }}>
                        Cancel
                      </button>
                      <button
                        className="pm-save-btn"
                        onClick={() => handleAddSize(product.id)}
                        disabled={!sizeForm.size_label || !sizeForm.size_value || !sizeForm.retail_price}
                      >
                        <Save size={18} /> Add Size
                      </button>
                    </div>
                  </div>
                )}

                {/* Sizes Table */}
                <div className="pm-sizes-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Size</th>
                        <th>Retail Price</th>
                        <th>Wholesale Price</th>
                        <th>Stock</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expandedProduct.sizes?.map((size) => (
                        <React.Fragment key={size.id}>
                          <tr className={!size.is_active ? 'inactive-row' : ''}>
                            <td className="size-label">{size.size_label}</td>
                            <td className="price">₹{size.retail_price?.toFixed(2)}</td>
                            <td className="price">
                              {size.wholesale_price ? `₹${size.wholesale_price.toFixed(2)}` : '-'}
                            </td>
                            <td className="stock">{size.stock_qty || 0}</td>
                            <td>
                              <span className={`status-badge ${size.is_active ? 'active' : 'inactive'}`}>
                                {size.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="actions">
                              <button className="pm-edit-btn" onClick={() => startEditSize(size)}>
                                <Edit2 size={14} />
                              </button>
                              <button className="pm-delete-btn" onClick={() => handleDeleteSize(size.id)}>
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                          {editingSize === size.id && (
                            <tr className="edit-row">
                              <td colSpan={6}>
                                <div className="pm-size-edit-form">
                                  <div className="pm-size-form-grid">
                                    <div className="pm-form-group">
                                      <label>Size Label</label>
                                      <input
                                        type="text"
                                        value={sizeForm.size_label}
                                        onChange={(e) => setSizeForm({ ...sizeForm, size_label: e.target.value })}
                                      />
                                    </div>
                                    <div className="pm-form-group">
                                      <label>Size Value</label>
                                      <input
                                        type="number"
                                        step="0.1"
                                        value={sizeForm.size_value}
                                        onChange={(e) => setSizeForm({ ...sizeForm, size_value: e.target.value })}
                                      />
                                    </div>
                                    <div className="pm-form-group">
                                      <label>Retail Price (₹)</label>
                                      <input
                                        type="number"
                                        value={sizeForm.retail_price}
                                        onChange={(e) => setSizeForm({ ...sizeForm, retail_price: e.target.value })}
                                      />
                                    </div>
                                    <div className="pm-form-group">
                                      <label>Wholesale Price (₹)</label>
                                      <input
                                        type="number"
                                        value={sizeForm.wholesale_price}
                                        onChange={(e) => setSizeForm({ ...sizeForm, wholesale_price: e.target.value })}
                                      />
                                    </div>
                                    <div className="pm-form-group">
                                      <label>Stock Qty</label>
                                      <input
                                        type="number"
                                        value={sizeForm.stock_qty}
                                        onChange={(e) => setSizeForm({ ...sizeForm, stock_qty: parseInt(e.target.value) || 0 })}
                                      />
                                    </div>
                                    <div className="pm-form-group">
                                      <label>Status</label>
                                      <select
                                        value={sizeForm.is_active}
                                        onChange={(e) => setSizeForm({ ...sizeForm, is_active: e.target.value === 'true' })}
                                      >
                                        <option value="true">Active</option>
                                        <option value="false">Inactive</option>
                                      </select>
                                    </div>
                                  </div>
                                  <div className="pm-form-actions">
                                    <button className="pm-cancel-btn" onClick={() => { setEditingSize(null); resetSizeForm(); }}>
                                      Cancel
                                    </button>
                                    <button className="pm-save-btn" onClick={() => handleUpdateSize(size.id)}>
                                      <Save size={16} /> Update Price
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                      {(!expandedProduct.sizes || expandedProduct.sizes.length === 0) && (
                        <tr>
                          <td colSpan={6} className="no-sizes">
                            No sizes added yet. Click "Add Size" to add pricing options.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}

        {products.length === 0 && (
          <div className="pm-empty">
            <Package size={48} />
            <p>No products found</p>
            <button className="pm-add-btn" onClick={() => setShowAddProduct(true)}>
              <Plus size={18} /> Add Your First Product
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductManagement;
