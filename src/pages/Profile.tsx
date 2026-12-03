
import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { toast } from '../components/MessageModal';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  Save,
  Shield,
  Bell,
  LogOut,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Eye,
  EyeOff,
  Settings as SettingsIcon,
  ArrowRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { t } from '../i18n';

type TabId = 'profile' | 'security' | 'notifications';

export default function Settings() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabId>('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [profileForm, setProfileForm] = useState({
    full_name: '',
    username: '',
    email: '',
    phone_number: '',
    address: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || '',
        username: user.username || '',
        email: user.email || '',
        phone_number: user.phone_number || '',
        address: user.address || '',
      });
    }
  }, [user]);

  const handleProfileChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
  };

  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user?.id) {
      toast.error(t('User information is unavailable'));
      return;
    }

    setIsSaving(true);

    try {
      const response = await apiClient.patch(
        `users/${user.id}/update_profile/`,
        profileForm
      );

      const updatedUser = response.data.user || response.data;

      localStorage.setItem('user', JSON.stringify(updatedUser));
      useAuthStore.setState({ user: updatedUser });

      toast.success(t('Your profile has been updated successfully.'));
    } catch (error: any) {
      console.error('Profile update error:', error);

      const errors = error.response?.data;

      if (errors && typeof errors === 'object') {
        Object.entries(errors).forEach(([key, value]) => {
          const message = Array.isArray(value)
            ? value.join(', ')
            : typeof value === 'string'
              ? value
              : JSON.stringify(value);

          toast.error(`${key}: ${message}`);
        });
      } else {
        toast.error(t('Unable to update your profile. Please try again.'));
      }
    } finally {
      setIsSaving(false);
    }
  };

  const updatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error(t('Your new passwords do not match.'));
      return;
    }

    if (passwordForm.new_password.length < 6) {
      toast.error(t('Password must contain at least 6 characters.'));
      return;
    }

    if (passwordForm.current_password === passwordForm.new_password) {
      toast.error(t('Your new password must be different.'));
      return;
    }

    setIsSaving(true);

    try {
      await apiClient.post('users/change_password/', {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });

      toast.success(t('Your password has been changed successfully.'));

      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
    } catch (error: any) {
      console.error('Password change error:', error);

      toast.error(
        error.response?.data?.message ||
        error.response?.data?.detail ||
        t('Unable to change your password. Please try again.')
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    toast.success(t('You have been signed out.'));
  };

  const tabs = [
    {
      id: 'profile' as TabId,
      label: 'Personal Information',
      description: 'Manage your personal details',
      icon: User,
    },
    {
      id: 'security' as TabId,
      label: 'Security',
      description: 'Password and account protection',
      icon: Shield,
    },
    {
      id: 'notifications' as TabId,
      label: 'Notifications',
      description: 'Notification preferences',
      icon: Bell,
      comingSoon: true,
    },
  ];

  const inputClass =
    'w-full rounded-xl border border-[#e9e1d9] bg-[#fdfcfb] px-4 py-3 text-sm text-[#29231f] placeholder:text-[#b8afa7] outline-none transition-all duration-300 focus:border-[#a77b55] focus:bg-white focus:ring-4 focus:ring-[#a77b55]/10';

  const labelClass =
    'mb-2 block text-[11px] font-semibold uppercase tracking-[1.5px] text-[#776c63]';

  const passwordFields = [
    {
      name: 'current_password',
      label: 'Current Password',
      value: passwordForm.current_password,
      show: showCurrentPassword,
      toggle: () => setShowCurrentPassword(!showCurrentPassword),
    },
    {
      name: 'new_password',
      label: 'New Password',
      value: passwordForm.new_password,
      show: showNewPassword,
      toggle: () => setShowNewPassword(!showNewPassword),
    },
    {
      name: 'confirm_password',
      label: 'Confirm New Password',
      value: passwordForm.confirm_password,
      show: showConfirmPassword,
      toggle: () => setShowConfirmPassword(!showConfirmPassword),
    },
  ];

  return (
    <div className="min-h-screen bg-[#faf8f5] pb-20 pt-10 sm:pt-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Page Heading */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div className="mb-3 flex items-center gap-2 text-[#a77b55]">
            <Sparkles size={15} />
            <span className="text-[10px] font-semibold uppercase tracking-[3px]">
              {t('Your Account')}
            </span>
          </div>

          <h1 className="font-serif text-4xl text-[#29231f] sm:text-5xl">
            {t('Account Settings')}
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-[#8b8178]">
            {t('Personalize your experience and manage your account information in one place.')}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">

          {/* Sidebar */}
          <motion.aside
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            className="overflow-hidden rounded-2xl border border-[#eee7df] bg-white shadow-[0_8px_35px_rgba(70,50,30,0.035)]"
          >
            {/* User Card */}
            <div className="border-b border-[#f0eae4] p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#f5eee7] text-[#a77b55]">
                  <User size={25} strokeWidth={1.5} />
                </div>

                <div className="min-w-0">
                  <h3 className="truncate font-serif text-lg text-[#29231f]">
                    {user?.full_name || user?.username || t('Your Account')}
                  </h3>

                  <p className="mt-1 truncate text-xs text-[#968b81]">
                    {user?.email || t('Account holder')}
                  </p>

                  <div className="mt-2 inline-flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[1.5px] text-[#a77b55]">
                    <CheckCircle2 size={11} />
                    {t('Member Account')}
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <div className="p-3">
              <p className="px-3 pb-3 pt-2 text-[9px] font-semibold uppercase tracking-[2px] text-[#b2a69b]">
                {t('Account Preferences')}
              </p>

              <nav className="space-y-1">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`group flex w-full items-center justify-between rounded-xl px-3 py-3.5 text-left transition-all duration-300 ${
                        isActive
                          ? 'bg-[#f7f1eb] text-[#9a704d]'
                          : 'text-[#81776e] hover:bg-[#faf8f5] hover:text-[#29231f]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          size={19}
                          strokeWidth={1.7}
                          className={isActive ? 'text-[#a77b55]' : ''}
                        />

                        <div>
                          <p className="text-xs font-semibold">
                            {t(tab.label)}
                          </p>

                          {tab.comingSoon && (
                            <span className="mt-1 block text-[9px] text-[#b29a85]">
                              {t('Coming soon')}
                            </span>
                          )}
                        </div>
                      </div>

                      <ChevronRight
                        size={15}
                        className={`transition-all ${
                          isActive
                            ? 'translate-x-0 text-[#a77b55] opacity-100'
                            : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'
                        }`}
                      />
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Sign Out */}
            <div className="border-t border-[#f0eae4] p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-[#b45f52] transition-all hover:bg-[#fbf2f0]"
              >
                <LogOut size={16} />
                {t('Sign Out')}
              </button>
            </div>
          </motion.aside>

          {/* Main Content */}
          <div className="min-w-0">
            <AnimatePresence mode="wait">

              {/* PROFILE TAB */}
              {activeTab === 'profile' && (
                <motion.section
                  key="profile"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden rounded-2xl border border-[#eee7df] bg-white shadow-[0_8px_35px_rgba(70,50,30,0.035)]"
                >
                  <div className="border-b border-[#f0eae4] px-6 py-6 sm:px-8">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f7f1eb] text-[#a77b55]">
                        <User size={21} />
                      </div>

                      <div>
                        <h2 className="font-serif text-2xl text-[#29231f]">
                          {t('Personal Information')}
                        </h2>
                        <p className="mt-1 text-xs text-[#968b81]">
                          {t('Keep your account details up to date.')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={updateProfile} className="space-y-7 p-6 sm:p-8">

                    <div>
                      <div className="mb-5 flex items-center gap-2">
                        <span className="h-px w-6 bg-[#a77b55]" />
                        <h3 className="text-[10px] font-semibold uppercase tracking-[2px] text-[#a77b55]">
                          {t('Basic Details')}
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                        <div>
                          <label className={labelClass}>{t('Full Name')}</label>
                          <div className="relative">
                            <User
                              size={17}
                              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b4a79a]"
                            />
                            <input
                              type="text"
                              name="full_name"
                              value={profileForm.full_name}
                              onChange={handleProfileChange}
                              className={`${inputClass} pl-11`}
                              placeholder={t('Enter your full name')}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>{t('Username')}</label>
                          <div className="relative">
                            <User
                              size={17}
                              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b4a79a]"
                            />
                            <input
                              type="text"
                              name="username"
                              value={profileForm.username}
                              onChange={handleProfileChange}
                              className={`${inputClass} pl-11`}
                              placeholder={t('Your username')}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>{t('Email Address')}</label>
                          <div className="relative">
                            <Mail
                              size={17}
                              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b4a79a]"
                            />
                            <input
                              type="email"
                              name="email"
                              value={profileForm.email}
                              onChange={handleProfileChange}
                              className={`${inputClass} pl-11`}
                              placeholder="your@email.com"
                            />
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>{t('Phone Number')}</label>
                          <div className="relative">
                            <Phone
                              size={17}
                              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b4a79a]"
                            />
                            <input
                              type="tel"
                              name="phone_number"
                              value={profileForm.phone_number}
                              onChange={handleProfileChange}
                              className={`${inputClass} pl-11`}
                              placeholder="+251 912 345 678"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[#f1ebe5] pt-6">
                      <div className="mb-5 flex items-center gap-2">
                        <span className="h-px w-6 bg-[#a77b55]" />
                        <h3 className="text-[10px] font-semibold uppercase tracking-[2px] text-[#a77b55]">
                          {t('Delivery Information')}
                        </h3>
                      </div>

                      <label className={labelClass}>{t('Delivery Address')}</label>
                      <div className="relative">
                        <MapPin
                          size={17}
                          className="absolute left-4 top-4 text-[#b4a79a]"
                        />
                        <textarea
                          name="address"
                          value={profileForm.address}
                          onChange={handleProfileChange}
                          rows={4}
                          className={`${inputClass} resize-none pl-11`}
                          placeholder={t('Enter your delivery address...')}
                        />
                      </div>
                      <p className="mt-2 text-[10px] text-[#a99e94]">
                        {t('This address can be used when placing your orders.')}
                      </p>
                    </div>

                    <div className="flex flex-col justify-between gap-4 border-t border-[#f1ebe5] pt-6 sm:flex-row sm:items-center">
                      <p className="text-[11px] text-[#a99e94]">
                        {t('Make sure your information is accurate.')}
                      </p>

                      <button
                        type="submit"
                        disabled={isSaving}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#a77b55] px-7 py-3.5 text-xs font-semibold text-white shadow-lg shadow-[#a77b55]/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#8f6747] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSaving ? (
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        ) : (
                          <Save size={16} />
                        )}
                        {isSaving ? t('Saving...') : t('Save Changes')}
                      </button>
                    </div>
                  </form>
                </motion.section>
              )}

              {/* SECURITY TAB */}
              {activeTab === 'security' && (
                <motion.section
                  key="security"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden rounded-2xl border border-[#eee7df] bg-white shadow-[0_8px_35px_rgba(70,50,30,0.035)]"
                >
                  <div className="border-b border-[#f0eae4] px-6 py-6 sm:px-8">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f7f1eb] text-[#a77b55]">
                        <Shield size={21} />
                      </div>

                      <div>
                        <h2 className="font-serif text-2xl text-[#29231f]">
                          {t('Security Settings')}
                        </h2>
                        <p className="mt-1 text-xs text-[#968b81]">
                          {t('Keep your account safe and secure.')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={updatePassword} className="space-y-6 p-6 sm:p-8">

                    <div className="rounded-xl border border-[#eee6dd] bg-[#faf8f5] p-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 text-[#a77b55]">
                          <Lock size={18} />
                        </div>
                        <div>
                          <h3 className="text-xs font-semibold text-[#51453c]">
                            {t('Password Protection')}
                          </h3>
                          <p className="mt-1 text-[11px] leading-6 text-[#968b81]">
                            Choose a strong password that is difficult for
                            {t('Choose a strong password that is difficult for others to guess. Avoid reusing passwords from other accounts.')}
                          </p>
                        </div>
                      </div>
                    </div>

                    {passwordFields.map((field) => (
                      <div key={field.name}>
                        <label className={labelClass}>
                          {t(field.label)}
                        </label>

                        <div className="relative">
                          <Lock
                            size={17}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b4a79a]"
                          />

                          <input
                            type={field.show ? 'text' : 'password'}
                            name={field.name}
                            value={field.value}
                            onChange={handlePasswordChange}
                            className={`${inputClass} pl-11 pr-12`}
                            placeholder={t('Enter {field}', { field: t(field.label).toLowerCase() })}
                            required
                            autoComplete={
                              field.name === 'current_password'
                                ? 'current-password'
                                : 'new-password'
                            }
                          />

                          <button
                            type="button"
                            onClick={field.toggle}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#a99e94] transition-colors hover:text-[#a77b55]"
                            aria-label={t(field.show ? 'Hide password' : 'Show password')}
                          >
                            {field.show ? (
                              <EyeOff size={17} />
                            ) : (
                              <Eye size={17} />
                            )}
                          </button>
                        </div>

                        {field.name === 'new_password' && (
                          <p className="mt-2 text-[10px] text-[#a99e94]">
                            {t('Use at least 6 characters.')}
                          </p>
                        )}
                      </div>
                    ))}

                    <div className="flex justify-end border-t border-[#f1ebe5] pt-6">
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#a77b55] px-7 py-3.5 text-xs font-semibold text-white shadow-lg shadow-[#a77b55]/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#8f6747] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSaving ? (
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        ) : (
                          <Shield size={16} />
                        )}
                        {isSaving ? t('Updating...') : t('Update Password')}
                      </button>
                    </div>
                  </form>
                </motion.section>
              )}

              {/* NOTIFICATIONS TAB */}
              {activeTab === 'notifications' && (
                <motion.section
                  key="notifications"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden rounded-2xl border border-[#eee7df] bg-white shadow-[0_8px_35px_rgba(70,50,30,0.035)]"
                >
                  <div className="border-b border-[#f0eae4] px-6 py-6 sm:px-8">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f7f1eb] text-[#a77b55]">
                        <Bell size={21} />
                      </div>

                      <div>
                        <h2 className="font-serif text-2xl text-[#29231f]">
                          {t('Notifications')}
                        </h2>
                        <p className="mt-1 text-xs text-[#968b81]">
                          {t('Manage how you receive account updates.')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 sm:p-8">
                    <div className="rounded-2xl border border-[#eee5dc] bg-[#faf8f5] p-6 sm:p-8">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f0e6db] text-[#a77b55]">
                        <Bell size={24} strokeWidth={1.5} />
                      </div>

                      <div className="mt-5 text-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eee5dc] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[1.5px] text-[#96714f]">
                          <Sparkles size={11} />
                          {t('Coming Soon')}
                        </span>

                        <h3 className="mt-4 font-serif text-2xl text-[#29231f]">
                          {t('Stay in the Loop')}
                        </h3>

                        <p className="mx-auto mt-3 max-w-sm text-xs leading-7 text-[#92867c]">
                          {t('Notification preferences are currently being developed. Soon, you will be able to manage order updates, promotional offers, and message alerts from here.')}
                        </p>
                      </div>

                      <div className="mt-7 space-y-3">
                        {[
                          {
                            icon: Mail,
                            title: 'Email Notifications',
                            description: 'Important account updates',
                          },
                          {
                            icon: CheckCircle2,
                            title: 'Order Updates',
                            description: 'Stay informed about your purchases',
                          },
                          {
                            icon: Sparkles,
                            title: 'Special Offers',
                            description: 'Discover promotions and new arrivals',
                          },
                          {
                            icon: Bell,
                            title: 'Message Alerts',
                            description: 'Know when you receive a message',
                          },
                        ].map((item) => {
                          const Icon = item.icon;

                          return (
                            <div
                              key={item.title}
                              className="flex items-center gap-3 rounded-xl border border-[#eee8e1] bg-white p-4"
                            >
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f7f1eb] text-[#a77b55]">
                                <Icon size={17} />
                              </div>

                              <div>
                                <h4 className="text-xs font-semibold text-[#51453c]">
                                  {t(item.title)}
                                </h4>
                                <p className="mt-1 text-[10px] text-[#a99e94]">
                                  {t(item.description)}
                                </p>
                              </div>

                              <div className="ml-auto">
                                <AlertCircle
                                  size={15}
                                  className="text-[#c3b4a5]"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </motion.section>
              )}

            </AnimatePresence>

            {/* Bottom Information */}
            <div className="mt-6 flex flex-col items-center justify-between gap-3 px-2 sm:flex-row">
              <p className="text-[10px] tracking-wide text-[#a99e94]">
                {t('Your account information is managed securely.')}
              </p>

              <button
                type="button"
                onClick={() => navigate('/')}
                className="group inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[1.5px] text-[#a77b55] transition-colors hover:text-[#755337]"
              >
                {t('Back to Store')}
                <ArrowRight
                  size={13}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
