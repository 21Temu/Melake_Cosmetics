
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { apiClient } from '../api/client';
import { Bank } from '../types';
import { toast } from '../components/MessageModal';
import { t } from '../i18n';
import {
  CreditCard,
  Building2,
  CheckCircle2,
  UploadCloud,
  MapPin,
  Phone,
  User,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  X,
  FileImage,
  Sparkles,
  Truck,
  LockKeyhole,
  Loader2,
  Check,
} from 'lucide-react';

const MotionDiv = motion.div;

export default function Checkout() {
  const { user } = useAuthStore();
  const { items, total, clearCart, fetchCart } = useCartStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const verifiedReturnRef = useRef<string | null>(null);

  const [banks, setBanks] = useState<Bank[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'OFFLINE' | 'ONLINE'>('OFFLINE');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isLoadingBanks, setIsLoadingBanks] = useState(true);

  const [formData, setFormData] = useState({
    fullName: user?.full_name || user?.username || '',
    phone: user?.phone_number || user?.phone || '',
    shippingAddress: '',
    bankId: '',
  });

  const [paymentProof, setPaymentProof] = useState<File | null>(null);

  // Fetch saved user profile
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const token = localStorage.getItem('token');

        if (token && user?.id) {
          const response = await apiClient.get(
            `user-profiles/?user=${user.id}`
          );

          let profileData = null;

          if (response.data.results) {
            profileData = response.data.results[0];
          } else if (Array.isArray(response.data)) {
            profileData = response.data[0];
          } else if (response.data) {
            profileData = response.data;
          }

          if (profileData) {
            setUserProfile(profileData);

            setFormData((prev) => ({
              ...prev,
              shippingAddress:
                profileData.address || prev.shippingAddress,
              fullName:
                profileData.full_name || prev.fullName,
              phone:
                profileData.phone_number || prev.phone,
            }));
          }
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
      }
    };

    if (user?.id) {
      fetchUserProfile();
    }
  }, [user?.id]);

  const returnTransactionRef =
    searchParams.get('tx_ref') || searchParams.get('trx_ref');

  const verifyChapaPayment = useCallback(async (txRef: string) => {
    setIsSubmitting(true);
    try {
      const response = await apiClient.post('payments/chapa/verify/', { tx_ref: txRef });
      if (response.data.status !== 'paid') {
        toast.info(t('Chapa has not confirmed this payment yet. You can retry verification.'));
        return;
      }
      toast.success(t('Payment verified. Your order has been placed.'));
      await fetchCart();
      navigate('/orders', { replace: true });
    } catch (error: any) {
      toast.error(
        error.response?.data?.detail ||
        t('We could not verify your Chapa payment. Please try again or contact support.')
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [fetchCart, navigate]);

  useEffect(() => {
    if (!returnTransactionRef || verifiedReturnRef.current === returnTransactionRef) {
      return;
    }

    verifiedReturnRef.current = returnTransactionRef;
    setPaymentMethod('ONLINE');
    void verifyChapaPayment(returnTransactionRef);
  }, [returnTransactionRef, verifyChapaPayment]);

  // Redirect if cart is empty, unless returning from Chapa to verify a payment.
  useEffect(() => {
    if (items.length === 0 && !returnTransactionRef) {
      navigate('/cart');
    }
  }, [items.length, navigate, returnTransactionRef]);

  // Fetch available banks
  useEffect(() => {
    const fetchBanks = async () => {
      setIsLoadingBanks(true);

      try {
        const response = await apiClient.get('banks/');

        let banksData = [];

        if (response.data.results) {
          banksData = response.data.results;
        } else if (Array.isArray(response.data)) {
          banksData = response.data;
        }

        const mappedBanks = banksData.map((bank: any) => ({
          id: bank.id,
          bank_name: bank.bank_name,
          account_number: bank.account_number,
          account_name: bank.account_name || 'Melake Mihiret',
        }));

        setBanks(mappedBanks);
      } catch (error) {
        console.error('Error fetching banks:', error);

        setBanks([
          {
            id: 1,
            bank_name: 'Commercial Bank of Ethiopia',
            account_name: 'Melake Mihiret',
            account_number: '1000123456789',
          },
          {
            id: 2,
            bank_name: 'Dashen Bank',
            account_name: 'Melake Mihiret',
            account_number: '0012345678901',
          },
          {
            id: 3,
            bank_name: 'Awash Bank',
            account_name: 'Melake Mihiret',
            account_number: '01320123456700',
          },
        ]);
      } finally {
        setIsLoadingBanks(false);
      }
    };

    fetchBanks();
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error(t('Please upload an image file.'));
      e.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error(t('The payment receipt must be smaller than 10MB.'));
      e.target.value = '';
      return;
    }

    setPaymentProof(file);
  };

  const removePaymentProof = () => {
    setPaymentProof(null);

    const input = document.getElementById(
      'paymentProof'
    ) as HTMLInputElement | null;

    if (input) input.value = '';
  };

  const validateShippingDetails = () => {
    if (!user?.id) {
      toast.error(t('Please sign in before placing your order.'));
      return false;
    }

    if (!formData.fullName.trim()) {
      toast.error(t('Full name is required.'));
      return false;
    }

    if (!formData.phone.trim()) {
      toast.error(t('Phone number is required.'));
      return false;
    }

    if (!formData.shippingAddress.trim()) {
      toast.error(t('Shipping address is required.'));
      return false;
    }

    if (items.length === 0) {
      toast.error(t('Your cart is empty.'));
      navigate('/cart');
      return false;
    }

    return true;
  };

  const handleChapaPayment = async () => {
    if (returnTransactionRef) {
      await verifyChapaPayment(returnTransactionRef);
      return;
    }
    if (!validateShippingDetails()) return;

    setIsSubmitting(true);
    try {
      const response = await apiClient.post('payments/chapa/initialize/', {
        name: formData.fullName,
        phone_number: formData.phone,
        address: formData.shippingAddress,
      });
      const checkoutUrl = response.data.checkout_url;
      if (!checkoutUrl) {
        throw new Error(t('Chapa did not return a checkout link.'));
      }
      window.location.assign(checkoutUrl);
    } catch (error: any) {
      toast.error(
        error.response?.data?.detail ||
        error.response?.data?.email ||
        error.message ||
        t('Could not start your Chapa payment. Please try again.')
      );
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateShippingDetails()) return;

    if (!formData.bankId) {
      toast.error(t('Please select a bank.'));
      return;
    }

    if (!selectedBank) {
      toast.error(t('Please select a valid bank.'));
      return;
    }

    if (!paymentProof) {
      toast.error(t('Please upload your payment receipt.'));
      return;
    }

    setIsSubmitting(true);

    try {
      for (const item of items) {
        const productId =
          item.product.product_id || item.product.id;

        const amount = item.product.price * item.quantity;
        const productName = item.product.name;

        // Step 1: Create Payment
        const paymentFormData = new FormData();

        paymentFormData.append('user', user.id.toString());
        paymentFormData.append('product', productId.toString());
        paymentFormData.append('product_name', productName);
        paymentFormData.append('name', formData.fullName);
        paymentFormData.append('amount', amount.toString());
        paymentFormData.append('quantity', item.quantity.toString());
        paymentFormData.append('address', formData.shippingAddress);
        paymentFormData.append('phone_number', formData.phone);
        paymentFormData.append('payment_method', 'bank_transfer');
        paymentFormData.append('bank_id', selectedBank.id.toString());
        paymentFormData.append('payment_image', paymentProof);

        const paymentResponse = await apiClient.post(
          'payments/',
          paymentFormData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );

        const payment = paymentResponse.data;

        // Step 2: Create Order
        const orderFormData = new FormData();

        orderFormData.append('product', productId.toString());
        orderFormData.append('user', user.id.toString());
        orderFormData.append('product_name', productName);
        orderFormData.append('name', formData.fullName);
        orderFormData.append('amount', amount.toString());
        orderFormData.append('quantity', item.quantity.toString());
        orderFormData.append('address', formData.shippingAddress);
        orderFormData.append('phone_number', formData.phone);
        orderFormData.append(
          'payment',
          payment.payment_id.toString()
        );
        orderFormData.append('payment_image', paymentProof);

        await apiClient.post('orders/', orderFormData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      }

      toast.success(t('Your order has been placed successfully!'));

      clearCart();
      await fetchCart();

      navigate('/orders');
    } catch (error: any) {
      console.error('Error placing order:', error);
      console.error('Error response:', error.response?.data);

      if (error.response?.data) {
        const errors = error.response.data;

        if (typeof errors === 'object') {
          Object.entries(errors).forEach(([key, value]) => {
            const message = Array.isArray(value)
              ? value.join(', ')
              : String(value);

            toast.error(t('{key}: {message}', { key: t(key), message: t(message) }));
          });
        } else {
          toast.error(t('Failed to place order.'));
        }
      } else {
        toast.error(t('Failed to place order. Please try again.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getImageUrl = (product: any): string => {
    const image = product.product_image || product.image;

    if (image) {
      if (image.startsWith('http')) {
        return image;
      }

      return `http://localhost:8000${image}`;
    }

    return `https://picsum.photos/seed/${product.id || product.product_id}/120/120`;
  };

  const selectedBank = banks.find(
    (bank) => bank.id.toString() === formData.bankId
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">

      <div className="mx-auto max-w-[1250px]">

        {/* Breadcrumb */}
        <button
          onClick={() => navigate('/cart')}
          className="mb-7 inline-flex items-center gap-2 text-xs font-medium text-[#91857b] transition-colors hover:text-[#a77b55]"
        >
          <ArrowLeft size={15} />
          {t('Back to shopping bag')}
        </button>

        {/* Page Header */}
        <div className="mb-10">

          <div className="mb-3 flex items-center gap-2">
            <span className="h-px w-8 bg-[#b38b68]" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a77b55]">
              {t('Almost yours')}
            </span>
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

            <div>
              <h1 className="font-serif text-4xl font-semibold tracking-tight text-[#29231f] sm:text-5xl">
                {t('Checkout')}
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-[#968a80]">
                {t('Complete your order and let us bring your favorite beauty essentials to you.')}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#91857b]">
              <LockKeyhole size={15} className="text-[#a77b55]" />
              {t('Secure checkout')}
            </div>

          </div>

        </div>

        {/* Checkout Progress */}
        <div className="mb-9 flex max-w-md items-center gap-3">

          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#a77b55] text-white">
              <Check size={15} />
            </span>

            <span className="text-xs font-medium text-[#a77b55]">
              {t('Shopping bag')}
            </span>
          </div>

          <div className="h-px flex-1 bg-[#c7a88a]" />

          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#a77b55] bg-[#f4ece4] text-xs font-semibold text-[#a77b55]">
              2
            </span>

            <span className="text-xs font-semibold text-[#39312b]">
              {t('Checkout')}
            </span>
          </div>

          <div className="h-px flex-1 bg-[#eee7df]" />

          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e8dfd6] text-xs text-[#a99e94]">
              3
            </span>

            <span className="text-xs text-[#a99e94]">
              {t('Complete')}
            </span>
          </div>

        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_390px] lg:gap-10">

          {/* Left: Checkout Form */}
          <div className="min-w-0 overflow-hidden rounded-[24px] border border-[#eee7df] bg-white shadow-[0_12px_45px_rgba(65,48,32,0.04)]">

            {/* Payment Method Tabs */}
            <div className="grid grid-cols-2 border-b border-[#eee7df]">

              <button
                type="button"
                onClick={() => setPaymentMethod('OFFLINE')}
                className={`relative flex items-center justify-center gap-2 px-3 py-5 text-sm font-semibold transition-all sm:gap-3 sm:py-6 ${
                  paymentMethod === 'OFFLINE'
                    ? 'bg-[#faf7f3] text-[#a77b55]'
                    : 'text-[#a99e94] hover:bg-[#fdfcfb]'
                }`}
              >

                <Building2 size={19} />

                <span>{t('Bank Transfer')}</span>

                {paymentMethod === 'OFFLINE' && (
                  <motion.span
                    layoutId="payment-tab"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#a77b55]"
                  />
                )}

              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('ONLINE')}
                className={`relative flex items-center justify-center gap-2 px-3 py-5 text-sm font-semibold transition-all sm:gap-3 sm:py-6 ${
                  paymentMethod === 'ONLINE'
                    ? 'bg-[#faf7f3] text-[#a77b55]'
                    : 'text-[#a99e94] hover:bg-[#fdfcfb]'
                }`}
              >

                <CreditCard size={19} />

                <span>{t('Online Payment')}</span>

                {paymentMethod === 'ONLINE' && (
                  <motion.span
                    layoutId="payment-tab"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#a77b55]"
                  />
                )}

              </button>

            </div>

            <div className="p-5 sm:p-8 lg:p-9">

              <AnimatePresence mode="wait">

                {paymentMethod === 'OFFLINE' ? (

                  <motion.div
                    key="offline"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >

                    <form
                      onSubmit={handleSubmit}
                      className="space-y-10"
                    >

                      {/* Shipping Details */}
                      <section>

                        <div className="mb-6 flex items-start gap-4">

                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f5eee7] text-[#a77b55]">
                            <MapPin size={20} />
                          </div>

                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a77b55]">
                              {t('Step 01')}
                            </p>

                            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#302820]">
                              {t('Shipping Details')}
                            </h2>

                            <p className="mt-1 text-xs text-[#a0958a]">
                              {t('Where should we deliver your order?')}
                            </p>
                          </div>

                        </div>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                          {/* Full Name */}
                          <div className="space-y-2">

                            <label
                              htmlFor="fullName"
                              className="text-xs font-semibold text-[#51463d]"
                            >
                              {t('Full Name')}
                            </label>

                            <div className="relative">

                              <User
                                size={17}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b1a397]"
                              />

                              <input
                                type="text"
                                id="fullName"
                                name="fullName"
                                value={formData.fullName}
                                onChange={handleInputChange}
                                required
                                placeholder={t('Enter your full name')}
                                className="w-full rounded-xl border border-[#eee7df] bg-[#fdfcfb] py-3.5 pl-11 pr-4 text-sm text-[#39312b] outline-none transition-all placeholder:text-[#b9afa5] focus:border-[#c5a383] focus:bg-white focus:ring-2 focus:ring-[#c5a383]/10"
                              />

                            </div>

                          </div>

                          {/* Phone */}
                          <div className="space-y-2">

                            <label
                              htmlFor="phone"
                              className="text-xs font-semibold text-[#51463d]"
                            >
                              {t('Phone Number')}
                            </label>

                            <div className="relative">

                              <Phone
                                size={17}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b1a397]"
                              />

                              <input
                                type="tel"
                                id="phone"
                                name="phone"
                                value={formData.phone}
                                onChange={handleInputChange}
                                required
                                placeholder={t('Enter phone number')}
                                className="w-full rounded-xl border border-[#eee7df] bg-[#fdfcfb] py-3.5 pl-11 pr-4 text-sm text-[#39312b] outline-none transition-all placeholder:text-[#b9afa5] focus:border-[#c5a383] focus:bg-white focus:ring-2 focus:ring-[#c5a383]/10"
                              />

                            </div>

                          </div>

                        </div>

                        {/* Address */}
                        <div className="mt-5 space-y-2">

                          <label
                            htmlFor="shippingAddress"
                            className="text-xs font-semibold text-[#51463d]"
                          >
                            {t('Complete Shipping Address')}
                          </label>

                          <textarea
                            id="shippingAddress"
                            name="shippingAddress"
                            value={formData.shippingAddress}
                            onChange={handleInputChange}
                            required
                            rows={4}
                            placeholder={t('Enter your city, area, street, house number, and other delivery details...')}
                            className="w-full resize-none rounded-xl border border-[#eee7df] bg-[#fdfcfb] px-4 py-3.5 text-sm leading-6 text-[#39312b] outline-none transition-all placeholder:text-[#b9afa5] focus:border-[#c5a383] focus:bg-white focus:ring-2 focus:ring-[#c5a383]/10"
                          />

                          {userProfile?.address && (
                            <div className="flex items-start gap-2 rounded-xl bg-[#f4f7f1] p-3">

                              <CheckCircle2
                                size={15}
                                className="mt-0.5 shrink-0 text-[#78946d]"
                              />

                              <p className="text-xs leading-5 text-[#6d8463]">
                                {t('Your saved address has been added automatically.')}
                              </p>

                            </div>
                          )}

                        </div>

                      </section>

                      {/* Payment Details */}
                      <section className="border-t border-[#eee7df] pt-9">

                        <div className="mb-6 flex items-start gap-4">

                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f5eee7] text-[#a77b55]">
                            <CreditCard size={20} />
                          </div>

                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a77b55]">
                              {t('Step 02')}
                            </p>

                            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#302820]">
                              {t('Payment Details')}
                            </h2>

                            <p className="mt-1 text-xs text-[#a0958a]">
                              {t('Select a bank and upload your payment receipt.')}
                            </p>
                          </div>

                        </div>

                        {/* Bank Selection */}
                        <div className="space-y-4">

                          <div className="flex items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-[#51463d]">
                              {t('Select Your Bank')}
                            </label>

                            <span className="text-[10px] text-[#a99e94]">
                              {t('Choose one account')}
                            </span>
                          </div>

                          {isLoadingBanks ? (

                            <div className="flex items-center justify-center rounded-xl border border-[#eee7df] py-10">
                              <Loader2
                                size={22}
                                className="animate-spin text-[#a77b55]"
                              />
                            </div>

                          ) : banks.length === 0 ? (

                            <div className="rounded-xl border border-[#eee7df] p-5 text-center text-sm text-[#93877e]">
                              {t('No bank accounts are currently available.')}
                            </div>

                          ) : (

                            <div className="grid grid-cols-1 gap-3">

                              {banks.map((bank) => {

                                const isSelected =
                                  formData.bankId === bank.id.toString();

                                return (
                                  <label
                                    key={bank.id}
                                    className={`group relative flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 transition-all duration-200 ${
                                      isSelected
                                        ? 'border-[#b18b69] bg-[#faf6f1] shadow-[0_4px_18px_rgba(167,123,85,0.08)]'
                                        : 'border-[#eee7df] bg-white hover:border-[#d5c1ad] hover:bg-[#fdfbf9]'
                                    }`}
                                  >

                                    <input
                                      type="radio"
                                      name="bankId"
                                      value={bank.id}
                                      checked={isSelected}
                                      onChange={handleInputChange}
                                      className="sr-only"
                                    />

                                    <div className="flex min-w-0 items-center gap-3">

                                      <div
                                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                                          isSelected
                                            ? 'bg-[#a77b55] text-white'
                                            : 'bg-[#f5eee7] text-[#a77b55]'
                                        }`}
                                      >
                                        <Building2 size={20} />
                                      </div>

                                      <div className="min-w-0">

                                        <p className="truncate text-sm font-semibold text-[#39312b]">
                                          {bank.bank_name}
                                        </p>

                                        <p className="mt-1 text-[11px] text-[#93877e]">
                                          {t('Account Name')}:{' '}
                                          <span className="font-medium text-[#51463d]">
                                            {bank.account_name}
                                          </span>
                                        </p>

                                        <p className="mt-1 break-all font-mono text-xs text-[#8d7968]">
                                          {bank.account_number}
                                        </p>

                                      </div>

                                    </div>

                                    <div
                                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${
                                        isSelected
                                          ? 'border-[#a77b55] bg-[#a77b55] text-white'
                                          : 'border-[#e6ddd4] text-transparent'
                                      }`}
                                    >
                                      <Check size={14} />
                                    </div>

                                  </label>
                                );
                              })}

                            </div>

                          )}

                        </div>

                        {/* Selected Bank Details */}
                        <AnimatePresence>
                          {selectedBank && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="mt-4 rounded-xl border border-[#e9dfd4] bg-[#faf7f3] p-4">

                                <div className="flex items-center gap-2">
                                  <CheckCircle2
                                    size={16}
                                    className="text-[#a77b55]"
                                  />

                                  <p className="text-xs font-semibold text-[#51463d]">
                                    {t('Selected payment account')}
                                  </p>
                                </div>

                                <p className="mt-2 text-sm font-medium text-[#39312b]">
                                  {selectedBank.bank_name}
                                </p>

                                <p className="mt-1 font-mono text-xs text-[#8d7968]">
                                  {selectedBank.account_number}
                                </p>

                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Payment Proof */}
                        <div className="mt-8 space-y-3">

                          <div>
                            <label className="text-xs font-semibold text-[#51463d]">
                              {t('Payment Receipt')}
                            </label>

                            <p className="mt-1 text-xs text-[#a0958a]">
                              {t('Upload a clear image of your bank transfer receipt.')}
                            </p>
                          </div>

                          <div className="relative">

                            <input
                              id="paymentProof"
                              name="paymentProof"
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={handleFileChange}
                            />

                            {paymentProof ? (

                              <div className="flex items-center gap-3 rounded-2xl border border-[#d8e5d1] bg-[#f6faf3] p-4">

                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e7f0e1] text-[#78946d]">
                                  <FileImage size={22} />
                                </div>

                                <div className="min-w-0 flex-1">

                                  <p className="truncate text-sm font-semibold text-[#536b4b]">
                                    {paymentProof.name}
                                  </p>

                                  <p className="mt-1 text-[10px] text-[#82977a]">
                                    {(paymentProof.size / (1024 * 1024)).toFixed(2)} MB · {t('Ready to upload')}
                                  </p>

                                </div>

                                <button
                                  type="button"
                                  onClick={removePaymentProof}
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8a9d80] transition-colors hover:bg-[#e7f0e1] hover:text-[#536b4b]"
                                  aria-label={t('Remove payment receipt')}
                                >
                                  <X size={17} />
                                </button>

                              </div>

                            ) : (

                              <label
                                htmlFor="paymentProof"
                                className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#d9cabb] bg-[#fdfbf9] px-5 py-9 text-center transition-all hover:border-[#a77b55] hover:bg-[#faf6f1]"
                              >

                                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#f3e9df] text-[#a77b55] transition-transform group-hover:scale-105">
                                  <UploadCloud size={25} />
                                </div>

                                <p className="text-sm font-semibold text-[#51463d]">
                                  {t('Click to upload your receipt')}
                                </p>

                                <p className="mt-2 text-xs text-[#a0958a]">
                                  {t('PNG, JPG, JPEG or other image formats')}
                                </p>

                                <span className="mt-3 rounded-full bg-[#f2ebe3] px-3 py-1 text-[10px] font-medium text-[#a77b55]">
                                  {t('Maximum file size: 10MB')}
                                </span>

                              </label>

                            )}

                          </div>

                        </div>

                      </section>

                      {/* Place Order */}
                      <div className="border-t border-[#eee7df] pt-7">

                        <div className="mb-5 flex items-center gap-2 text-xs text-[#93877e]">
                          <ShieldCheck
                            size={17}
                            className="text-[#8caa83]"
                          />
                          {t('Your payment information is handled securely.')}
                        </div>

                        <button
                          type="submit"
                          disabled={
                            isSubmitting ||
                            isLoadingBanks ||
                            banks.length === 0
                          }
                          className="group flex w-full items-center justify-center gap-3 rounded-full bg-[#a77b55] px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-[#a77b55]/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#916744] hover:shadow-xl hover:shadow-[#a77b55]/25 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                        >

                          {isSubmitting ? (
                            <>
                              <Loader2
                                size={19}
                                className="animate-spin"
                              />
                              {t('Processing Your Order...')}
                            </>
                          ) : (
                            <>
                              <ShoppingBag size={18} />
                              {t('Place Order')}
                              <span className="text-white/70">·</span>
                              {total.toFixed(2)} {t('Birr')}
                              <ArrowRight
                                size={17}
                                className="transition-transform group-hover:translate-x-1"
                              />
                            </>
                          )}

                        </button>

                        <p className="mt-4 text-center text-[10px] leading-5 text-[#a99e94]">
                          {t('By placing your order, you confirm that your shipping information is correct.')}
                        </p>

                      </div>

                    </form>

                  </motion.div>

                ) : (

                  <motion.div
                    key="online"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex min-h-[470px] flex-col items-center justify-center px-4 py-8 text-center"
                  >

                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#e9dfd4] bg-[#f8f3ee]">
                      <CreditCard
                        size={30}
                        strokeWidth={1.3}
                        className="text-[#a77b55]"
                      />
                    </div>

                    <span className="mb-3 rounded-full bg-[#f3e9df] px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a77b55]">
                      {t('Secure Chapa checkout')}
                    </span>

                    <h3 className="font-serif text-2xl font-semibold text-[#302820]">
                      {t('Pay online with Chapa')}
                    </h3>

                    <p className="mt-2 max-w-sm text-xs leading-6 text-[#968a80]">
                      {t('Add your delivery details, then continue to Chapa to complete your payment securely.')}
                    </p>

                    <div className="mt-5 grid w-full max-w-xl grid-cols-1 gap-4 text-left sm:grid-cols-2">
                      <label className="space-y-1.5 text-xs font-semibold text-[#51463d]">
                        {t('Full Name')}
                        <input
                          type="text"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleInputChange}
                          required
                          placeholder={t('Enter your full name')}
                          className="w-full rounded-xl border border-[#eee7df] bg-[#fdfcfb] px-4 py-3 text-sm font-normal text-[#39312b] outline-none focus:border-[#c5a383]"
                        />
                      </label>
                      <label className="space-y-1.5 text-xs font-semibold text-[#51463d]">
                        {t('Phone Number')}
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          required
                          placeholder={t('Enter phone number')}
                          className="w-full rounded-xl border border-[#eee7df] bg-[#fdfcfb] px-4 py-3 text-sm font-normal text-[#39312b] outline-none focus:border-[#c5a383]"
                        />
                      </label>
                      <label className="space-y-1.5 text-xs font-semibold text-[#51463d] sm:col-span-2">
                        {t('Delivery Address')}
                        <textarea
                          name="shippingAddress"
                          value={formData.shippingAddress}
                          onChange={handleInputChange}
                          required
                          rows={2}
                          placeholder={t('Enter your complete delivery address')}
                          className="w-full resize-y rounded-xl border border-[#eee7df] bg-[#fdfcfb] px-4 py-3 text-sm font-normal text-[#39312b] outline-none focus:border-[#c5a383]"
                        />
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleChapaPayment()}
                      disabled={isSubmitting}
                      className="mt-5 inline-flex w-full max-w-xl items-center justify-center gap-2 rounded-full bg-[#a77b55] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#a77b55]/20 transition hover:bg-[#916744] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 size={17} className="animate-spin" />
                          {t(returnTransactionRef ? 'Verifying payment...' : 'Connecting to Chapa...')}
                        </>
                      ) : (
                        <>
                          {t(returnTransactionRef ? 'Retry payment verification' : 'Continue to Chapa')}
                          <span className="text-white/70">·</span>
                          {Number(total).toFixed(2)} {t('Birr')}
                          <ArrowRight size={17} />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('OFFLINE')}
                      className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#a77b55] hover:text-[#916744]"
                    >
                      <ArrowLeft size={14} />
                      {t('Use Bank Transfer instead')}
                    </button>

                  </motion.div>

                )}

              </AnimatePresence>

            </div>

          </div>

          {/* Right: Order Summary */}
          <aside className="w-full lg:sticky lg:top-24">

            <div className="overflow-hidden rounded-[24px] border border-[#eee7df] bg-white shadow-[0_12px_45px_rgba(65,48,32,0.04)]">

              {/* Summary Header */}
              <div className="border-b border-[#eee7df] bg-[#fdfbf9] px-6 py-6">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a77b55]">
                      {t('Your selection')}
                    </p>

                    <h2 className="mt-1 font-serif text-2xl font-semibold text-[#302820]">
                      {t('Order Summary')}
                    </h2>
                  </div>

                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f3e9df] text-[#a77b55]">
                    <ShoppingBag size={20} />
                  </div>

                </div>

                <p className="mt-3 text-xs text-[#a0958a]">
                  {items.length} {t(items.length === 1 ? 'product' : 'products')} {t('in your shopping bag')}
                </p>

              </div>

              {/* Product List */}
              <div className="max-h-[380px] space-y-5 overflow-y-auto px-6 py-6">

                {items.map((item) => (

                  <div
                    key={item.id}
                    className="flex items-center gap-4"
                  >

                    <div className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl border border-[#eee7df] bg-[#f8f5f1]">

                      <img
                        src={getImageUrl(item.product)}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = `https://picsum.photos/seed/${item.product.id || item.product.product_id}/120/120`;
                        }}
                      />

                      <span className="absolute -right-0 -top-0 flex h-5 min-w-5 items-center justify-center rounded-bl-lg bg-[#a77b55] px-1 text-[10px] font-bold text-white">
                        {item.quantity}
                      </span>

                    </div>

                    <div className="min-w-0 flex-1">

                      <p className="line-clamp-2 text-sm font-semibold leading-5 text-[#39312b]">
                        {item.product.name}
                      </p>

                      <p className="mt-1 text-xs text-[#a0958a]">
                        {item.quantity} × {Number(item.product.price).toFixed(2)} {t('Birr')}
                      </p>

                      <p className="mt-2 text-sm font-semibold text-[#a77b55]">
                        {(item.product.price * item.quantity).toFixed(2)} {t('Birr')}
                      </p>

                    </div>

                  </div>

                ))}

              </div>

              {/* Summary Calculation */}
              <div className="border-t border-[#eee7df] px-6 py-6">

                <div className="space-y-4">

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#93877e]">
                      {t('Subtotal')}
                    </span>

                    <span className="font-medium text-[#51463d]">
                      {Number(total).toFixed(2)} {t('Birr')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-[#93877e]">
                      <Truck size={15} />
                      {t('Shipping')}
                    </span>

                    <span className="font-semibold text-[#78946d]">
                      {t('Free')}
                    </span>
                  </div>

                </div>

                <div className="my-6 border-t border-dashed border-[#e9dfd4]" />

                <div className="flex items-center justify-between gap-3">

                  <div>
                    <p className="font-serif text-xl font-semibold text-[#302820]">
                      {t('Total')}
                    </p>

                    <p className="mt-1 text-[10px] text-[#a0958a]">
                      {t('Including shipping')}
                    </p>
                  </div>

                  <p className="font-serif text-2xl font-semibold text-[#a77b55]">
                    {Number(total).toFixed(2)}
                    <span className="ml-1 text-xs font-medium">
                      {t('Birr')}
                    </span>
                  </p>

                </div>

              </div>

              {/* Trust Section */}
              <div className="border-t border-[#eee7df] bg-[#fdfbf9] px-6 py-5">

                <div className="space-y-4">

                  <div className="flex items-center gap-3">
                    <ShieldCheck
                      size={17}
                      className="shrink-0 text-[#a77b55]"
                    />

                    <p className="text-xs text-[#93877e]">
                      {t('Secure payment verification')}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Truck
                      size={17}
                      className="shrink-0 text-[#a77b55]"
                    />

                    <p className="text-xs text-[#93877e]">
                      {t('Reliable order delivery')}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Sparkles
                      size={17}
                      className="shrink-0 text-[#a77b55]"
                    />

                    <p className="text-xs text-[#93877e]">
                      {t('A premium beauty experience')}
                    </p>
                  </div>

                </div>

              </div>

            </div>

            {/* Selected Bank Summary */}
            {selectedBank && paymentMethod === 'OFFLINE' && (
              <div className="mt-5 rounded-2xl border border-[#eee7df] bg-white p-5">

                <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a77b55]">
                  {t('Payment destination')}
                </p>

                <p className="text-sm font-semibold text-[#39312b]">
                  {selectedBank.bank_name}
                </p>

                <p className="mt-1 break-all font-mono text-xs text-[#8d7968]">
                  {selectedBank.account_number}
                </p>

              </div>
            )}

          </aside>

        </div>

      </div>

    </div>
  );
}
