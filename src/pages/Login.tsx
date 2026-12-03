
import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { apiClient } from '../api/client';
import { toast } from '../components/MessageModal';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  User,
  Sparkles,
  ShieldCheck,
  Construction,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { t } from '../i18n';

export default function Login({ maintenanceMessage }: { maintenanceMessage?: string }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim() || !password) {
      toast.error(t('Please enter your username and password.'));
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiClient.post('users/login/', {
        username: username.trim(),
        password,
      });

      let token = null;

      if (response.data.token) {
        token = response.data.token;
      } else if (response.data.access) {
        token = response.data.access;
      } else if (response.data.key) {
        token = response.data.key;
      }

      if (!token) {
        toast.error(t('Invalid server response. No authentication token found.'));
        return;
      }

      let userData = response.data.user;

      if (!userData) {
        userData = {
          id: response.data.id,
          username: response.data.username,
          email: response.data.email,
          full_name: response.data.full_name || username,
          phone_number: response.data.phone_number || '',
          is_staff: response.data.is_staff || false,
          is_superuser: response.data.is_superuser || false,
        };
      }

      login(userData, token);

      toast.success(t('Welcome back! You are now signed in.'));

      // Allow the auth store to persist the token.
      await new Promise((resolve) => setTimeout(resolve, 200));

      const storedToken = localStorage.getItem('token');

      if (storedToken) {
        try {
          const { useCartStore } = await import(
            '../store/useCartStore'
          );

          await useCartStore.getState().fetchCart();
        } catch (cartError) {
          console.error('Cart fetching error:', cartError);
        }

        navigate(userData.is_superuser ? '/admin' : from, { replace: true });
      } else {
        toast.error(t('Login succeeded, but the token was not stored.'));
        navigate('/');
      }
    } catch (error: any) {
      console.error('Login error:', error.response?.data || error);

      toast.error(
        error.response?.data?.error ||
          error.response?.data?.detail ||
          t(error.response?.data?.message || 'Invalid username or password')
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fdfcfb] flex items-center justify-center px-4 py-16 sm:py-20 relative overflow-hidden">

      {/* Decorative Background */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-[#f2e8de] rounded-full blur-[100px] opacity-60 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-[#eadbcd] rounded-full blur-[110px] opacity-40 pointer-events-none" />

      <div className="relative z-10 w-full max-w-6xl grid lg:grid-cols-2 bg-white border border-[#eee7e0] shadow-[0_20px_80px_rgba(41,35,31,0.07)] overflow-hidden">

        {/* Left Side - Brand Section */}
        <div className="hidden lg:flex flex-col justify-between relative min-h-[680px] bg-[#29231f] p-12 xl:p-16 overflow-hidden">

          <div className="absolute inset-0 opacity-20">
            <div className="absolute -top-20 -right-20 w-96 h-96 border border-[#c9a789] rounded-full" />
            <div className="absolute -top-10 -right-10 w-80 h-80 border border-[#c9a789] rounded-full" />
            <div className="absolute -bottom-32 -left-20 w-96 h-96 border border-[#c9a789] rounded-full" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 border border-[#b99473] flex items-center justify-center">
                <Sparkles size={21} className="text-[#c9a789]" />
              </div>

              <div>
                <h2 className="font-serif text-xl text-white tracking-wide">
                  Melake Mihiret
                </h2>
                <p className="text-[9px] uppercase tracking-[0.3em] text-[#c9a789]">
                  {t('Cosmetics')}
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 max-w-md">
            <span className="text-[10px] uppercase tracking-[0.35em] text-[#c9a789] font-semibold">
              {t('Beauty begins with confidence')}
            </span>

            <h1 className="font-serif text-5xl xl:text-6xl text-white leading-[1.15] mt-6 mb-7">
              {t('Discover Your')}
              <span className="block italic text-[#c9a789]">
                {t('Natural Beauty.')}
              </span>
            </h1>

            <p className="text-stone-300 text-sm leading-8 max-w-sm">
              {t('Welcome to a world of carefully selected cosmetics and beauty essentials. Sign in to continue your shopping experience.')}
            </p>

            <div className="mt-10 flex items-center gap-4">
              <div className="w-12 h-px bg-[#c9a789]" />
              <span className="text-[10px] uppercase tracking-[0.25em] text-stone-400">
                {t('Elegance in every detail')}
              </span>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-3 text-stone-400 text-xs">
            <ShieldCheck size={17} className="text-[#c9a789]" />
            {t('Secure account access')}
          </div>
        </div>

        {/* Right Side - Login Form */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-14 xl:px-20"
        >
          {/* Mobile Brand */}
          <div className="lg:hidden text-center mb-10">
            <div className="w-12 h-12 mx-auto border border-[#d9c5b2] flex items-center justify-center mb-3">
              <Sparkles size={22} className="text-[#a77b55]" />
            </div>

            <h2 className="font-serif text-xl text-[#29231f]">
              Melake Mihiret
            </h2>

            <p className="text-[9px] uppercase tracking-[0.3em] text-[#a77b55] mt-1">
              {t('Cosmetics')}
            </p>
          </div>

          <div className="mb-9">
            <div className="flex items-center gap-2 text-[#a77b55] mb-4">
              <span className="w-7 h-px bg-[#a77b55]" />
              <span className="text-[10px] uppercase tracking-[0.3em] font-semibold">
                {t('Welcome back')}
              </span>
            </div>

            <h2 className="font-serif text-4xl sm:text-5xl text-[#29231f]">
              {t('Sign In')}
            </h2>

            <p className="text-sm text-stone-500 mt-4 leading-6">
              {t('Enter your account details to access your personal shopping experience.')}
            </p>
            {maintenanceMessage && (
              <div className="mt-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left">
                <Construction size={18} className="mt-0.5 shrink-0 text-amber-700" />
                <div>
                  <p className="text-xs font-semibold text-amber-900">{t('Store maintenance')}</p>
                  <p className="mt-1 text-xs leading-5 text-amber-800">{maintenanceMessage}</p>
                  <p className="mt-2 text-[10px] leading-4 text-amber-700">{t('Customer sign-in and shopping are paused. Superadmins can still sign in to manage the store.')}</p>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Username */}
            <div>
              <label
                htmlFor="username"
                className="block text-[10px] uppercase tracking-[0.2em] font-semibold text-[#806044] mb-3"
              >
                {t('Username')}
              </label>

              <div className="relative">
                <User
                  size={18}
                  strokeWidth={1.5}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a77b55]"
                />

                <input
                  id="username"
                  type="text"
                  placeholder={t('Enter your username')}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  className="w-full pl-12 pr-4 py-4 bg-[#fdfcfb] border border-[#e9dfd5] text-sm text-[#29231f] placeholder:text-stone-400 outline-none transition-all focus:border-[#a77b55] focus:ring-2 focus:ring-[#a77b55]/10"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-[10px] uppercase tracking-[0.2em] font-semibold text-[#806044] mb-3"
              >
                {t('Password')}
              </label>

              <div className="relative">
                <Lock
                  size={18}
                  strokeWidth={1.5}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a77b55]"
                />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t('Enter your password')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full pl-12 pr-12 py-4 bg-[#fdfcfb] border border-[#e9dfd5] text-sm text-[#29231f] placeholder:text-stone-400 outline-none transition-all focus:border-[#a77b55] focus:ring-2 focus:ring-[#a77b55]/10"
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((visible) => !visible)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#a77b55] transition-colors"
                  aria-label={
                    t(showPassword ? 'Hide password' : 'Show password')
                  }
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 bg-[#29231f] text-white py-4 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#a77b55] transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed group"
            >
              {isLoading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t('Signing in...')}
                </>
              ) : (
                <>
                  {t('Sign In')}
                  <ArrowRight
                    size={17}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </>
              )}
            </button>
          </form>

          {/* Register Link */}
          <div className="mt-9 pt-7 border-t border-[#eee7e0] text-center">
            <p className="text-sm text-stone-500">
              {t("Don't have an account?")}{' '}
              <Link
                to="/register"
                className="text-[#a77b55] font-semibold hover:text-[#806044] transition-colors"
              >
                {t('Create account')}
              </Link>
            </p>
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-stone-400">
            <Lock size={12} />
            <span className="text-[10px] tracking-wide">
              {t('Your account information is protected')}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
