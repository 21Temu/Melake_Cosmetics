
import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  ArrowRight,
  ShoppingBag,
  MapPin,
  CalendarDays,
  RefreshCw,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { toast } from '../components/MessageModal';
import { motion } from 'framer-motion';
import { t } from '../i18n';

export default function Orders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [cancelOrder, setCancelOrder] = useState<any | null>(null);
  const [cancellationReason, setCancellationReason] = useState('');

  useEffect(() => {
    void fetchOrders();
  }, [page, pageSize, statusFilter]);

  const fetchOrders = async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
      });
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiClient.get(`orders/?${params}`);

      let ordersData: any[] = [];

      if (res.data?.results) {
        ordersData = res.data.results;
        setRowCount(res.data.count ?? ordersData.length);
      } else if (Array.isArray(res.data)) {
        ordersData = res.data;
        setRowCount(ordersData.length);
      }

      const ordersWithProductImages = await Promise.all(
        ordersData.map(async (order: any) => {
          if (order.product && !order.product_image) {
            try {
              const productId =
                typeof order.product === 'object'
                  ? order.product.id
                  : order.product;

              const productRes = await apiClient.get(
                `products/${productId}/`
              );

              return {
                ...order,
                product_image: productRes.data.product_image,
                product_name:
                  order.product_name || productRes.data.product_name,
                product_price:
                  order.product_price || productRes.data.price,
              };
            } catch (error) {
              console.error(
                'Error fetching product for order:',
                order.id,
                error
              );
              return order;
            }
          }

          return order;
        })
      );

      setOrders(ordersWithProductImages.map((order: any) => ({
        ...order,
        id: order.order_id || order.id,
      })));
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrders([]);
      setRowCount(0);
      toast.error(t('Unable to load your orders.'));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchOrders();
  };

  const handleCancelOrder = (order: any) => {
    setCancellationReason('');
    setCancelOrder(order);
  };

  const confirmCancelOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cancelOrder || !cancellationReason.trim()) {
      toast.error(t('Please enter a reason for cancelling this order.'));
      return;
    }
    try {
      await apiClient.patch(`orders/${cancelOrder.id}/`, {
        status: 'cancelled',
        cancellation_reason: cancellationReason.trim(),
      });
      toast.success(t('Order cancelled. The reason is saved with the order.'));
      setCancelOrder(null);
      await fetchOrders();
    } catch (error: any) {
      console.error('Error cancelling order:', error);
      toast.error(
        error.response?.data?.cancellation_reason?.[0] ||
          error.response?.data?.message ||
          t('Failed to cancel order')
      );
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return <Clock size={15} />;
      case 'processing':
        return <Package size={15} />;
      case 'shipped':
        return <Truck size={15} />;
      case 'delivered':
        return <CheckCircle size={15} />;
      case 'cancelled':
        return <XCircle size={15} />;
      default:
        return <Package size={15} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'processing':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'shipped':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'cancelled':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-stone-100 text-stone-600 border-stone-200';
    }
  };

  const formatPrice = (price: any): number => {
    const numPrice =
      typeof price === 'string' ? parseFloat(price) : Number(price);

    return Number.isFinite(numPrice) ? numPrice : 0;
  };

  const getImageUrl = (order: any): string => {
    const image =
      order.product_image ||
      order.product_details?.product_image ||
      (typeof order.product === 'object'
        ? order.product?.product_image
        : null);

    if (image) {
      if (image.startsWith('http')) return image;
      return `http://localhost:8000${image}`;
    }

    return `https://picsum.photos/seed/order${order.id}/300/300`;
  };

  const getMediaUrl = (image: string) => {
    if (/^https?:\/\//i.test(image)) return image;
    const apiOrigin = String(apiClient.defaults.baseURL || '').replace(/\/api\/?$/, '');
    return `${apiOrigin}${image.startsWith('/') ? image : `/${image}`}`;
  };

  const getProductName = (order: any): string => {
    return (
      order.product_name ||
      order.product_details?.product_name ||
      (typeof order.product === 'object'
        ? order.product?.product_name
        : null) ||
      'Product'
    );
  };

  const getOrderDate = (date: string) => {
    if (!date) return 'Date unavailable';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Date unavailable';
    }

    return parsedDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="w-12 h-12 border-[3px] border-[#eadfd4] border-t-[#a77b55] rounded-full animate-spin mx-auto" />
          <p className="text-sm text-stone-500 mt-5 tracking-wide">
            Preparing your order history...
          </p>
        </div>
      </div>
    );
  }

  if (orders.length === 0 && !statusFilter && rowCount === 0) {
    return (
      <div className="min-h-[75vh] bg-[#fdfcfb] flex items-center justify-center px-5 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-lg w-full text-center"
        >
          <div className="w-24 h-24 rounded-full bg-[#f5eee8] flex items-center justify-center mx-auto mb-8">
            <ShoppingBag
              size={38}
              strokeWidth={1.2}
              className="text-[#a77b55]"
            />
          </div>

          <span className="text-[11px] uppercase tracking-[0.3em] text-[#a77b55] font-semibold">
            Your shopping journey
          </span>

          <h1 className="font-serif text-4xl sm:text-5xl text-[#29231f] mt-4 mb-5">
            No orders yet
          </h1>

          <p className="text-stone-500 leading-7 mb-9 max-w-sm mx-auto">
            Your order history will appear here. Discover something
            beautiful from our carefully selected cosmetics collection.
          </p>

          <Link
            to="/products"
            className="inline-flex items-center justify-center gap-3 bg-[#29231f] text-white px-9 py-4 text-sm tracking-wider hover:bg-[#a77b55] transition-all duration-300 group"
          >
            EXPLORE COLLECTION
            <ArrowRight
              size={17}
              className="group-hover:translate-x-1 transition-transform"
            />
          </Link>
        </motion.div>
      </div>
    );
  }

  const pageCount = Math.max(1, Math.ceil(rowCount / pageSize));

  return (
    <div className="min-h-screen bg-[#fdfcfb]">
      {/* Page Header */}
      <section className="bg-[#f7f2ed] border-b border-[#eee5dc]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center gap-2 text-[#a77b55] mb-5">
              <Sparkles size={15} />
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.3em]">
                {t('Your personal collection')}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#29231f]">
                  {t('My Orders')}
                </h1>

                <p className="text-stone-500 mt-4 max-w-lg leading-7">
                  {t('Every purchase, thoughtfully collected in one place. Keep track of your orders and their delivery progress.')}
                </p>
              </div>

              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center justify-center gap-2 border border-[#d9c8b8] text-[#806044] px-5 py-3 text-sm hover:bg-white transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={isRefreshing ? 'animate-spin' : ''}
                />
                {t('Refresh orders')}
              </button>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-sm text-stone-500">
                <Package size={17} className="text-[#a77b55]" />
                <span>
                  {t('{count} {item} {suffix}', {
                    count: rowCount,
                    item: t(rowCount === 1 ? 'order' : 'orders'),
                    suffix: statusFilter
                      ? t('with {status} status', { status: t(statusFilter) })
                      : t('in your history'),
                  })}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-stone-500">
                  {t('Status')}
                  <select
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value);
                      setPage(1);
                    }}
                    className="h-10 border border-[#d9c8b8] bg-white px-3 text-xs text-stone-700 outline-none focus:border-[#a77b55]"
                  >
                    <option value="">{t('All statuses')}</option>
                    {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => (
                      <option key={status} value={status}>{t(status[0].toUpperCase() + status.slice(1))}</option>
                    ))}
                  </select>
                </label>
                <div className="flex items-center gap-1"                 aria-label={t('Orders per page')}>
                  {[10, 50, 100].map((size) => (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={pageSize === size}
                      onClick={() => {
                        setPageSize(size);
                        setPage(1);
                      }}
                      className={`h-9 min-w-9 px-2 text-xs font-semibold transition ${pageSize === size ? 'bg-[#29231f] text-white' : 'border border-[#d9c8b8] bg-white text-stone-600 hover:bg-[#f7f2ed]'}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Orders List */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16">
        <div className="space-y-7">
          {orders.length ? orders.map((order, index) => {
            const amount = formatPrice(order.amount);
            const quantity = Number(order.quantity) || 1;
            const productName = getProductName(order);
            const status = order.status || 'pending';
            const address =
              order.address || order.shipping_address;
            const orderNumber =
              order.order_number || `ORD-${order.id}`;
            const createdAt = order.created_at;
            const productImage = getImageUrl(order);
            const unitPrice = formatPrice(
              order.product_price || amount / quantity
            );

            return (
              <motion.article
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: Math.min(index * 0.08, 0.4),
                }}
                className="bg-white border border-[#eee7e0] shadow-[0_4px_25px_rgba(41,35,31,0.035)]"
              >
                {/* Order Top */}
                <div className="px-5 sm:px-8 py-6 border-b border-[#eee7e0] bg-[#fdfcfb]">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-semibold">
                          {t('Order reference')}
                        </span>

                        <span className="text-sm font-semibold text-[#29231f]">
                          #{orderNumber}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-stone-500">
                        <CalendarDays
                          size={15}
                          className="text-[#a77b55]"
                        />
                        <span>
                          {t('Placed on {date}', { date: getOrderDate(createdAt) })}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                      <span
                        className={`inline-flex items-center gap-2 w-fit px-4 py-2 border text-[10px] font-bold uppercase tracking-[0.15em] ${getStatusColor(status)}`}
                      >
                        {getStatusIcon(status)}
                        {t(status)}
                      </span>

                      <div className="sm:text-right">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400 mb-1">
                          {t('Order total')}
                        </p>
                        <p className="font-serif text-2xl text-[#a77b55]">
                          {amount.toFixed(2)}{' '}
                          <span className="text-sm font-sans">
                            {t('Birr')}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Product Details */}
                <div className="p-5 sm:p-8">
                  <div className="flex flex-col sm:flex-row gap-5 sm:gap-7">
                    <div className="w-full sm:w-32 h-48 sm:h-32 shrink-0 bg-[#f7f2ed] overflow-hidden">
                      <img
                        src={productImage}
                        alt={productName}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src =
                            `https://picsum.photos/seed/fallback${order.id}/300/300`;
                        }}
                      />
                    </div>

                    <div className="flex-1 flex flex-col justify-center">
                      <span className="text-[10px] uppercase tracking-[0.25em] text-[#a77b55] font-semibold mb-2">
                        {t('Melake Collection')}
                      </span>

                      <h2 className="font-serif text-2xl text-[#29231f] mb-3">
                        {productName}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-500">
                        <span>
                          {t('Quantity')}:{' '}
                          <strong className="text-[#29231f] font-medium">
                            {quantity}
                          </strong>
                        </span>

                        <span className="hidden sm:block w-1 h-1 rounded-full bg-[#c7aa91]" />

                        <span>
                          {t('Unit price')}:{' '}
                          <strong className="text-[#29231f] font-medium">
                            {unitPrice.toFixed(2)} {t('Birr')}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="sm:text-right sm:self-center border-t sm:border-0 border-[#eee7e0] pt-4 sm:pt-0">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400 mb-2">
                        {t('Subtotal')}
                      </p>
                      <p className="font-serif text-xl text-[#29231f]">
                        {amount.toFixed(2)} {t('Birr')}
                      </p>
                    </div>
                  </div>

                  {/* Shipping Address */}
                  <div className="mt-8 pt-6 border-t border-[#eee7e0]">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 bg-[#f7f2ed] flex items-center justify-center shrink-0">
                        <MapPin
                          size={17}
                          className="text-[#a77b55]"
                        />
                      </div>

                      <div>
                        <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-semibold mb-2">
                          {t('Delivery address')}
                        </p>

                        <p className="text-sm text-stone-600 leading-6">
                          {address || t('Address not provided')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {order.payment_image && (
                    <div className="mt-6 border-t border-[#eee7e0] pt-5">
                      <a
                        href={getMediaUrl(order.payment_image)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-[#7b4b55] underline underline-offset-4"
                      >
                        {t('View your payment proof')}
                      </a>
                    </div>
                  )}

                  {status.toLowerCase() === 'cancelled' && order.cancellation_reason && (
                    <div className="mt-6 rounded-xl border border-rose-100 bg-rose-50 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-rose-700">{t('Cancellation reason')}</p>
                      <p className="mt-1 text-sm leading-6 text-rose-800">{order.cancellation_reason}</p>
                    </div>
                  )}

                  {status.toLowerCase() === 'pending' && (
                    <div className="mt-6 flex justify-end border-t border-[#eee7e0] pt-5">
                      <button
                        onClick={() => handleCancelOrder(order)}
                        className="text-sm font-medium text-red-600 transition-colors hover:text-red-800"
                      >
                        {t('Cancel order')}
                      </button>
                    </div>
                  )}
                </div>
              </motion.article>
            );
          }) : (
            <div className="border border-[#eee7e0] bg-white px-6 py-12 text-center">
              <p className="font-serif text-xl text-[#29231f]">{t('No matching orders')}</p>
              <p className="mt-2 text-sm text-stone-500">{t('Try another status filter to see more of your order history.')}</p>
            </div>
          )}
        </div>

        {rowCount > 0 && (
          <div className="mt-8 flex items-center justify-between border-t border-[#eee7e0] pt-5">
            <span className="text-xs text-stone-500">
              {t('Showing {start}–{end} of {count}', {
                start: (page - 1) * pageSize + 1,
                end: Math.min(page * pageSize, rowCount),
                count: rowCount,
              })}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                aria-label={t('Previous orders page')}
                className="flex h-9 w-9 items-center justify-center border border-[#d9c8b8] text-stone-600 disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs text-stone-500">{t('Page {page} of {count}', { page, count: pageCount })}</span>
              <button
                type="button"
                disabled={page >= pageCount}
                onClick={() => setPage((current) => current + 1)}
                aria-label={t('Next orders page')}
                className="flex h-9 w-9 items-center justify-center border border-[#d9c8b8] text-stone-600 disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Continue Shopping */}
        <div className="mt-12 text-center border-t border-[#eee7e0] pt-10">
          <p className="font-serif text-2xl text-[#29231f] mb-3">
            {t('Looking for something special?')}
          </p>

          <p className="text-sm text-stone-500 mb-6">
            {t('Discover more from our premium cosmetics collection.')}
          </p>

          <Link
            to="/products"
            className="inline-flex items-center gap-3 bg-[#29231f] text-white px-8 py-4 text-xs font-semibold tracking-[0.18em] hover:bg-[#a77b55] transition-all duration-300 group"
          >
            {t('CONTINUE SHOPPING')}
            <ArrowRight
              size={16}
              className="group-hover:translate-x-1 transition-transform"
            />
          </Link>
        </div>
      </section>
      {cancelOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <form onSubmit={confirmCancelOrder} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="font-serif text-xl font-semibold text-[#29231f]">{t('Cancel order #{number}', { number: cancelOrder.order_number })}</h2>
            <p className="mt-2 text-xs leading-5 text-stone-500">{t('Please tell us why you are cancelling. This reason will be visible to you and the store administrator.')}</p>
            <label className="mt-5 block text-xs font-semibold text-stone-600">
              {t('Cancellation reason')}
              <textarea required minLength={3} rows={4} value={cancellationReason} onChange={(event) => setCancellationReason(event.target.value)} className="mt-2 w-full resize-y rounded-xl border border-stone-200 p-3 text-sm font-normal outline-none focus:border-[#a77b55]" placeholder={t('Enter your reason...')} />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setCancelOrder(null)} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-stone-500 hover:bg-stone-100">{t('Keep order')}</button>
              <button className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700">{t('Confirm cancellation')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
