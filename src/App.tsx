/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Link } from 'react-router-dom';
import { Construction } from 'lucide-react';
import { useAuthStore } from './store/useAuthStore';
import { useThemeStore } from './store/useThemeStore';
import { useLanguageStore } from './store/useLanguageStore';
import { apiClient } from './api/client';
import { MessageModalHost } from './components/MessageModal';
import { t } from './i18n';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import ChatAssistant from './components/ChatAssistant';

// Pages
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';
import Admin from './pages/Admin';
import Messages from './pages/Messages';


export default function App() {
  const { checkAuth } = useAuthStore();
  const { isDark } = useThemeStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

function AppRoutes() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const { user } = useAuthStore();
  const language = useLanguageStore((state) => state.language);
  const [maintenance, setMaintenance] = useState<{
    maintenance_mode: boolean;
    maintenance_message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    apiClient.get('system/status/')
      .then((response) => {
        if (active) setMaintenance(response.data);
      })
      .catch((error) => {
        console.error('Unable to check store maintenance status:', error);
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const customerMaintenance =
    maintenance?.maintenance_mode === true && !user?.is_superuser;

  return (
      <div className="flex flex-col min-h-screen bg-background text-foreground transition-colors duration-300">
        {!isAdminRoute && <Navbar />}
        <main className="flex-grow">
          {customerMaintenance && location.pathname !== '/login' ? (
            <MaintenancePage message={maintenance.maintenance_message} />
          ) : <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            
            {/* Handle both slug and id for product detail */}
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/products/:slug" element={<ProductDetail />} />
            
            <Route path="/login" element={<Login maintenanceMessage={maintenance?.maintenance_mode ? maintenance.maintenance_message : undefined} />} />
            <Route path="/register" element={<Register />} />
            
            <Route path="/cart" element={
              <ProtectedRoute>
                <Cart />
              </ProtectedRoute>
            } />
            <Route path="/checkout" element={
              <ProtectedRoute>
                <Checkout />
              </ProtectedRoute>
            } />
            <Route path="/orders" element={
              <ProtectedRoute>
                <Orders />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
            
            <Route path="/admin/*" element={
              <ProtectedRoute requireSuperuser={true}>
                <Admin />
              </ProtectedRoute>
            } />
            <Route path="/messages" element={
  <ProtectedRoute>
    <Messages />
  </ProtectedRoute>
} />
          </Routes>}
        </main>
        {!isAdminRoute && <Footer />}
        <MessageModalHost />
        <ChatAssistant />
      </div>
  );
}

function MaintenancePage({ message }: { message: string }) {
  return (
    <section className="flex min-h-[75vh] items-center justify-center bg-[#fbfaf9] px-5 py-16">
      <div className="max-w-xl text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <Construction size={28} />
        </span>
        <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9b6972]">{t('Melake Mihiret Cosmetics')}</p>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-slate-900 sm:text-4xl">{t('We’ll be back soon')}</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-slate-500">{message}</p>
        <Link to="/login" className="mt-8 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#29231f] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#7b4b55]">
          {t('Admin sign in')}
        </Link>
      </div>
    </section>
  );
}