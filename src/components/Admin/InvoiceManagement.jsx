import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  RefreshCw,
  Search,
  Download,
  Eye,
  Printer,
  ChevronDown,
  AlertCircle,
  Check,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  DollarSign,
  Package,
  Building,
  CreditCard,
  Settings,
} from 'lucide-react';
import './InvoiceManagement.css';

import { API_URL } from '../../lib/api';

const InvoiceManagement = () => {
  // State management
  const [activeTab, setActiveTab] = useState('invoices'); // invoices, create, customers, settings
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [businessConfig, setBusinessConfig] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showInvoicePreview, setShowInvoicePreview] = useState(false);

  // Invoice form state
  const [invoiceForm, setInvoiceForm] = useState({
    customer_id: null,
    customer_name: '',
    customer_company: '',
    customer_phone: '',
    customer_email: '',
    customer_address: '',
    customer_gst: '',
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: '',
    items: [],
    discount_percent: 0,
    apply_gst: false,
    is_igst: false,
    notes: '',
    terms: '',
    payment_method: '',
  });

  // Customer form state
  const [customerForm, setCustomerForm] = useState({
    name: '',
    company_name: '',
    phone: '',
    email: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    gst_number: '',
    customer_type: 'retail',
    notes: '',
  });

  const [editingCustomer, setEditingCustomer] = useState(null);
  const [showAddCustomer, setShowAddCustomer] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    const token = localStorage.getItem('adminToken');

    try {
      const [invoicesRes, customersRes, productsRes, configRes, statsRes] = await Promise.all([
        fetch(`${API_URL}/admin/invoices`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/admin/customers`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/products`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/admin/business-config`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/admin/invoices/stats`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (invoicesRes.ok) setInvoices(await invoicesRes.json());
      if (customersRes.ok) setCustomers(await customersRes.json());
      if (productsRes.ok) setProducts(await productsRes.json());
      if (configRes.ok) setBusinessConfig(await configRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
      showMessage('error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  // Invoice Functions
  const addInvoiceItem = () => {
    setInvoiceForm({
      ...invoiceForm,
      items: [
        ...invoiceForm.items,
        {
          product_id: null,
          product_size_id: null,
          item_name: '',
          item_description: '',
          hsn_code: '',
          size_label: '',
          quantity: 1,
          unit_price: 0,
        },
      ],
    });
  };

  const updateInvoiceItem = (index, field, value) => {
    const newItems = [...invoiceForm.items];
    newItems[index][field] = value;

    // If product is selected, auto-fill details
    if (field === 'product_id' && value) {
      const product = products.find((p) => p.id === parseInt(value));
      if (product) {
        newItems[index].item_name = product.name;
        newItems[index].hsn_code = product.hsn_code || '';
        newItems[index].item_description = product.description || '';
      }
    }

    // If size is selected, auto-fill price
    if (field === 'product_size_id' && value) {
      const product = products.find((p) => p.id === parseInt(newItems[index].product_id));
      if (product) {
        const size = product.sizes.find((s) => s.id === parseInt(value));
        if (size) {
          newItems[index].size_label = size.size_label;
          newItems[index].unit_price = size.retail_price;
        }
      }
    }

    setInvoiceForm({ ...invoiceForm, items: newItems });
  };

  const removeInvoiceItem = (index) => {
    const newItems = invoiceForm.items.filter((_, i) => i !== index);
    setInvoiceForm({ ...invoiceForm, items: newItems });
  };

  const calculateSubtotal = () => {
    return invoiceForm.items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  };

  const calculateDiscount = () => {
    return calculateSubtotal() * (invoiceForm.discount_percent / 100);
  };

  const calculateTax = () => {
    if (!invoiceForm.apply_gst || !businessConfig) return 0;
    const taxable = calculateSubtotal() - calculateDiscount();
    if (invoiceForm.is_igst) {
      return taxable * (businessConfig.igst_rate / 100);
    }
    return taxable * ((businessConfig.cgst_rate + businessConfig.sgst_rate) / 100);
  };

  const calculateTotal = () => {
    return calculateSubtotal() - calculateDiscount() + calculateTax();
  };

  const selectCustomer = (customerId) => {
    const customer = customers.find((c) => c.id === parseInt(customerId));
    if (customer) {
      setInvoiceForm({
        ...invoiceForm,
        customer_id: customer.id,
        customer_name: customer.name,
        customer_company: customer.company_name || '',
        customer_phone: customer.phone || '',
        customer_email: customer.email || '',
        customer_address: [customer.address_line1, customer.address_line2, customer.city, customer.state, customer.pincode]
          .filter(Boolean)
          .join(', '),
        customer_gst: customer.gst_number || '',
      });
    }
  };

  const handleCreateInvoice = async () => {
    if (!invoiceForm.customer_name || invoiceForm.items.length === 0) {
      showMessage('error', 'Please add customer name and at least one item');
      return;
    }

    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(invoiceForm),
      });

      if (response.ok) {
        const newInvoice = await response.json();
        showMessage('success', `Invoice ${newInvoice.invoice_number} created successfully`);
        resetInvoiceForm();
        setActiveTab('invoices');
        fetchAllData();
        setSelectedInvoice(newInvoice);
        setShowInvoicePreview(true);
      } else {
        throw new Error('Failed to create invoice');
      }
    } catch (error) {
      showMessage('error', 'Failed to create invoice');
    }
  };

  const resetInvoiceForm = () => {
    setInvoiceForm({
      customer_id: null,
      customer_name: '',
      customer_company: '',
      customer_phone: '',
      customer_email: '',
      customer_address: '',
      customer_gst: '',
      invoice_date: new Date().toISOString().split('T')[0],
      due_date: '',
      items: [],
      discount_percent: 0,
      apply_gst: false,
      is_igst: false,
      notes: '',
      terms: '',
      payment_method: '',
    });
  };

  const viewInvoice = async (invoiceId) => {
    const token = localStorage.getItem('adminToken');
    try {
      const response = await fetch(`${API_URL}/admin/invoices/${invoiceId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const invoice = await response.json();
        setSelectedInvoice(invoice);
        setShowInvoicePreview(true);
      }
    } catch (error) {
      showMessage('error', 'Failed to load invoice');
    }
  };

  // Customer Functions
  const handleAddCustomer = async () => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/customers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(customerForm),
      });

      if (response.ok) {
        showMessage('success', 'Customer added successfully');
        setShowAddCustomer(false);
        resetCustomerForm();
        fetchAllData();
      } else {
        throw new Error('Failed to add customer');
      }
    } catch (error) {
      showMessage('error', 'Failed to add customer');
    }
  };

  const handleUpdateCustomer = async (customerId) => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/customers/${customerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(customerForm),
      });

      if (response.ok) {
        showMessage('success', 'Customer updated successfully');
        setEditingCustomer(null);
        resetCustomerForm();
        fetchAllData();
      } else {
        throw new Error('Failed to update customer');
      }
    } catch (error) {
      showMessage('error', 'Failed to update customer');
    }
  };

  const handleDeleteCustomer = async (customerId) => {
    if (!window.confirm('Delete this customer?')) return;
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/customers/${customerId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        showMessage('success', 'Customer deleted');
        fetchAllData();
      }
    } catch (error) {
      showMessage('error', 'Failed to delete customer');
    }
  };

  const resetCustomerForm = () => {
    setCustomerForm({
      name: '',
      company_name: '',
      phone: '',
      email: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      pincode: '',
      gst_number: '',
      customer_type: 'retail',
      notes: '',
    });
  };

  const startEditCustomer = (customer) => {
    setEditingCustomer(customer.id);
    setCustomerForm({
      name: customer.name || '',
      company_name: customer.company_name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      address_line1: customer.address_line1 || '',
      address_line2: customer.address_line2 || '',
      city: customer.city || '',
      state: customer.state || '',
      pincode: customer.pincode || '',
      gst_number: customer.gst_number || '',
      customer_type: customer.customer_type || 'retail',
      notes: customer.notes || '',
    });
  };

  // Business Config Functions
  const handleUpdateConfig = async () => {
    const token = localStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_URL}/admin/business-config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(businessConfig),
      });

      if (response.ok) {
        showMessage('success', 'Settings saved successfully');
        fetchAllData();
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      showMessage('error', 'Failed to save settings');
    }
  };

  // Print Invoice
  const printInvoice = () => {
    const printWindow = window.open('', '_blank');
    const invoiceHtml = generateInvoiceHtml(selectedInvoice, businessConfig);
    printWindow.document.write(invoiceHtml);
    printWindow.document.close();
    printWindow.print();
  };

  if (loading) {
    return (
      <div className="inv-loading">
        <RefreshCw className="spin" size={32} />
        <p>Loading Invoice Management...</p>
      </div>
    );
  }

  return (
    <div className="invoice-management">
      {/* Message */}
      {message.text && (
        <div className={`inv-message inv-message-${message.type}`}>
          {message.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          {message.text}
        </div>
      )}

      {/* Stats Bar */}
      {stats && (
        <div className="inv-stats">
          <div className="inv-stat-card">
            <div className="stat-icon"><FileText size={24} /></div>
            <div className="stat-content">
              <span className="stat-value">{stats.total_invoices}</span>
              <span className="stat-label">Total Invoices</span>
            </div>
          </div>
          <div className="inv-stat-card">
            <div className="stat-icon revenue"><DollarSign size={24} /></div>
            <div className="stat-content">
              <span className="stat-value">₹{stats.total_revenue?.toLocaleString()}</span>
              <span className="stat-label">Total Revenue</span>
            </div>
          </div>
          <div className="inv-stat-card">
            <div className="stat-icon pending"><CreditCard size={24} /></div>
            <div className="stat-content">
              <span className="stat-value">₹{stats.pending_amount?.toLocaleString()}</span>
              <span className="stat-label">Pending</span>
            </div>
          </div>
          <div className="inv-stat-card">
            <div className="stat-icon today"><Calendar size={24} /></div>
            <div className="stat-content">
              <span className="stat-value">{stats.today_invoices}</span>
              <span className="stat-label">Today</span>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="inv-tabs">
        <button
          className={`inv-tab ${activeTab === 'invoices' ? 'active' : ''}`}
          onClick={() => setActiveTab('invoices')}
        >
          <FileText size={18} /> Invoices
        </button>
        <button
          className={`inv-tab ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          <Plus size={18} /> Create Invoice
        </button>
        <button
          className={`inv-tab ${activeTab === 'customers' ? 'active' : ''}`}
          onClick={() => setActiveTab('customers')}
        >
          <User size={18} /> Customers
        </button>
        <button
          className={`inv-tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={18} /> Business Settings
        </button>
      </div>

      {/* Content Area */}
      <div className="inv-content">
        {/* Invoices List */}
        {activeTab === 'invoices' && (
          <div className="inv-list-section">
            <div className="inv-list-header">
              <div className="inv-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search invoices..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <button className="inv-refresh-btn" onClick={fetchAllData}>
                <RefreshCw size={18} />
              </button>
            </div>

            <div className="inv-table-wrapper">
              <table className="inv-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices
                    .filter(
                      (inv) =>
                        inv.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        inv.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                    .map((invoice) => (
                      <tr key={invoice.id}>
                        <td className="invoice-number">{invoice.invoice_number}</td>
                        <td>
                          <div className="customer-cell">
                            <span className="name">{invoice.customer_name}</span>
                            {invoice.customer_company && (
                              <span className="company">{invoice.customer_company}</span>
                            )}
                          </div>
                        </td>
                        <td>{new Date(invoice.invoice_date).toLocaleDateString('en-IN')}</td>
                        <td className="amount">₹{invoice.final_amount?.toLocaleString()}</td>
                        <td>
                          <span className={`status-badge ${invoice.status}`}>
                            {invoice.status}
                          </span>
                        </td>
                        <td>
                          <span className={`payment-badge ${invoice.payment_status}`}>
                            {invoice.payment_status}
                          </span>
                        </td>
                        <td className="actions">
                          <button className="action-btn view" onClick={() => viewInvoice(invoice.id)}>
                            <Eye size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {invoices.length === 0 && (
                <div className="inv-empty">
                  <FileText size={48} />
                  <p>No invoices yet</p>
                  <button className="inv-add-btn" onClick={() => setActiveTab('create')}>
                    <Plus size={18} /> Create First Invoice
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Create Invoice */}
        {activeTab === 'create' && (
          <div className="inv-create-section">
            <h3>Create New Invoice</h3>

            {/* Customer Selection */}
            <div className="inv-form-section">
              <h4><User size={18} /> Customer Details</h4>
              <div className="inv-form-grid">
                <div className="form-group">
                  <label>Select Existing Customer</label>
                  <select onChange={(e) => selectCustomer(e.target.value)} value={invoiceForm.customer_id || ''}>
                    <option value="">-- New Customer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.company_name ? `(${c.company_name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Customer Name *</label>
                  <input
                    type="text"
                    value={invoiceForm.customer_name}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_name: e.target.value })}
                    placeholder="Customer name"
                  />
                </div>
                <div className="form-group">
                  <label>Company Name</label>
                  <input
                    type="text"
                    value={invoiceForm.customer_company}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_company: e.target.value })}
                    placeholder="Company name"
                  />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="text"
                    value={invoiceForm.customer_phone}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_phone: e.target.value })}
                    placeholder="Phone number"
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={invoiceForm.customer_email}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_email: e.target.value })}
                    placeholder="Email address"
                  />
                </div>
                <div className="form-group">
                  <label>GST Number</label>
                  <input
                    type="text"
                    value={invoiceForm.customer_gst}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_gst: e.target.value })}
                    placeholder="GST Number"
                  />
                </div>
                <div className="form-group full-width">
                  <label>Address</label>
                  <textarea
                    value={invoiceForm.customer_address}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_address: e.target.value })}
                    placeholder="Full address"
                    rows={2}
                  />
                </div>
              </div>
            </div>

            {/* Invoice Details */}
            <div className="inv-form-section">
              <h4><Calendar size={18} /> Invoice Details</h4>
              <div className="inv-form-grid">
                <div className="form-group">
                  <label>Invoice Date *</label>
                  <input
                    type="date"
                    value={invoiceForm.invoice_date}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Due Date</label>
                  <input
                    type="date"
                    value={invoiceForm.due_date}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Payment Method</label>
                  <select
                    value={invoiceForm.payment_method}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, payment_method: e.target.value })}
                  >
                    <option value="">Select...</option>
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="inv-form-section">
              <div className="inv-section-header">
                <h4><Package size={18} /> Items</h4>
                <button className="add-item-btn" onClick={addInvoiceItem}>
                  <Plus size={16} /> Add Item
                </button>
              </div>

              <div className="inv-items-table">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Size</th>
                      <th>Qty</th>
                      <th>Price</th>
                      <th>Total</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceForm.items.map((item, index) => (
                      <tr key={index}>
                        <td>
                          <select
                            value={item.product_id || ''}
                            onChange={(e) => updateInvoiceItem(index, 'product_id', e.target.value)}
                          >
                            <option value="">Select product...</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            value={item.product_size_id || ''}
                            onChange={(e) => updateInvoiceItem(index, 'product_size_id', e.target.value)}
                            disabled={!item.product_id}
                          >
                            <option value="">Select size...</option>
                            {item.product_id &&
                              products
                                .find((p) => p.id === parseInt(item.product_id))
                                ?.sizes?.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.size_label} - ₹{s.retail_price}
                                  </option>
                                ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateInvoiceItem(index, 'quantity', parseInt(e.target.value) || 1)}
                            className="qty-input"
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            value={item.unit_price}
                            onChange={(e) => updateInvoiceItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                            className="price-input"
                          />
                        </td>
                        <td className="item-total">₹{(item.quantity * item.unit_price).toFixed(2)}</td>
                        <td>
                          <button className="remove-item-btn" onClick={() => removeInvoiceItem(index)}>
                            <X size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {invoiceForm.items.length === 0 && (
                  <div className="no-items">
                    Click "Add Item" to add products to this invoice
                  </div>
                )}
              </div>
            </div>

            {/* Summary */}
            <div className="inv-form-section">
              <h4><DollarSign size={18} /> Summary</h4>
              <div className="inv-summary">
                <div className="summary-options">
                  <div className="form-group">
                    <label>Discount %</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={invoiceForm.discount_percent}
                      onChange={(e) =>
                        setInvoiceForm({ ...invoiceForm, discount_percent: parseFloat(e.target.value) || 0 })
                      }
                    />
                  </div>
                  <div className="form-group checkbox">
                    <label>
                      <input
                        type="checkbox"
                        checked={invoiceForm.apply_gst}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, apply_gst: e.target.checked })}
                      />
                      Apply GST
                    </label>
                  </div>
                  {invoiceForm.apply_gst && (
                    <div className="form-group checkbox">
                      <label>
                        <input
                          type="checkbox"
                          checked={invoiceForm.is_igst}
                          onChange={(e) => setInvoiceForm({ ...invoiceForm, is_igst: e.target.checked })}
                        />
                        IGST (Inter-state)
                      </label>
                    </div>
                  )}
                </div>
                <div className="summary-totals">
                  <div className="summary-row">
                    <span>Subtotal:</span>
                    <span>₹{calculateSubtotal().toFixed(2)}</span>
                  </div>
                  {invoiceForm.discount_percent > 0 && (
                    <div className="summary-row discount">
                      <span>Discount ({invoiceForm.discount_percent}%):</span>
                      <span>-₹{calculateDiscount().toFixed(2)}</span>
                    </div>
                  )}
                  {invoiceForm.apply_gst && (
                    <div className="summary-row tax">
                      <span>GST:</span>
                      <span>₹{calculateTax().toFixed(2)}</span>
                    </div>
                  )}
                  <div className="summary-row total">
                    <span>Total:</span>
                    <span>₹{Math.round(calculateTotal()).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="inv-form-section">
              <div className="inv-form-grid">
                <div className="form-group">
                  <label>Notes</label>
                  <textarea
                    value={invoiceForm.notes}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, notes: e.target.value })}
                    placeholder="Additional notes..."
                    rows={2}
                  />
                </div>
                <div className="form-group">
                  <label>Terms</label>
                  <textarea
                    value={invoiceForm.terms}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, terms: e.target.value })}
                    placeholder="Payment terms..."
                    rows={2}
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="inv-form-actions">
              <button className="cancel-btn" onClick={resetInvoiceForm}>
                Reset
              </button>
              <button
                className="create-btn"
                onClick={handleCreateInvoice}
                disabled={!invoiceForm.customer_name || invoiceForm.items.length === 0}
              >
                <Save size={18} /> Create Invoice
              </button>
            </div>
          </div>
        )}

        {/* Customers List */}
        {activeTab === 'customers' && (
          <div className="inv-customers-section">
            <div className="inv-section-header">
              <h3>Customers</h3>
              <button className="inv-add-btn" onClick={() => setShowAddCustomer(true)}>
                <Plus size={18} /> Add Customer
              </button>
            </div>

            {/* Add Customer Form */}
            {showAddCustomer && (
              <div className="customer-form-card">
                <div className="form-header">
                  <h4>Add New Customer</h4>
                  <button onClick={() => { setShowAddCustomer(false); resetCustomerForm(); }}>
                    <X size={20} />
                  </button>
                </div>
                <div className="inv-form-grid">
                  <div className="form-group">
                    <label>Name *</label>
                    <input
                      type="text"
                      value={customerForm.name}
                      onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                      placeholder="Customer name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Company</label>
                    <input
                      type="text"
                      value={customerForm.company_name}
                      onChange={(e) => setCustomerForm({ ...customerForm, company_name: e.target.value })}
                      placeholder="Company name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone</label>
                    <input
                      type="text"
                      value={customerForm.phone}
                      onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                      placeholder="Phone"
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={customerForm.email}
                      onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                      placeholder="Email"
                    />
                  </div>
                  <div className="form-group">
                    <label>City</label>
                    <input
                      type="text"
                      value={customerForm.city}
                      onChange={(e) => setCustomerForm({ ...customerForm, city: e.target.value })}
                      placeholder="City"
                    />
                  </div>
                  <div className="form-group">
                    <label>State</label>
                    <input
                      type="text"
                      value={customerForm.state}
                      onChange={(e) => setCustomerForm({ ...customerForm, state: e.target.value })}
                      placeholder="State"
                    />
                  </div>
                  <div className="form-group">
                    <label>GST Number</label>
                    <input
                      type="text"
                      value={customerForm.gst_number}
                      onChange={(e) => setCustomerForm({ ...customerForm, gst_number: e.target.value })}
                      placeholder="GST Number"
                    />
                  </div>
                  <div className="form-group">
                    <label>Type</label>
                    <select
                      value={customerForm.customer_type}
                      onChange={(e) => setCustomerForm({ ...customerForm, customer_type: e.target.value })}
                    >
                      <option value="retail">Retail</option>
                      <option value="wholesale">Wholesale</option>
                      <option value="distributor">Distributor</option>
                    </select>
                  </div>
                </div>
                <div className="form-actions">
                  <button className="cancel-btn" onClick={() => { setShowAddCustomer(false); resetCustomerForm(); }}>
                    Cancel
                  </button>
                  <button className="save-btn" onClick={handleAddCustomer} disabled={!customerForm.name}>
                    <Save size={18} /> Add Customer
                  </button>
                </div>
              </div>
            )}

            {/* Customers List */}
            <div className="customers-grid">
              {customers.map((customer) => (
                <div key={customer.id} className="customer-card">
                  {editingCustomer === customer.id ? (
                    <div className="customer-edit-form">
                      <div className="inv-form-grid compact">
                        <div className="form-group">
                          <label>Name</label>
                          <input
                            type="text"
                            value={customerForm.name}
                            onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label>Company</label>
                          <input
                            type="text"
                            value={customerForm.company_name}
                            onChange={(e) => setCustomerForm({ ...customerForm, company_name: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label>Phone</label>
                          <input
                            type="text"
                            value={customerForm.phone}
                            onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label>GST</label>
                          <input
                            type="text"
                            value={customerForm.gst_number}
                            onChange={(e) => setCustomerForm({ ...customerForm, gst_number: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="form-actions">
                        <button className="cancel-btn" onClick={() => { setEditingCustomer(null); resetCustomerForm(); }}>
                          Cancel
                        </button>
                        <button className="save-btn" onClick={() => handleUpdateCustomer(customer.id)}>
                          <Save size={16} /> Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="customer-header">
                        <div className="customer-avatar">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="customer-info">
                          <h4>{customer.name}</h4>
                          {customer.company_name && <span className="company">{customer.company_name}</span>}
                        </div>
                        <span className={`type-badge ${customer.customer_type}`}>
                          {customer.customer_type}
                        </span>
                      </div>
                      <div className="customer-details">
                        {customer.phone && (
                          <div className="detail-item">
                            <Phone size={14} />
                            <span>{customer.phone}</span>
                          </div>
                        )}
                        {customer.email && (
                          <div className="detail-item">
                            <Mail size={14} />
                            <span>{customer.email}</span>
                          </div>
                        )}
                        {customer.city && (
                          <div className="detail-item">
                            <MapPin size={14} />
                            <span>{customer.city}, {customer.state}</span>
                          </div>
                        )}
                        {customer.gst_number && (
                          <div className="detail-item">
                            <Building size={14} />
                            <span>GST: {customer.gst_number}</span>
                          </div>
                        )}
                      </div>
                      <div className="customer-actions">
                        <button className="edit-btn" onClick={() => startEditCustomer(customer)}>
                          <Edit2 size={16} />
                        </button>
                        <button className="delete-btn" onClick={() => handleDeleteCustomer(customer.id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
              {customers.length === 0 && (
                <div className="inv-empty">
                  <User size={48} />
                  <p>No customers yet</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Business Settings */}
        {activeTab === 'settings' && businessConfig && (
          <div className="inv-settings-section">
            <h3>Business Configuration</h3>
            <p className="settings-desc">Configure your business details that appear on invoices.</p>

            <div className="settings-grid">
              <div className="settings-card">
                <h4><Building size={18} /> Business Details</h4>
                <div className="inv-form-grid">
                  <div className="form-group">
                    <label>Business Name</label>
                    <input
                      type="text"
                      value={businessConfig.business_name}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, business_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Business Name (Hindi)</label>
                    <input
                      type="text"
                      value={businessConfig.business_name_hi || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, business_name_hi: e.target.value })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label>Tagline</label>
                    <input
                      type="text"
                      value={businessConfig.tagline || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, tagline: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <h4><MapPin size={18} /> Address</h4>
                <div className="inv-form-grid">
                  <div className="form-group">
                    <label>Address Line 1</label>
                    <input
                      type="text"
                      value={businessConfig.address_line1 || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, address_line1: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Address Line 2</label>
                    <input
                      type="text"
                      value={businessConfig.address_line2 || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, address_line2: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>City</label>
                    <input
                      type="text"
                      value={businessConfig.city || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, city: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>State</label>
                    <input
                      type="text"
                      value={businessConfig.state || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, state: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Pincode</label>
                    <input
                      type="text"
                      value={businessConfig.pincode || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, pincode: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <h4><Phone size={18} /> Contact</h4>
                <div className="inv-form-grid">
                  <div className="form-group">
                    <label>Phone 1</label>
                    <input
                      type="text"
                      value={businessConfig.phone1 || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, phone1: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone 2</label>
                    <input
                      type="text"
                      value={businessConfig.phone2 || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, phone2: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={businessConfig.email || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Website</label>
                    <input
                      type="text"
                      value={businessConfig.website || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, website: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <h4><FileText size={18} /> Legal & Tax</h4>
                <div className="inv-form-grid">
                  <div className="form-group">
                    <label>GST Number</label>
                    <input
                      type="text"
                      value={businessConfig.gst_number || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, gst_number: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>FSSAI License</label>
                    <input
                      type="text"
                      value={businessConfig.fssai_license || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, fssai_license: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>PAN Number</label>
                    <input
                      type="text"
                      value={businessConfig.pan_number || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, pan_number: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <h4><DollarSign size={18} /> GST Rates</h4>
                <div className="inv-form-grid">
                  <div className="form-group">
                    <label>CGST Rate (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={businessConfig.cgst_rate}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, cgst_rate: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="form-group">
                    <label>SGST Rate (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={businessConfig.sgst_rate}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, sgst_rate: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="form-group">
                    <label>IGST Rate (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={businessConfig.igst_rate}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, igst_rate: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <h4><CreditCard size={18} /> Bank Details</h4>
                <div className="inv-form-grid">
                  <div className="form-group">
                    <label>Bank Name</label>
                    <input
                      type="text"
                      value={businessConfig.bank_name || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, bank_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Account Number</label>
                    <input
                      type="text"
                      value={businessConfig.bank_account || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, bank_account: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>IFSC Code</label>
                    <input
                      type="text"
                      value={businessConfig.bank_ifsc || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, bank_ifsc: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Branch</label>
                    <input
                      type="text"
                      value={businessConfig.bank_branch || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, bank_branch: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-card full-width">
                <h4><FileText size={18} /> Invoice Settings</h4>
                <div className="inv-form-grid">
                  <div className="form-group">
                    <label>Invoice Prefix</label>
                    <input
                      type="text"
                      value={businessConfig.invoice_prefix || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, invoice_prefix: e.target.value })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label>Invoice Terms</label>
                    <textarea
                      value={businessConfig.invoice_terms || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, invoice_terms: e.target.value })}
                      rows={3}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label>Footer Note</label>
                    <textarea
                      value={businessConfig.invoice_footer_note || ''}
                      onChange={(e) => setBusinessConfig({ ...businessConfig, invoice_footer_note: e.target.value })}
                      rows={2}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="settings-actions">
              <button className="save-btn" onClick={handleUpdateConfig}>
                <Save size={18} /> Save Settings
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Invoice Preview Modal */}
      {showInvoicePreview && selectedInvoice && (
        <div className="invoice-preview-modal" onClick={() => setShowInvoicePreview(false)}>
          <div className="invoice-preview-content" onClick={(e) => e.stopPropagation()}>
            <div className="preview-header">
              <h3>Invoice Preview</h3>
              <div className="preview-actions">
                <button className="print-btn" onClick={printInvoice}>
                  <Printer size={18} /> Print
                </button>
                <button className="close-btn" onClick={() => setShowInvoicePreview(false)}>
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="preview-body">
              <InvoicePreview invoice={selectedInvoice} config={businessConfig} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Invoice Preview Component
const InvoicePreview = ({ invoice, config }) => {
  return (
    <div className="invoice-document">
      {/* Header */}
      <div className="inv-doc-header">
        <div className="company-info">
          <h1>{config?.business_name || 'Madhu Grains'}</h1>
          {config?.business_name_hi && <h2>{config.business_name_hi}</h2>}
          {config?.tagline && <p className="tagline">{config.tagline}</p>}
        </div>
        <div className="invoice-title">
          <h2>TAX INVOICE</h2>
        </div>
      </div>

      {/* Business & Invoice Details */}
      <div className="inv-doc-details">
        <div className="business-details">
          <p>{config?.address_line1}</p>
          <p>{config?.address_line2}</p>
          <p>{config?.city}, {config?.state} - {config?.pincode}</p>
          <p>Phone: {config?.phone1}{config?.phone2 && `, ${config.phone2}`}</p>
          <p>Email: {config?.email}</p>
          {config?.gst_number && <p><strong>GSTIN:</strong> {config.gst_number}</p>}
          {config?.fssai_license && <p><strong>FSSAI:</strong> {config.fssai_license}</p>}
        </div>
        <div className="invoice-details">
          <table>
            <tbody>
              <tr>
                <td>Invoice No:</td>
                <td><strong>{invoice.invoice_number}</strong></td>
              </tr>
              <tr>
                <td>Date:</td>
                <td>{new Date(invoice.invoice_date).toLocaleDateString('en-IN')}</td>
              </tr>
              {invoice.due_date && (
                <tr>
                  <td>Due Date:</td>
                  <td>{new Date(invoice.due_date).toLocaleDateString('en-IN')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bill To */}
      <div className="inv-doc-billto">
        <h4>Bill To:</h4>
        <p><strong>{invoice.customer_name}</strong></p>
        {invoice.customer_company && <p>{invoice.customer_company}</p>}
        {invoice.customer_address && <p>{invoice.customer_address}</p>}
        {invoice.customer_phone && <p>Phone: {invoice.customer_phone}</p>}
        {invoice.customer_gst && <p>GSTIN: {invoice.customer_gst}</p>}
      </div>

      {/* Items Table */}
      <table className="inv-doc-items">
        <thead>
          <tr>
            <th>#</th>
            <th>Description</th>
            <th>HSN</th>
            <th>Size</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items?.map((item, index) => (
            <tr key={item.id}>
              <td>{index + 1}</td>
              <td>{item.item_name}</td>
              <td>{item.hsn_code || '-'}</td>
              <td>{item.size_label || '-'}</td>
              <td>{item.quantity}</td>
              <td>₹{item.unit_price?.toFixed(2)}</td>
              <td>₹{item.total_price?.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="inv-doc-totals">
        <div className="totals-table">
          <div className="total-row">
            <span>Subtotal:</span>
            <span>₹{invoice.subtotal?.toFixed(2)}</span>
          </div>
          {invoice.discount_amount > 0 && (
            <div className="total-row">
              <span>Discount ({invoice.discount_percent}%):</span>
              <span>-₹{invoice.discount_amount?.toFixed(2)}</span>
            </div>
          )}
          {invoice.cgst_amount > 0 && (
            <div className="total-row">
              <span>CGST ({invoice.cgst_rate}%):</span>
              <span>₹{invoice.cgst_amount?.toFixed(2)}</span>
            </div>
          )}
          {invoice.sgst_amount > 0 && (
            <div className="total-row">
              <span>SGST ({invoice.sgst_rate}%):</span>
              <span>₹{invoice.sgst_amount?.toFixed(2)}</span>
            </div>
          )}
          {invoice.igst_amount > 0 && (
            <div className="total-row">
              <span>IGST ({invoice.igst_rate}%):</span>
              <span>₹{invoice.igst_amount?.toFixed(2)}</span>
            </div>
          )}
          {invoice.round_off !== 0 && (
            <div className="total-row">
              <span>Round Off:</span>
              <span>{invoice.round_off > 0 ? '+' : ''}₹{invoice.round_off?.toFixed(2)}</span>
            </div>
          )}
          <div className="total-row grand-total">
            <span>Grand Total:</span>
            <span>₹{invoice.final_amount?.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Amount in Words */}
      {invoice.amount_in_words && (
        <div className="inv-doc-words">
          <strong>Amount in Words:</strong> {invoice.amount_in_words}
        </div>
      )}

      {/* Bank Details */}
      {config?.bank_name && (
        <div className="inv-doc-bank">
          <h4>Bank Details:</h4>
          <p>Bank: {config.bank_name}</p>
          <p>A/C No: {config.bank_account}</p>
          <p>IFSC: {config.bank_ifsc}</p>
          <p>Branch: {config.bank_branch}</p>
        </div>
      )}

      {/* Terms */}
      {invoice.terms && (
        <div className="inv-doc-terms">
          <h4>Terms & Conditions:</h4>
          <pre>{invoice.terms}</pre>
        </div>
      )}

      {/* Footer */}
      <div className="inv-doc-footer">
        <div className="signature">
          <p>For {config?.business_name || 'Madhu Grains'}</p>
          <div className="sig-line"></div>
          <p>Authorized Signatory</p>
        </div>
        {config?.invoice_footer_note && (
          <p className="footer-note">{config.invoice_footer_note}</p>
        )}
      </div>
    </div>
  );
};

// Generate HTML for printing
const generateInvoiceHtml = (invoice, config) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <title>Invoice ${invoice.invoice_number}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; line-height: 1.5; color: #333; }
    .invoice { max-width: 800px; margin: 0 auto; padding: 20px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #d4a574; padding-bottom: 15px; margin-bottom: 20px; }
    .company-info h1 { font-size: 28px; color: #d4a574; margin-bottom: 5px; }
    .company-info h2 { font-size: 18px; color: #666; }
    .company-info .tagline { font-style: italic; color: #888; }
    .invoice-title h2 { font-size: 24px; color: #1a1a2e; text-align: right; }
    .details { display: flex; justify-content: space-between; margin-bottom: 20px; }
    .business-details p, .invoice-info p { margin: 2px 0; }
    .invoice-info table { border-collapse: collapse; }
    .invoice-info td { padding: 3px 10px; }
    .billto { background: #f9f9f9; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
    .billto h4 { color: #d4a574; margin-bottom: 10px; }
    .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .items-table th { background: #1a1a2e; color: white; padding: 10px; text-align: left; }
    .items-table td { padding: 10px; border-bottom: 1px solid #eee; }
    .items-table tr:nth-child(even) { background: #f9f9f9; }
    .totals { display: flex; justify-content: flex-end; margin-bottom: 20px; }
    .totals-box { width: 300px; }
    .total-row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #eee; }
    .grand-total { font-size: 16px; font-weight: bold; background: #f0f0f0; padding: 10px !important; border: none !important; }
    .words { background: #fffde7; padding: 10px; margin-bottom: 20px; border-radius: 5px; }
    .bank { background: #e3f2fd; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
    .bank h4 { color: #1976d2; margin-bottom: 10px; }
    .terms { margin-bottom: 20px; }
    .terms h4 { color: #666; margin-bottom: 10px; }
    .terms pre { white-space: pre-wrap; font-family: inherit; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 40px; }
    .signature { text-align: center; }
    .sig-line { width: 200px; border-top: 1px solid #333; margin: 40px auto 10px; }
    .footer-note { color: #666; font-style: italic; }
    @media print {
      body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      .invoice { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div class="company-info">
        <h1>${config?.business_name || 'Madhu Grains'}</h1>
        ${config?.business_name_hi ? `<h2>${config.business_name_hi}</h2>` : ''}
        ${config?.tagline ? `<p class="tagline">${config.tagline}</p>` : ''}
      </div>
      <div class="invoice-title">
        <h2>TAX INVOICE</h2>
      </div>
    </div>

    <div class="details">
      <div class="business-details">
        <p>${config?.address_line1 || ''}</p>
        <p>${config?.address_line2 || ''}</p>
        <p>${config?.city || ''}, ${config?.state || ''} - ${config?.pincode || ''}</p>
        <p>Phone: ${config?.phone1 || ''}${config?.phone2 ? `, ${config.phone2}` : ''}</p>
        <p>Email: ${config?.email || ''}</p>
        ${config?.gst_number ? `<p><strong>GSTIN:</strong> ${config.gst_number}</p>` : ''}
        ${config?.fssai_license ? `<p><strong>FSSAI:</strong> ${config.fssai_license}</p>` : ''}
      </div>
      <div class="invoice-info">
        <table>
          <tr><td>Invoice No:</td><td><strong>${invoice.invoice_number}</strong></td></tr>
          <tr><td>Date:</td><td>${new Date(invoice.invoice_date).toLocaleDateString('en-IN')}</td></tr>
          ${invoice.due_date ? `<tr><td>Due Date:</td><td>${new Date(invoice.due_date).toLocaleDateString('en-IN')}</td></tr>` : ''}
        </table>
      </div>
    </div>

    <div class="billto">
      <h4>Bill To:</h4>
      <p><strong>${invoice.customer_name}</strong></p>
      ${invoice.customer_company ? `<p>${invoice.customer_company}</p>` : ''}
      ${invoice.customer_address ? `<p>${invoice.customer_address}</p>` : ''}
      ${invoice.customer_phone ? `<p>Phone: ${invoice.customer_phone}</p>` : ''}
      ${invoice.customer_gst ? `<p>GSTIN: ${invoice.customer_gst}</p>` : ''}
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Description</th>
          <th>HSN</th>
          <th>Size</th>
          <th>Qty</th>
          <th>Rate</th>
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>
        ${invoice.items?.map((item, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>${item.item_name}</td>
            <td>${item.hsn_code || '-'}</td>
            <td>${item.size_label || '-'}</td>
            <td>${item.quantity}</td>
            <td>₹${item.unit_price?.toFixed(2)}</td>
            <td>₹${item.total_price?.toFixed(2)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-box">
        <div class="total-row"><span>Subtotal:</span><span>₹${invoice.subtotal?.toFixed(2)}</span></div>
        ${invoice.discount_amount > 0 ? `<div class="total-row"><span>Discount (${invoice.discount_percent}%):</span><span>-₹${invoice.discount_amount?.toFixed(2)}</span></div>` : ''}
        ${invoice.cgst_amount > 0 ? `<div class="total-row"><span>CGST (${invoice.cgst_rate}%):</span><span>₹${invoice.cgst_amount?.toFixed(2)}</span></div>` : ''}
        ${invoice.sgst_amount > 0 ? `<div class="total-row"><span>SGST (${invoice.sgst_rate}%):</span><span>₹${invoice.sgst_amount?.toFixed(2)}</span></div>` : ''}
        ${invoice.igst_amount > 0 ? `<div class="total-row"><span>IGST (${invoice.igst_rate}%):</span><span>₹${invoice.igst_amount?.toFixed(2)}</span></div>` : ''}
        ${invoice.round_off !== 0 ? `<div class="total-row"><span>Round Off:</span><span>${invoice.round_off > 0 ? '+' : ''}₹${invoice.round_off?.toFixed(2)}</span></div>` : ''}
        <div class="total-row grand-total"><span>Grand Total:</span><span>₹${invoice.final_amount?.toLocaleString()}</span></div>
      </div>
    </div>

    ${invoice.amount_in_words ? `<div class="words"><strong>Amount in Words:</strong> ${invoice.amount_in_words}</div>` : ''}

    ${config?.bank_name ? `
      <div class="bank">
        <h4>Bank Details:</h4>
        <p>Bank: ${config.bank_name}</p>
        <p>A/C No: ${config.bank_account}</p>
        <p>IFSC: ${config.bank_ifsc}</p>
        <p>Branch: ${config.bank_branch}</p>
      </div>
    ` : ''}

    ${invoice.terms ? `
      <div class="terms">
        <h4>Terms & Conditions:</h4>
        <pre>${invoice.terms}</pre>
      </div>
    ` : ''}

    <div class="footer">
      <div class="signature">
        <p>For ${config?.business_name || 'Madhu Grains'}</p>
        <div class="sig-line"></div>
        <p>Authorized Signatory</p>
      </div>
      ${config?.invoice_footer_note ? `<p class="footer-note">${config.invoice_footer_note}</p>` : ''}
    </div>
  </div>
</body>
</html>
  `;
};

export default InvoiceManagement;
