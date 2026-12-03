
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { toast } from '../components/MessageModal';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Phone,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { t } from '../i18n';

export default function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirm_password: '',
    full_name: '',
    phone_number: '+251',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;

    if (name === 'phone_number') {
      let phoneValue = value;

      if (!phoneValue || phoneValue === '') {
        phoneValue = '+251';
      } else if (!phoneValue.startsWith('+251')) {
        if (/^[0-9]+$/.test(phoneValue)) {
          phoneValue = '+251' + phoneValue;
        } else if (!phoneValue.includes('+251')) {
          phoneValue = '+251';
        }
      }

      setFormData((prev) => ({
        ...prev,
        [name]: phoneValue,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handlePhoneFocus = (
    e: React.FocusEvent<HTMLInputElement>
  ) => {
    const input = e.target;

    window.setTimeout(() => {
      input.setSelectionRange(
        input.value.length,
        input.value.length
      );
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isLoading) return;

    if (formData.password !== formData.confirm_password) {
      toast.error(t('Passwords do not match'));
      return;
    }

    if (formData.password.length < 8) {
      toast.error(t('Password must be at least 8 characters'));
      return;
    }

    const phoneRegex = /^\+251[0-9]{9}$/;

    if (!phoneRegex.test(formData.phone_number)) {
      toast.error(
        t('Phone number must be in format: +251XXXXXXXXX')
      );
      return;
    }

    setIsLoading(true);

    try {
      const registerData = {
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
        full_name: formData.full_name.trim(),
        phone_number: formData.phone_number.trim(),
      };

      const response = await apiClient.post(
        'users/register/',
        registerData
      );

      console.log('Registration response:', response.data);

      toast.success(
        t('Account created successfully! Please login.')
      );

      navigate('/login');
    } catch (error: any) {
      console.error(
        'Registration error:',
        error.response?.data || error
      );

      if (error.response?.data) {
        const errors = error.response.data;

        if (typeof errors === 'string') {
          const isHtml = /<!doctype html|<html[\s>]/i.test(
            errors
          );

          toast.error(
            isHtml
              ? 'A server error occurred. Please try again later.'
              : t(errors)
          );
        } else if (errors.username) {
          toast.error(t('Username: {message}', { message: errors.username }));
        } else if (errors.email) {
          toast.error(t('Email: {message}', { message: errors.email }));
        } else if (errors.phone_number) {
          toast.error(t('Phone: {message}', { message: errors.phone_number }));
        } else if (errors.password) {
          toast.error(t('Password: {message}', { message: errors.password }));
        } else if (errors.detail) {
          toast.error(t(errors.detail));
        } else {
          toast.error(
            t('Registration failed. Please check your information.')
          );
        }
      } else {
        toast.error(
          t('Failed to connect to server. Please try again.')
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass =
    'w-full pl-12 pr-4 py-3.5 bg-[#fdfcfb] border border-[#e9dfd5] text-sm text-[#29231f] placeholder:text-stone-400 outline-none transition-all focus:border-[#a77b55] focus:ring-2 focus:ring-[#a77b55]/10';

  const labelClass =
    'block text-[10px] uppercase tracking-[0.2em] font-semibold text-[#806044] mb-2.5';

  return (
    <div className="min-h-screen bg-[#fdfcfb] flex items-center justify-center px-4 py-12 sm:py-16 relative overflow-hidden">

      {/* Decorative Background */}
      <div className="absolute top-0 left-0 w-80 h-80 bg-[#f2e8de] rounded-full blur-[110px] opacity-60 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-[#eadbcd] rounded-full blur-[120px] opacity-40 pointer-events-none" />

      <div className="relative z-10 w-full max-w-6xl grid lg:grid-cols-2 bg-white border border-[#eee7e0] shadow-[0_20px_80px_rgba(41,35,31,0.07)] overflow-hidden">

        {/* Left Brand Section */}
        <div className="hidden lg:flex flex-col justify-between relative min-h-[850px] bg-[#29231f] p-12 xl:p-16 overflow-hidden">

          <div className="absolute inset-0 opacity-20 pointer-events-none">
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
              {t('Your beauty journey starts here')}
            </span>

            <h1 className="font-serif text-5xl xl:text-6xl text-white leading-[1.15] mt-6 mb-7">
              {t('Create Your')}
              <span className="block italic text-[#c9a789]">
                {t('Beauty Story.')}
              </span>
            </h1>

            <p className="text-stone-300 text-sm leading-8 max-w-sm">
              {t('Join our community and discover carefully selected beauty and cosmetic essentials for your everyday routine.')}
            </p>

            <div className="mt-12 space-y-6">
              {[
                'A personalized shopping experience',
                'Easy order tracking',
                'A collection of beauty essentials',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3"
                >
                  <CheckCircle2
                    size={18}
                    className="text-[#c9a789]"
                  />
                  <span className="text-sm text-stone-300">
                    {t(item)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-3 text-stone-400 text-xs">
            <ShieldCheck size={17} className="text-[#c9a789]" />
            {t('Your information is handled securely')}
          </div>
        </div>

        {/* Registration Form */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-12 xl:px-16"
        >

          {/* Mobile Brand */}
          <div className="lg:hidden text-center mb-9">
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

          <div className="mb-8">
            <div className="flex items-center gap-2 text-[#a77b55] mb-4">
              <span className="w-7 h-px bg-[#a77b55]" />
              <span className="text-[10px] uppercase tracking-[0.3em] font-semibold">
                {t('Join our community')}
              </span>
            </div>

            <h2 className="font-serif text-4xl sm:text-5xl text-[#29231f]">
              {t('Create Account')}
            </h2>

            <p className="text-sm text-stone-500 mt-3 leading-6">
              {t('Create your account and begin your beauty journey with us.')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Username */}
            <div>
              <label htmlFor="username" className={labelClass}>
                {t('Username')}
              </label>

              <div className="relative">
                <User
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a77b55]"
                />

                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  placeholder={t('Choose a username')}
                  value={formData.username}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label htmlFor="full_name" className={labelClass}>
                {t('Full Name')}
              </label>

              <div className="relative">
                <User
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a77b55]"
                />

                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  required
                  placeholder={t('Enter your full name')}
                  value={formData.full_name}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className={labelClass}>
                {t('Email Address')}
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a77b55]"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder={t('Enter your email')}
                  value={formData.email}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone_number" className={labelClass}>
                {t('Phone Number')}
              </label>

              <div className="relative">
                <Phone
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a77b55]"
                />

                <input
                  id="phone_number"
                  name="phone_number"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  onFocus={handlePhoneFocus}
                  placeholder="+251912345678"
                  value={formData.phone_number}
                  onChange={handleInputChange}
                  className={inputClass}
                />
              </div>

              <p className="text-[11px] text-stone-400 mt-2 ml-1">
                {t('Ethiopian format: +251 followed by 9 digits')}
              </p>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className={labelClass}>
                {t('Password')}
              </label>

              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a77b55]"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  placeholder={t('Create a password')}
                  value={formData.password}
                  onChange={handleInputChange}
                  className={`${inputClass} pr-12`}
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
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              <p className="text-[11px] text-stone-400 mt-2 ml-1">
                {t('Use at least 8 characters.')}
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="confirm_password"
                className={labelClass}
              >
                {t('Confirm Password')}
              </label>

              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a77b55]"
                />

                <input
                  id="confirm_password"
                  name="confirm_password"
                  type={
                    showConfirmPassword ? 'text' : 'password'
                  }
                  autoComplete="new-password"
                  required
                  placeholder={t('Enter your password again')}
                  value={formData.confirm_password}
                  onChange={handleInputChange}
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword((visible) => !visible)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#a77b55] transition-colors"
                  aria-label={
                    showConfirmPassword
                      ? t('Hide confirm password')
                      : t('Show confirm password')
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 bg-[#29231f] text-white py-4 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#a77b55] transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed group"
            >
              {isLoading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t('Creating account...')}
                </>
              ) : (
                <>
                  {t('Create Account')}
                  <ArrowRight
                    size={17}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </>
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="mt-8 pt-6 border-t border-[#eee7e0] text-center">
            <p className="text-sm text-stone-500">
              {t('Already have an account?')}{' '}
              <Link
                to="/login"
                className="text-[#a77b55] font-semibold hover:text-[#806044] transition-colors"
              >
                {t('Sign in')}
              </Link>
            </p>
          </div>

          <div className="mt-7 flex items-center justify-center gap-2 text-stone-400">
            <Lock size={12} />
            <span className="text-[10px] tracking-wide">
              {t('Secure registration')}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
