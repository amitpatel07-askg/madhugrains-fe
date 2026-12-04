import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { LanguageProvider } from './context/LanguageContext';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import Home from './pages/Home/Home';
import About from './pages/About/About';
import Products from './pages/Products/Products';
import Philosophy from './pages/Philosophy/Philosophy';
import Contact from './pages/Contact/Contact';
import AdminLogin from './pages/Admin/AdminLogin';
import AdminDashboard from './pages/Admin/AdminDashboard';
import ChatBot from './components/ChatBot';
import VisitorPopup from './components/VisitorPopup';
import LanguagePopup from './components/LanguagePopup/LanguagePopup';
import { wakeApi } from './lib/api';
import './styles/App.css';

// Scroll to top on route change
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

// Layout wrapper for public pages
function PublicLayout({ children }) {
  return (
    <>
      <Header />
      <main className="main-content">{children}</main>
      <Footer />
      <ChatBot />
      <VisitorPopup />
      <LanguagePopup />
    </>
  );
}

function App() {
  const location = useLocation();

  // The free backend sleeps when idle; wake it as soon as someone opens the site so forms send quickly.
  useEffect(() => { wakeApi(); }, []);
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <HelmetProvider>
      <LanguageProvider>
        <div className="app">
          <ScrollToTop />
          {isAdminRoute ? (
            // Admin routes without header/footer
            <Routes>
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin" element={<AdminLogin />} />
            </Routes>
          ) : (
            // Public routes with header/footer
            <PublicLayout>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/products" element={<Products />} />
                <Route path="/philosophy" element={<Philosophy />} />
                <Route path="/contact" element={<Contact />} />
              </Routes>
            </PublicLayout>
          )}
        </div>
      </LanguageProvider>
    </HelmetProvider>
  );
}

export default App;
