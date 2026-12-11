import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut,
  Mail,
  Phone,
  User,
  Calendar,
  MessageSquare,
  Eye,
  Trash2,
  RefreshCw,
  CheckCircle,
  Clock,
  Users,
  Inbox,
  AlertCircle,
  ShoppingCart,
  Package,
  MapPin,
  FileText,
  UserPlus,
  Menu,
  X,
  Volume2,
  Bot,
  DollarSign,
  Receipt,
} from 'lucide-react';
import TTSSettings from '../../components/Admin/TTSSettings';
import LLMSettings from '../../components/Admin/LLMSettings';
import ProductManagement from '../../components/Admin/ProductManagement';
import InvoiceManagement from '../../components/Admin/InvoiceManagement';
import './Admin.css';

import { API_URL } from '../../lib/api';

// Voice, chatbot-AI, product and invoice tools need endpoints the current backend (server/) doesn't have yet,
// so they are hidden. The code is kept for later.
const SHOW_EXTRA_TOOLS = false;
const EXPORTS = { contacts: 'contacts', orders: 'orders', visitors: 'visitors', chats: 'chats' };

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('contacts'); // contacts, orders, visitors, chats
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Contacts state
  const [contacts, setContacts] = useState([]);
  const [contactStats, setContactStats] = useState({
    total_contacts: 0,
    unread_contacts: 0,
    today_contacts: 0,
  });
  const [selectedContact, setSelectedContact] = useState(null);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [orderStats, setOrderStats] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    unread: 0,
  });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderFilter, setOrderFilter] = useState('all');

  // Visitors state
  const [visitors, setVisitors] = useState([]);
  const [visitorStats, setVisitorStats] = useState({
    total: 0,
    unread: 0,
    today: 0,
  });
  const [selectedVisitor, setSelectedVisitor] = useState(null);

  // Chat Sessions state
  const [chatSessions, setChatSessions] = useState([]);
  const [chatStats, setChatStats] = useState({
    total_sessions: 0,
    total_leads: 0,
    unread_sessions: 0,
    today_sessions: 0,
    active_sessions: 0,
  });
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatFilter, setChatFilter] = useState('all'); // all, leads

  const [loading, setLoading] = useState(true);
  const [adminInfo, setAdminInfo] = useState(null);
  const [serverStatus, setServerStatus] = useState(null);
  const [testResult, setTestResult] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const admin = localStorage.getItem('adminInfo');

    if (!token) {
      navigate('/admin/login');
      return;
    }

    if (admin) {
      setAdminInfo(JSON.parse(admin));
    }

    fetchAllData(token);
  }, [navigate]);

  const fetchAllData = async (token) => {
    setLoading(true);
    try {
      await Promise.all([
        fetch(`${API_URL}/admin/status`, { headers: { Authorization: `Bearer ${token}` } })
          .then((r) => (r.ok ? r.json() : null)).then(setServerStatus).catch(() => {}),
        fetchContactsData(token),
        fetchOrdersData(token),
        fetchVisitorsData(token),
        fetchChatsData(token),
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchContactsData = async (token) => {
    try {
      const [statsRes, contactsRes] = await Promise.all([
        fetch(`${API_URL}/admin/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/contacts`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (statsRes.status === 401) {
        handleLogout();
        return;
      }

      const statsData = await statsRes.json();
      const contactsData = await contactsRes.json();
      setContactStats(statsData);
      setContacts(contactsData);
    } catch (error) {
      console.error('Error fetching contacts:', error);
    }
  };

  const fetchOrdersData = async (token) => {
    try {
      const [statsRes, ordersRes] = await Promise.all([
        fetch(`${API_URL}/admin/orders/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/orders`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const statsData = await statsRes.json();
      const ordersData = await ordersRes.json();
      setOrderStats(statsData);
      setOrders(ordersData);
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const fetchVisitorsData = async (token) => {
    try {
      const [statsRes, visitorsRes] = await Promise.all([
        fetch(`${API_URL}/admin/visitors/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/visitors`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const statsData = await statsRes.json();
      const visitorsData = await visitorsRes.json();
      setVisitorStats(statsData);
      setVisitors(visitorsData);
    } catch (error) {
      console.error('Error fetching visitors:', error);
    }
  };

  const fetchChatsData = async (token) => {
    try {
      const [statsRes, sessionsRes] = await Promise.all([
        fetch(`${API_URL}/admin/chat/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/chat/sessions`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const statsData = await statsRes.json();
      const sessionsData = await sessionsRes.json();
      setChatStats(statsData);
      setChatSessions(sessionsData);
    } catch (error) {
      console.error('Error fetching chats:', error);
    }
  };

  const handleTestNotify = async () => {
    setTestResult('Sending…');
    try {
      const res = await fetch(`${API_URL}/admin/test-notify`, { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` } });
      const data = await res.json();
      setTestResult(res.ok && data.success
        ? `Sent: ${Object.entries(data.report).map(([k, v]) => `${k} ${v}`).join(', ')}. Check your phone/inbox.`
        : (data.detail || `Failed: ${JSON.stringify(data.report || {})}`));
    } catch {
      setTestResult('Could not reach the server.');
    }
  };

  const handleExport = async () => {
    const kind = EXPORTS[activeTab];
    if (!kind) return;
    const res = await fetch(`${API_URL}/admin/export/${kind}.csv`, { headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` } });
    if (!res.ok) return;
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = `madhugrains-${kind}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminInfo');
    navigate('/admin/login');
  };

  // Contact handlers
  const handleMarkContactAsRead = async (contactId) => {
    const token = localStorage.getItem('adminToken');
    try {
      await fetch(`${API_URL}/admin/contacts/${contactId}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchContactsData(token);
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleDeleteContact = async (contactId) => {
    if (!window.confirm('Are you sure you want to delete this contact?')) return;
    const token = localStorage.getItem('adminToken');
    try {
      await fetch(`${API_URL}/admin/contacts/${contactId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelectedContact(null);
      fetchContactsData(token);
    } catch (error) {
      console.error('Error deleting contact:', error);
    }
  };

  // Order handlers
  const handleMarkOrderAsRead = async (orderId) => {
    const token = localStorage.getItem('adminToken');
    try {
      await fetch(`${API_URL}/admin/orders/${orderId}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchOrdersData(token);
    } catch (error) {
      console.error('Error marking order as read:', error);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    const token = localStorage.getItem('adminToken');
    try {
      await fetch(`${API_URL}/admin/orders/${orderId}/status?new_status=${newStatus}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchOrdersData(token);
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to delete this order?')) return;
    const token = localStorage.getItem('adminToken');
    try {
      await fetch(`${API_URL}/admin/orders/${orderId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelectedOrder(null);
      fetchOrdersData(token);
    } catch (error) {
      console.error('Error deleting order:', error);
    }
  };

  // Visitor handlers
  const handleMarkVisitorAsRead = async (visitorId) => {
    const token = localStorage.getItem('adminToken');
    try {
      await fetch(`${API_URL}/admin/visitors/${visitorId}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchVisitorsData(token);
    } catch (error) {
      console.error('Error marking visitor as read:', error);
    }
  };

  const handleDeleteVisitor = async (visitorId) => {
    if (!window.confirm('Are you sure you want to delete this inquiry?')) return;
    const token = localStorage.getItem('adminToken');
    try {
      await fetch(`${API_URL}/admin/visitors/${visitorId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelectedVisitor(null);
      fetchVisitorsData(token);
    } catch (error) {
      console.error('Error deleting visitor:', error);
    }
  };

  // Chat handlers
  const handleSelectChat = async (chat) => {
    setSelectedChat(chat);
    // Fetch full chat details with messages
    const token = localStorage.getItem('adminToken');
    try {
      const response = await fetch(`${API_URL}/admin/chat/sessions/${chat.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const chatDetail = await response.json();
      setSelectedChat(chatDetail);
    } catch (error) {
      console.error('Error fetching chat details:', error);
    }
  };

  const handleMarkChatAsRead = async (chatId) => {
    const token = localStorage.getItem('adminToken');
    try {
      await fetch(`${API_URL}/admin/chat/sessions/${chatId}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchChatsData(token);
    } catch (error) {
      console.error('Error marking chat as read:', error);
    }
  };

  const handleDeleteChat = async (chatId) => {
    if (!window.confirm('Are you sure you want to delete this chat session?')) return;
    const token = localStorage.getItem('adminToken');
    try {
      await fetch(`${API_URL}/admin/chat/sessions/${chatId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelectedChat(null);
      fetchChatsData(token);
    } catch (error) {
      console.error('Error deleting chat:', error);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      confirmed: '#3b82f6',
      processing: '#8b5cf6',
      shipped: '#06b6d4',
      delivered: '#10b981',
      cancelled: '#ef4444',
    };
    return colors[status] || '#6b7280';
  };

  const filteredOrders = orderFilter === 'all'
    ? orders
    : orders.filter(order => order.status === orderFilter);

  const filteredChats = chatFilter === 'all'
    ? chatSessions
    : chatSessions.filter(chat => chat.is_lead);

  return (
    <div className="admin-dashboard">
      {/* Mobile Menu Button */}
      <button
        className="admin-mobile-menu-btn"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-header">
          <img src="/images/logo.png" alt="Madhu Grains" className="admin-sidebar-logo" />
          {/* <h2 > Admin Panel</h2> */}
        </div>

        <nav className="admin-nav">
          <button
            className={`admin-nav-item ${activeTab === 'contacts' ? 'active' : ''}`}
            onClick={() => { setActiveTab('contacts'); setSidebarOpen(false); }}
          >
            <Inbox size={20} />
            <span>Contact Forms</span>
            {contactStats.unread_contacts > 0 && (
              <span className="nav-badge">{contactStats.unread_contacts}</span>
            )}
          </button>
          <button
            className={`admin-nav-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => { setActiveTab('orders'); setSidebarOpen(false); }}
          >
            <ShoppingCart size={20} />
            <span>Product Orders</span>
            {orderStats.unread > 0 && (
              <span className="nav-badge">{orderStats.unread}</span>
            )}
          </button>
          <button
            className={`admin-nav-item ${activeTab === 'visitors' ? 'active' : ''}`}
            onClick={() => { setActiveTab('visitors'); setSidebarOpen(false); }}
          >
            <UserPlus size={20} />
            <span>Visitor Inquiries</span>
            {visitorStats.unread > 0 && (
              <span className="nav-badge">{visitorStats.unread}</span>
            )}
          </button>
          <button
            className={`admin-nav-item ${activeTab === 'chats' ? 'active' : ''}`}
            onClick={() => { setActiveTab('chats'); setSidebarOpen(false); }}
          >
            <MessageSquare size={20} />
            <span>Chat Sessions</span>
            {chatStats.unread_sessions > 0 && (
              <span className="nav-badge">{chatStats.unread_sessions}</span>
            )}
          </button>
          {SHOW_EXTRA_TOOLS && (
          <>
          <button
            className={`admin-nav-item ${activeTab === 'tts' ? 'active' : ''}`}
            onClick={() => { setActiveTab('tts'); setSidebarOpen(false); }}
          >
            <Volume2 size={20} />
            <span>Voice Settings</span>
          </button>
          <button
            className={`admin-nav-item ${activeTab === 'llm' ? 'active' : ''}`}
            onClick={() => { setActiveTab('llm'); setSidebarOpen(false); }}
          >
            <Bot size={20} />
            <span>Chatbot AI</span>
          </button>

          <div className="admin-nav-divider"></div>

          <button
            className={`admin-nav-item ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => { setActiveTab('products'); setSidebarOpen(false); }}
          >
            <DollarSign size={20} />
            <span>Products & Pricing</span>
          </button>
          <button
            className={`admin-nav-item ${activeTab === 'invoices' ? 'active' : ''}`}
            onClick={() => { setActiveTab('invoices'); setSidebarOpen(false); }}
          >
            <Receipt size={20} />
            <span>Invoices</span>
          </button>
          </>
          )}
        </nav>

        <div className="admin-sidebar-footer">
          {adminInfo && (
            <div className="admin-user-info">
              <User size={20} />
              <span>{adminInfo.full_name || adminInfo.email}</span>
            </div>
          )}
          <button onClick={handleLogout} className="admin-logout-btn">
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div className="admin-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main Content */}
      <main className="admin-main">
        {/* Header */}
        <header className="admin-header">
          <h1>
            {activeTab === 'contacts' && 'Contact Forms'}
            {activeTab === 'orders' && 'Product Orders'}
            {activeTab === 'visitors' && 'Visitor Inquiries'}
            {activeTab === 'chats' && 'Chat Sessions'}
            {activeTab === 'tts' && 'Voice Settings (TTS)'}
            {activeTab === 'llm' && 'Chatbot AI Settings'}
            {activeTab === 'products' && 'Products & Pricing'}
            {activeTab === 'invoices' && 'Invoice Management'}
          </h1>
          <div className="admin-header-actions">
            {EXPORTS[activeTab] && (
              <button onClick={handleExport} className="admin-refresh-btn" title="Download as a spreadsheet (CSV)">
                <FileText size={18} />
                <span className="refresh-text">Download CSV</span>
              </button>
            )}
            <button
              onClick={() => fetchAllData(localStorage.getItem('adminToken'))}
              className="admin-refresh-btn"
            >
              <RefreshCw size={18} />
              <span className="refresh-text">Refresh</span>
            </button>
          </div>
        </header>

        {/* What the server is set up to do */}
        {serverStatus && (
          <div className="admin-server-status">
            {serverStatus.notifications.length ? (
              <div className="status-line ok">
                <CheckCircle size={16} />
                <span>New leads are sent to: <strong>{serverStatus.notifications.join(', ')}</strong></span>
                <button onClick={handleTestNotify} className="status-btn">Send test message</button>
                {testResult && <span className="status-note">{testResult}</span>}
              </div>
            ) : (
              <div className="status-line warn">
                <AlertCircle size={16} />
                <span>Leads are <strong>not</strong> being sent to you yet. Add Telegram or email settings on Render (see server/README.md).</span>
              </div>
            )}
            {serverStatus.storage !== 'database' && (
              <div className="status-line warn">
                <AlertCircle size={16} />
                <span>This list is temporary: the free server forgets it when it restarts. Add <code>DATABASE_URL</code> on Render to keep leads here permanently. (Telegram/email copies are not affected.)</span>
              </div>
            )}
          </div>
        )}

        {/* Stats Cards */}
        <div className="admin-stats">
          {activeTab === 'contacts' && (
            <>
              <div className="admin-stat-card">
                <div className="stat-icon total">
                  <Users size={24} />
                </div>
                <div className="stat-content">
                  <h3>{contactStats.total_contacts}</h3>
                  <p>Total Contacts</p>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="stat-icon unread">
                  <Mail size={24} />
                </div>
                <div className="stat-content">
                  <h3>{contactStats.unread_contacts}</h3>
                  <p>Unread Messages</p>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="stat-icon today">
                  <Clock size={24} />
                </div>
                <div className="stat-content">
                  <h3>{contactStats.today_contacts}</h3>
                  <p>Today's Contacts</p>
                </div>
              </div>
            </>
          )}

          {activeTab === 'orders' && (
            <>
              <div className="admin-stat-card">
                <div className="stat-icon total">
                  <ShoppingCart size={24} />
                </div>
                <div className="stat-content">
                  <h3>{orderStats.total}</h3>
                  <p>Total Orders</p>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="stat-icon unread">
                  <Clock size={24} />
                </div>
                <div className="stat-content">
                  <h3>{orderStats.pending}</h3>
                  <p>Pending Orders</p>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="stat-icon today">
                  <CheckCircle size={24} />
                </div>
                <div className="stat-content">
                  <h3>{orderStats.delivered}</h3>
                  <p>Delivered</p>
                </div>
              </div>
            </>
          )}

          {activeTab === 'visitors' && (
            <>
              <div className="admin-stat-card">
                <div className="stat-icon total">
                  <UserPlus size={24} />
                </div>
                <div className="stat-content">
                  <h3>{visitorStats.total}</h3>
                  <p>Total Inquiries</p>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="stat-icon unread">
                  <Mail size={24} />
                </div>
                <div className="stat-content">
                  <h3>{visitorStats.unread}</h3>
                  <p>Unread</p>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="stat-icon today">
                  <Clock size={24} />
                </div>
                <div className="stat-content">
                  <h3>{visitorStats.today}</h3>
                  <p>Today</p>
                </div>
              </div>
            </>
          )}

          {activeTab === 'chats' && (
            <>
              <div className="admin-stat-card">
                <div className="stat-icon total">
                  <MessageSquare size={24} />
                </div>
                <div className="stat-content">
                  <h3>{chatStats.total_sessions}</h3>
                  <p>Total Sessions</p>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
                  <UserPlus size={24} />
                </div>
                <div className="stat-content">
                  <h3>{chatStats.total_leads}</h3>
                  <p>Leads Captured</p>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="stat-icon unread">
                  <Mail size={24} />
                </div>
                <div className="stat-content">
                  <h3>{chatStats.unread_sessions}</h3>
                  <p>Unread</p>
                </div>
              </div>
              <div className="admin-stat-card">
                <div className="stat-icon today">
                  <Clock size={24} />
                </div>
                <div className="stat-content">
                  <h3>{chatStats.today_sessions}</h3>
                  <p>Today</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Order Status Filter */}
        {activeTab === 'orders' && (
          <div className="admin-filter-bar">
            <select
              value={orderFilter}
              onChange={(e) => setOrderFilter(e.target.value)}
              className="admin-filter-select"
            >
              <option value="all">All Orders ({orders.length})</option>
              <option value="pending">Pending ({orderStats.pending})</option>
              <option value="confirmed">Confirmed ({orderStats.confirmed})</option>
              <option value="processing">Processing ({orderStats.processing})</option>
              <option value="shipped">Shipped ({orderStats.shipped})</option>
              <option value="delivered">Delivered ({orderStats.delivered})</option>
              <option value="cancelled">Cancelled ({orderStats.cancelled})</option>
            </select>
          </div>
        )}

        {/* Chat Filter */}
        {activeTab === 'chats' && (
          <div className="admin-filter-bar">
            <select
              value={chatFilter}
              onChange={(e) => setChatFilter(e.target.value)}
              className="admin-filter-select"
            >
              <option value="all">All Sessions ({chatSessions.length})</option>
              <option value="leads">Leads Only ({chatStats.total_leads})</option>
            </select>
          </div>
        )}

        {/* Content Section */}
        <div className="admin-contacts-section">
          <div className="admin-contacts-header">
            <h2>
              {activeTab === 'contacts' && 'Contact Form Submissions'}
              {activeTab === 'orders' && `Product Orders (${filteredOrders.length})`}
              {activeTab === 'visitors' && 'Visitor Inquiries'}
              {activeTab === 'chats' && `Chat Sessions (${filteredChats.length})`}
            </h2>
          </div>

          {loading ? (
            <div className="admin-loading">
              <RefreshCw className="spin" size={32} />
              <p>Loading...</p>
            </div>
          ) : (
            <>
              {/* CONTACTS TAB */}
              {activeTab === 'contacts' && (
                contacts.length === 0 ? (
                  <div className="admin-empty">
                    <Inbox size={48} />
                    <h3>No contacts yet</h3>
                    <p>When someone submits a contact form, it will appear here.</p>
                  </div>
                ) : (
                  <div className="admin-contacts-grid">
                    <div className="admin-contacts-list">
                      {contacts.map((contact) => (
                        <div
                          key={contact.id}
                          className={`admin-contact-item ${!contact.is_read ? 'unread' : ''} ${
                            selectedContact?.id === contact.id ? 'selected' : ''
                          }`}
                          onClick={() => setSelectedContact(contact)}
                        >
                          <div className="contact-item-header">
                            <div className="contact-name">
                              <User size={16} />
                              <span>{contact.name}</span>
                            </div>
                            {!contact.is_read && <span className="unread-badge">New</span>}
                          </div>
                          <div className="contact-preview">
                            <p>{contact.message.substring(0, 60)}...</p>
                          </div>
                          <div className="contact-meta">
                            <span className="contact-subject">{contact.subject || 'General'}</span>
                            <span className="contact-date">{formatDate(contact.created_at)}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {selectedContact ? (
                      <div className="admin-contact-detail">
                        <div className="contact-detail-header">
                          <h3>Contact Details</h3>
                          <div className="contact-detail-actions">
                            {!selectedContact.is_read && (
                              <button onClick={() => handleMarkContactAsRead(selectedContact.id)} className="btn-mark-read">
                                <CheckCircle size={16} />
                                <span>Mark as Read</span>
                              </button>
                            )}
                            <button onClick={() => handleDeleteContact(selectedContact.id)} className="btn-delete">
                              <Trash2 size={16} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>

                        <div className="contact-detail-info">
                          <div className="detail-row">
                            <User size={18} />
                            <div>
                              <label>Name</label>
                              <p>{selectedContact.name}</p>
                            </div>
                          </div>
                          <div className="detail-row">
                            <Mail size={18} />
                            <div>
                              <label>Email</label>
                              <p><a href={`mailto:${selectedContact.email}`}>{selectedContact.email}</a></p>
                            </div>
                          </div>
                          {selectedContact.phone && (
                            <div className="detail-row">
                              <Phone size={18} />
                              <div>
                                <label>Phone</label>
                                <p><a href={`tel:${selectedContact.phone}`}>{selectedContact.phone}</a></p>
                              </div>
                            </div>
                          )}
                          <div className="detail-row">
                            <AlertCircle size={18} />
                            <div>
                              <label>Inquiry Type</label>
                              <p>{selectedContact.subject || 'General'}</p>
                            </div>
                          </div>
                          <div className="detail-row">
                            <Calendar size={18} />
                            <div>
                              <label>Submitted On</label>
                              <p>{formatDate(selectedContact.created_at)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="contact-detail-message">
                          <label><MessageSquare size={18} /> Message</label>
                          <div className="message-content">{selectedContact.message}</div>
                        </div>
                      </div>
                    ) : (
                      <div className="admin-contact-placeholder">
                        <Eye size={48} />
                        <h3>Select a contact</h3>
                        <p>Click on a contact to view details</p>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* ORDERS TAB */}
              {activeTab === 'orders' && (
                filteredOrders.length === 0 ? (
                  <div className="admin-empty">
                    <ShoppingCart size={48} />
                    <h3>No orders yet</h3>
                    <p>When someone places an order, it will appear here.</p>
                  </div>
                ) : (
                  <div className="admin-contacts-grid">
                    <div className="admin-contacts-list">
                      {filteredOrders.map((order) => (
                        <div
                          key={order.id}
                          className={`admin-contact-item ${!order.is_read ? 'unread' : ''} ${
                            selectedOrder?.id === order.id ? 'selected' : ''
                          }`}
                          onClick={() => setSelectedOrder(order)}
                        >
                          <div className="contact-item-header">
                            <div className="contact-name">
                              <Package size={16} />
                              <span>{order.product_name}</span>
                            </div>
                            {!order.is_read && <span className="unread-badge">New</span>}
                          </div>
                          <div className="contact-preview">
                            <p>{order.customer_name} - {order.packaging_size} x {order.quantity}</p>
                          </div>
                          <div className="contact-meta">
                            <span
                              className="order-status-badge"
                              style={{
                                backgroundColor: getStatusColor(order.status) + '20',
                                color: getStatusColor(order.status)
                              }}
                            >
                              {order.status}
                            </span>
                            <span className="contact-date">{formatDate(order.created_at)}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {selectedOrder ? (
                      <div className="admin-contact-detail">
                        <div className="contact-detail-header">
                          <h3>Order #{selectedOrder.id}</h3>
                          <div className="contact-detail-actions">
                            {!selectedOrder.is_read && (
                              <button onClick={() => handleMarkOrderAsRead(selectedOrder.id)} className="btn-mark-read">
                                <CheckCircle size={16} />
                                <span>Mark as Read</span>
                              </button>
                            )}
                            <button onClick={() => handleDeleteOrder(selectedOrder.id)} className="btn-delete">
                              <Trash2 size={16} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>

                        <div className="order-status-section">
                          <label>Order Status</label>
                          <select
                            value={selectedOrder.status}
                            onChange={(e) => handleUpdateOrderStatus(selectedOrder.id, e.target.value)}
                            className="order-status-select"
                            style={{ borderColor: getStatusColor(selectedOrder.status) }}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>

                        <div className="contact-detail-info">
                          <div className="detail-row">
                            <Package size={18} />
                            <div>
                              <label>Product</label>
                              <p>{selectedOrder.product_name}</p>
                            </div>
                          </div>
                          <div className="detail-row">
                            <ShoppingCart size={18} />
                            <div>
                              <label>Order Details</label>
                              <p>{selectedOrder.packaging_size} x {selectedOrder.quantity}</p>
                            </div>
                          </div>
                          <div className="detail-row">
                            <User size={18} />
                            <div>
                              <label>Customer Name</label>
                              <p>{selectedOrder.customer_name}</p>
                            </div>
                          </div>
                          <div className="detail-row">
                            <Mail size={18} />
                            <div>
                              <label>Email</label>
                              <p><a href={`mailto:${selectedOrder.customer_email}`}>{selectedOrder.customer_email}</a></p>
                            </div>
                          </div>
                          <div className="detail-row">
                            <Phone size={18} />
                            <div>
                              <label>Phone</label>
                              <p><a href={`tel:${selectedOrder.customer_phone}`}>{selectedOrder.customer_phone}</a></p>
                            </div>
                          </div>
                          {selectedOrder.customer_address && (
                            <div className="detail-row">
                              <MapPin size={18} />
                              <div>
                                <label>Delivery Address</label>
                                <p>
                                  {selectedOrder.customer_address}
                                  {selectedOrder.customer_city && `, ${selectedOrder.customer_city}`}
                                  {selectedOrder.customer_pincode && ` - ${selectedOrder.customer_pincode}`}
                                </p>
                              </div>
                            </div>
                          )}
                          <div className="detail-row">
                            <Calendar size={18} />
                            <div>
                              <label>Order Date</label>
                              <p>{formatDate(selectedOrder.created_at)}</p>
                            </div>
                          </div>
                        </div>

                        {selectedOrder.notes && (
                          <div className="contact-detail-message">
                            <label><FileText size={18} /> Notes</label>
                            <div className="message-content">{selectedOrder.notes}</div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="admin-contact-placeholder">
                        <ShoppingCart size={48} />
                        <h3>Select an order</h3>
                        <p>Click on an order to view details</p>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* VISITORS TAB */}
              {activeTab === 'visitors' && (
                visitors.length === 0 ? (
                  <div className="admin-empty">
                    <UserPlus size={48} />
                    <h3>No visitor inquiries yet</h3>
                    <p>When visitors submit the popup form, they will appear here.</p>
                  </div>
                ) : (
                  <div className="admin-contacts-grid">
                    <div className="admin-contacts-list">
                      {visitors.map((visitor) => (
                        <div
                          key={visitor.id}
                          className={`admin-contact-item ${!visitor.is_read ? 'unread' : ''} ${
                            selectedVisitor?.id === visitor.id ? 'selected' : ''
                          }`}
                          onClick={() => setSelectedVisitor(visitor)}
                        >
                          <div className="contact-item-header">
                            <div className="contact-name">
                              <User size={16} />
                              <span>{visitor.name}</span>
                            </div>
                            {!visitor.is_read && <span className="unread-badge">New</span>}
                          </div>
                          <div className="contact-preview">
                            <p>{visitor.phone} {visitor.interest && `• ${visitor.interest}`}</p>
                          </div>
                          <div className="contact-meta">
                            {visitor.source_page && (
                              <span className="contact-subject">{visitor.source_page}</span>
                            )}
                            <span className="contact-date">{formatDate(visitor.created_at)}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {selectedVisitor ? (
                      <div className="admin-contact-detail">
                        <div className="contact-detail-header">
                          <h3>Visitor Details</h3>
                          <div className="contact-detail-actions">
                            {!selectedVisitor.is_read && (
                              <button onClick={() => handleMarkVisitorAsRead(selectedVisitor.id)} className="btn-mark-read">
                                <CheckCircle size={16} />
                                <span>Mark as Read</span>
                              </button>
                            )}
                            <button onClick={() => handleDeleteVisitor(selectedVisitor.id)} className="btn-delete">
                              <Trash2 size={16} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>

                        <div className="contact-detail-info">
                          <div className="detail-row">
                            <User size={18} />
                            <div>
                              <label>Name</label>
                              <p>{selectedVisitor.name}</p>
                            </div>
                          </div>
                          <div className="detail-row">
                            <Phone size={18} />
                            <div>
                              <label>Phone</label>
                              <p><a href={`tel:${selectedVisitor.phone}`}>{selectedVisitor.phone}</a></p>
                            </div>
                          </div>
                          {selectedVisitor.email && (
                            <div className="detail-row">
                              <Mail size={18} />
                              <div>
                                <label>Email</label>
                                <p><a href={`mailto:${selectedVisitor.email}`}>{selectedVisitor.email}</a></p>
                              </div>
                            </div>
                          )}
                          {selectedVisitor.interest && (
                            <div className="detail-row">
                              <Package size={18} />
                              <div>
                                <label>Interested In</label>
                                <p style={{ textTransform: 'capitalize' }}>{selectedVisitor.interest}</p>
                              </div>
                            </div>
                          )}
                          {selectedVisitor.source_page && (
                            <div className="detail-row">
                              <FileText size={18} />
                              <div>
                                <label>Source Page</label>
                                <p>{selectedVisitor.source_page}</p>
                              </div>
                            </div>
                          )}
                          <div className="detail-row">
                            <Calendar size={18} />
                            <div>
                              <label>Submitted On</label>
                              <p>{formatDate(selectedVisitor.created_at)}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="admin-contact-placeholder">
                        <UserPlus size={48} />
                        <h3>Select an inquiry</h3>
                        <p>Click on an inquiry to view details</p>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* CHATS TAB */}
              {activeTab === 'chats' && (
                filteredChats.length === 0 ? (
                  <div className="admin-empty">
                    <MessageSquare size={48} />
                    <h3>No chat sessions yet</h3>
                    <p>When visitors chat with the bot, conversations will appear here.</p>
                  </div>
                ) : (
                  <div className="admin-contacts-grid">
                    <div className="admin-contacts-list">
                      {filteredChats.map((chat) => (
                        <div
                          key={chat.id}
                          className={`admin-contact-item ${!chat.is_read ? 'unread' : ''} ${
                            selectedChat?.id === chat.id ? 'selected' : ''
                          } ${chat.is_lead ? 'is-lead' : ''}`}
                          onClick={() => handleSelectChat(chat)}
                        >
                          <div className="contact-item-header">
                            <div className="contact-name">
                              <MessageSquare size={16} />
                              <span>{chat.visitor_name || `Session #${chat.id}`}</span>
                            </div>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              {chat.is_lead && (
                                <span className="lead-badge">
                                  Lead
                                </span>
                              )}
                              {!chat.is_read && <span className="unread-badge">New</span>}
                            </div>
                          </div>
                          <div className="contact-preview">
                            <p>
                              {chat.visitor_phone || 'No contact info'}
                              {chat.visitor_interest && ` • ${chat.visitor_interest}`}
                            </p>
                          </div>
                          <div className="contact-meta">
                            <span className="contact-subject">{chat.message_count} messages</span>
                            <span className="contact-date">{formatDate(chat.last_message_at || chat.created_at)}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {selectedChat ? (
                      <div className="admin-contact-detail">
                        <div className="contact-detail-header">
                          <h3>
                            Chat {selectedChat.is_lead && <span style={{ color: '#10b981', fontSize: '14px' }}>(Lead)</span>}
                          </h3>
                          <div className="contact-detail-actions">
                            {!selectedChat.is_read && (
                              <button onClick={() => handleMarkChatAsRead(selectedChat.id)} className="btn-mark-read">
                                <CheckCircle size={16} />
                                <span>Mark as Read</span>
                              </button>
                            )}
                            <button onClick={() => handleDeleteChat(selectedChat.id)} className="btn-delete">
                              <Trash2 size={16} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>

                        {selectedChat.visitor_name && (
                          <div className="contact-detail-info">
                            <div className="detail-row">
                              <User size={18} />
                              <div>
                                <label>Name</label>
                                <p>{selectedChat.visitor_name}</p>
                              </div>
                            </div>
                            {selectedChat.visitor_phone && (
                              <div className="detail-row">
                                <Phone size={18} />
                                <div>
                                  <label>Phone</label>
                                  <p><a href={`tel:${selectedChat.visitor_phone}`}>{selectedChat.visitor_phone}</a></p>
                                </div>
                              </div>
                            )}
                            {selectedChat.visitor_email && (
                              <div className="detail-row">
                                <Mail size={18} />
                                <div>
                                  <label>Email</label>
                                  <p><a href={`mailto:${selectedChat.visitor_email}`}>{selectedChat.visitor_email}</a></p>
                                </div>
                              </div>
                            )}
                            {selectedChat.visitor_interest && (
                              <div className="detail-row">
                                <Package size={18} />
                                <div>
                                  <label>Interested In</label>
                                  <p style={{ textTransform: 'capitalize' }}>{selectedChat.visitor_interest}</p>
                                </div>
                              </div>
                            )}
                            <div className="detail-row">
                              <Calendar size={18} />
                              <div>
                                <label>Started</label>
                                <p>{formatDate(selectedChat.created_at)}</p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Chat Messages */}
                        <div className="chat-messages-container">
                          <label><MessageSquare size={18} /> Conversation</label>
                          <div className="chat-messages-list">
                            {selectedChat.messages && selectedChat.messages.map((msg, index) => (
                              <div key={index} className={`chat-msg chat-msg-${msg.role}`}>
                                <div className="chat-msg-role">{msg.role === 'user' ? 'Visitor' : 'Bot'}</div>
                                <div className="chat-msg-content">{msg.content}</div>
                                <div className="chat-msg-time">{formatDate(msg.created_at)}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="admin-contact-placeholder">
                        <MessageSquare size={48} />
                        <h3>Select a chat</h3>
                        <p>Click on a chat session to view the conversation</p>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* TTS SETTINGS TAB */}
              {activeTab === 'tts' && <TTSSettings />}

              {/* LLM SETTINGS TAB */}
              {activeTab === 'llm' && <LLMSettings />}

              {/* PRODUCTS TAB */}
              {activeTab === 'products' && <ProductManagement />}

              {/* INVOICES TAB */}
              {activeTab === 'invoices' && <InvoiceManagement />}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
