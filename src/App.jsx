import React, { Suspense, lazy, useEffect } from 'react';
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
import Difference from './pages/Difference/Difference';
import AttaCalculator from './pages/AttaCalculator/AttaCalculator';
import ProductDetail from './pages/SeoPages/ProductDetail';
import Wholesale from './pages/SeoPages/Wholesale';
import Faq from './pages/SeoPages/Faq';
import Privacy from './pages/SeoPages/Privacy';
import NotFound from './pages/SeoPages/NotFound';
import BlogIndex from './pages/Blog/BlogIndex';
import BlogPost from './pages/Blog/BlogPost';
import ChatBot from './components/ChatBot';
import VisitorPopup from './components/VisitorPopup';
import LanguagePopup from './components/LanguagePopup/LanguagePopup';
import { wakeApi } from './lib/api';
import { CartProvider } from './shop/CartContext';
import CartDrawer from './shop/CartDrawer';
import './styles/App.css';

// Admin screens are loaded only when someone opens /admin, so customers never download them.
const AdminLogin = lazy(() => import('./pages/Admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard'));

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
      <CartDrawer />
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
        <CartProvider>
        <div className="app">
          <ScrollToTop />
          {isAdminRoute ? (
            // Admin routes without header/footer
            <Suspense fallback={null}>
              <Routes>
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin" element={<AdminLogin />} />
              </Routes>
            </Suspense>
          ) : (
            // Public routes with header/footer
            <PublicLayout>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/products" element={<Products />} />
                <Route path="/our-difference" element={<Difference />} />
                <Route path="/atta-calculator" element={<AttaCalculator />} />
                <Route path="/wholesale" element={<Wholesale />} />
                <Route path="/faq" element={<Faq />} />
                <Route path="/privacy-policy" element={<Privacy />} />
                <Route path="/blog" element={<BlogIndex />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/philosophy" element={<Philosophy />} />
                <Route path="/contact" element={<Contact />} />
                {/* Product pages live at the top level (/chakki-atta); unknown slugs show the not-found page. */}
                <Route path="/:slug" element={<ProductDetail />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </PublicLayout>
          )}
        </div>
        </CartProvider>
      </LanguageProvider>
    </HelmetProvider>
  );
}

export default App;
