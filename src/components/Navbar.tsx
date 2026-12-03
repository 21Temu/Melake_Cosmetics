
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  User,
  Sun,
  Moon,
  Menu,
  X,
  MessageSquare,
  ChevronDown,
  LogOut,
  Package,
  LayoutDashboard,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { useThemeStore } from '../store/useThemeStore';
import { t } from '../i18n';
import LanguageSwitcher from './LanguageSwitcher';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { items, fetchCart } = useCartStore();
  const { isDark, toggleTheme } = useThemeStore();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);

  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    }
  }, [isAuthenticated, fetchCart]);

  // Calculate total quantity of products in cart
  const cartItemCount =
    items?.reduce(
      (total, item) => total + (item?.quantity || 0),
      0
    ) || 0;

  // Close mobile menu when navigating
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsAccountMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    setIsMobileMenuOpen(false);
    setIsAccountMenuOpen(false);
  };

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }

    return location.pathname.startsWith(path);
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Shop', path: '/products' }
  ];

  const mobileLinkClass = (path: string) =>
    `flex items-center justify-between px-4 py-3.5 text-sm transition-all duration-300 ${
      isActive(path)
        ? 'text-[#a77b55] bg-[#faf7f3]'
        : 'text-[#51463e] hover:bg-[#faf7f3] hover:text-[#a77b55]'
    }`;

  return (
    <nav className="sticky top-0 z-50 w-full bg-white border-b border-[#eee8e2]">

      {/* Announcement / Brand Accent */}
      <div className="hidden sm:block bg-[#29231f] text-white">
        <div className="max-w-[1500px] mx-auto px-6 py-2 flex items-center justify-center gap-2">
          <Sparkles size={11} className="text-[#d8b99a]" />
          <p className="text-[9px] tracking-[0.25em] uppercase text-[#e9ddd1]">
            {t('Discover your beauty with Melake Mihiret Cosmetics')}
          </p>
          <Sparkles size={11} className="text-[#d8b99a]" />
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-[1500px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="h-[76px] flex items-center justify-between">

          {/* Brand Logo */}
          <Link
            to="/"
            className="flex items-center gap-3 group shrink-0"
          >
            <div className="w-10 h-10 border border-[#dfcbbb] rounded-full flex items-center justify-center group-hover:bg-[#29231f] group-hover:border-[#29231f] transition-all duration-300">
              <span className="font-serif text-xl text-[#a77b55] group-hover:text-white transition-colors">
                M
              </span>
            </div>

            <div>
              <h1 className="font-serif text-lg sm:text-2xl text-[#29231f] leading-none tracking-tight">
                Melake Mihiret
              </h1>
              <p className="text-[8px] sm:text-[9px] tracking-[0.32em] uppercase text-[#a77b55] mt-1.5">
                {t('Cosmetics')}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-10 lg:gap-12">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`relative py-2 text-[11px] tracking-[0.18em] uppercase transition-colors duration-300 ${
                  isActive(link.path)
                    ? 'text-[#a77b55]'
                    : 'text-[#655950] hover:text-[#a77b55]'
                }`}
              >
                {t(link.name)}

                {isActive(link.path) && (
                  <motion.span
                    layoutId="navbar-active"
                    className="absolute left-0 right-0 -bottom-1 h-px bg-[#a77b55]"
                    transition={{ duration: 0.3 }}
                  />
                )}
              </Link>
            ))}
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2 lg:gap-4">
            <LanguageSwitcher />

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label={t('Toggle theme')}
              title={t('Toggle theme')}
              className="w-10 h-10 flex items-center justify-center text-[#71645b] hover:text-[#a77b55] hover:bg-[#faf7f3] rounded-full transition-all"
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Messages */}
            <Link
              to="/messages"
              aria-label={t('Messages')}
              title={t('Messages')}
              className="w-10 h-10 flex items-center justify-center text-[#71645b] hover:text-[#a77b55] hover:bg-[#faf7f3] rounded-full transition-all"
            >
              <MessageSquare size={18} />
            </Link>

            {/* Shopping Cart */}
            <Link
              to="/cart"
              aria-label={t('Shopping cart')}
              className="relative w-10 h-10 flex items-center justify-center text-[#71645b] hover:text-[#a77b55] hover:bg-[#faf7f3] rounded-full transition-all"
            >
              <ShoppingBag size={19} />

              <AnimatePresence>
                {cartItemCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-[#a77b55] text-white text-[9px] font-medium rounded-full"
                  >
                    {cartItemCount > 99 ? '99+' : cartItemCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>

            {/* Account */}
            {isAuthenticated ? (
              <div className="relative ml-1">
                <button
                  onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
                  onBlur={(e) => {
                    if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) {
                      setIsAccountMenuOpen(false);
                    }
                  }}
                  className="flex items-center gap-2 border border-[#e9e0d8] hover:border-[#c9aa91] px-3 py-2 rounded-full transition-all"
                >
                  <div className="w-7 h-7 rounded-full bg-[#f6eee7] flex items-center justify-center">
                    <User size={15} className="text-[#a77b55]" />
                  </div>

                  <span className="text-[11px] text-[#51463e] max-w-[85px] truncate">
                    {user?.username || t('Account')}
                  </span>

                  <ChevronDown
                    size={13}
                    className={`text-[#a77b55] transition-transform ${
                      isAccountMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {isAccountMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      transition={{ duration: 0.2 }}
                      className="absolute right-0 top-full mt-3 w-60 bg-white border border-[#eee8e2] shadow-[0_15px_50px_rgba(41,35,31,0.10)] py-3"
                    >
                      <div className="px-5 pb-3 border-b border-[#eee8e2]">
                        <p className="font-serif text-lg text-[#29231f] truncate">
                          {user?.username || t('My Account')}
                        </p>
                        <p className="text-[10px] uppercase tracking-[0.15em] text-[#a77b55] mt-1">
                          {t('Welcome back')}
                        </p>
                      </div>

                      <Link
                        to="/profile"
                        className="flex items-center gap-3 px-5 py-3 text-sm text-[#655950] hover:bg-[#faf7f3] hover:text-[#a77b55] transition-colors"
                      >
                        <User size={16} />
                        {t('My Profile')}
                      </Link>

                      <Link
                        to="/orders"
                        className="flex items-center gap-3 px-5 py-3 text-sm text-[#655950] hover:bg-[#faf7f3] hover:text-[#a77b55] transition-colors"
                      >
                        <Package size={16} />
                        {t('My Orders')}
                      </Link>

                      {user?.is_superuser && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-3 px-5 py-3 text-sm text-[#a77b55] hover:bg-[#faf7f3] transition-colors"
                        >
                          <LayoutDashboard size={16} />
                          {t('Admin Dashboard')}
                        </Link>
                      )}

                      <div className="border-t border-[#eee8e2] mt-2 pt-2">
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-3 w-full px-5 py-3 text-sm text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <LogOut size={16} />
                          {t('Sign Out')}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                to="/login"
                className="ml-2 px-6 py-3 bg-[#29231f] text-white text-[10px] tracking-[0.2em] uppercase hover:bg-[#a77b55] transition-colors duration-300"
              >
                {t('Sign In')}
              </Link>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex md:hidden items-center gap-1">
            <LanguageSwitcher mobile />
            {!isAuthenticated && (
              <Link
                to="/login"
                aria-label={t('Sign in')}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#29231f] px-2 text-[8px] font-semibold uppercase tracking-normal text-white transition hover:bg-[#a77b55] min-[390px]:px-2.5"
              >
                <User size={14} />
                <span className="hidden whitespace-nowrap min-[360px]:inline">{t('Sign in')}</span>
              </Link>
            )}

            {/* Theme */}
            <button
              onClick={toggleTheme}
              aria-label={t('Toggle theme')}
              className="hidden h-10 w-10 items-center justify-center text-[#71645b] hover:text-[#a77b55] min-[440px]:flex"
            >
              {isDark ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            {/* Cart */}
            <Link
              to="/cart"
              aria-label={t('Shopping cart')}
              className="relative w-10 h-10 flex items-center justify-center text-[#71645b] hover:text-[#a77b55]"
            >
              <ShoppingBag size={19} />

              {cartItemCount > 0 && (
                <span className="absolute top-0 right-0 min-w-[17px] h-[17px] px-1 flex items-center justify-center bg-[#a77b55] text-white text-[9px] rounded-full">
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>

            {/* Menu Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? t('Close menu') : t('Open menu')}
              aria-expanded={isMobileMenuOpen}
              className="w-10 h-10 flex items-center justify-center text-[#29231f] hover:text-[#a77b55] transition-colors"
            >
              {isMobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="md:hidden overflow-hidden bg-white border-t border-[#eee8e2]"
          >
            <div className="px-5 py-5">

              {/* Mobile Welcome */}
              <div className="pb-5 mb-3 border-b border-[#eee8e2]">
                <p className="font-serif text-2xl text-[#29231f]">
                  {t('Discover Beauty')}
                </p>
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#a77b55] mt-2">
                  Melake Mihiret                   {t('Cosmetics')}
                </p>
              </div>

              {/* Main Links */}
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={mobileLinkClass(link.path)}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {t(link.name)}
                  <span className="text-[#c9b5a3]">→</span>
                </Link>
              ))}

              <Link
                to="/messages"
                className={mobileLinkClass('/messages')}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="flex items-center gap-3">
                  <MessageSquare size={17} />
                  {t('Messages')}
                </span>
                <span className="text-[#c9b5a3]">→</span>
              </Link>

              {/* Authenticated User Links */}
              {isAuthenticated ? (
                <>
                  <div className="border-t border-[#eee8e2] my-3" />

                  <Link
                    to="/profile"
                    className={mobileLinkClass('/profile')}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <span className="flex items-center gap-3">
                      <User size={17} />
                      {t('My Profile')}
                    </span>
                    <span className="text-[#c9b5a3]">→</span>
                  </Link>

                  <Link
                    to="/orders"
                    className={mobileLinkClass('/orders')}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <span className="flex items-center gap-3">
                      <Package size={17} />
                      {t('My Orders')}
                    </span>
                    <span className="text-[#c9b5a3]">→</span>
                  </Link>

                  {user?.is_superuser && (
                    <Link
                      to="/admin"
                      className="flex items-center justify-between px-4 py-3.5 text-sm text-[#a77b55] hover:bg-[#faf7f3] transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <span className="flex items-center gap-3">
                        <LayoutDashboard size={17} />
                        {t('Admin Dashboard')}
                      </span>
                      <span>→</span>
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 w-full px-4 py-3.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <LogOut size={17} />
                    {t('Sign Out')}
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center justify-center gap-3 mt-5 py-4 bg-[#29231f] text-white text-[10px] uppercase tracking-[0.2em] hover:bg-[#a77b55] transition-colors"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <User size={16} />
                  {t('Sign In / Register')}
                </Link>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="mt-4 flex w-full items-center gap-3 rounded-xl border border-[#eee8e2] px-4 py-3.5 text-sm text-[#71645b] transition-colors hover:bg-[#faf7f3]"
              >
                {isDark ? <Sun size={17} /> : <Moon size={17} />}
                {t('Switch to {mode} mode', { mode: t(isDark ? 'light' : 'dark') })}
              </button>

              {/* Mobile Brand Footer */}
              <div className="mt-6 pt-5 border-t border-[#eee8e2] text-center">
                <p className="font-serif text-lg text-[#a77b55]">
                  Melake Mihiret
                </p>
                <p className="text-[8px] uppercase tracking-[0.3em] text-[#a49a91] mt-1">
                  {t('Beauty • Elegance • Confidence')}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
