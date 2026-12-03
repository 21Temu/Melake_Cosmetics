
import { Link, useNavigate } from 'react-router-dom';
import {
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  ShoppingBag,
  X,
  ShieldCheck,
  Truck,
  Sparkles,
  ArrowLeft
} from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { toast } from '../components/MessageModal';
import { motion, AnimatePresence } from 'motion/react';
import { t } from '../i18n';

const formatPrice = (price: unknown): number => {
  if (price === undefined || price === null) return 0;

  const value = typeof price === 'string' ? parseFloat(price) : Number(price);

  return Number.isFinite(value) ? value : 0;
};

const getStock = (stock: unknown): number => {
  if (stock === undefined || stock === null) return 0;

  const value = typeof stock === 'string' ? parseInt(stock, 10) : Number(stock);

  return Number.isFinite(value) ? value : 0;
};

const getImageUrl = (product: any): string => {
  const image = product?.product_image || product?.image;

  if (image) {
    if (image.startsWith('http')) return image;

    return `http://localhost:8000${image}`;
  }

  return `https://picsum.photos/seed/${product?.id || product?.product_id || 'cosmetics'}/400/400`;
};

export default function Cart() {
  const {
    items,
    updateQuantity,
    removeFromCart,
    fetchCart,
    isLoading
  } = useCartStore();

  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const [deletingItemId, setDeletingItemId] = useState<number | null>(null);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [itemToDelete, setItemToDelete] = useState<{
    id: number;
    name: string;
  } | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    }
  }, [isAuthenticated, fetchCart]);

  const safeTotal = items.reduce((sum, item) => {
    const price = formatPrice(item.product.price);
    return sum + price * item.quantity;
  }, 0);

  const totalQuantity = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const formatCurrency = (price: number) =>
    `${price.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} ${t('Birr')}`;

  const handleRemoveItem = async (itemId: number, itemName: string) => {
    if (!itemId) {
      toast.error(t('Invalid item ID'));
      return;
    }

    setDeletingItemId(itemId);

    try {
      const result = await removeFromCart(itemId);

      if (result.success) {
        toast.success(t('{name} removed from your cart.', { name: itemName }));
      } else {
        toast.error(result.message ? t(result.message) : t('Failed to remove item.'));
      }
    } catch (error) {
      console.error('Remove cart item error:', error);
      toast.error(t('Failed to remove item.'));
    } finally {
      setDeletingItemId(null);
      setShowDeleteModal(false);
      setItemToDelete(null);
    }
  };

  const handleUpdateQuantity = async (
    itemId: number,
    newQuantity: number,
    itemName: string,
    stock: number
  ) => {
    if (!itemId) {
      toast.error(t('Invalid item ID'));
      return;
    }

    if (newQuantity < 1) return;

    if (newQuantity > stock) {
      toast.error(t('Requested quantity exceeds available stock.'));
      return;
    }

    setUpdatingItemId(itemId);

    try {
      const result = await updateQuantity(itemId, newQuantity);

      if (result.success) {
        toast.success(t('{name} quantity updated.', { name: itemName }));
      } else {
        toast.error(result.message ? t(result.message) : t('Failed to update quantity.'));
      }
    } catch (error) {
      console.error('Update quantity error:', error);
      toast.error(t('Failed to update {name} quantity.', { name: itemName }));
    } finally {
      setUpdatingItemId(null);
    }
  };

  const openDeleteModal = (itemId: number, itemName: string) => {
    setItemToDelete({ id: itemId, name: itemName });
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      handleRemoveItem(itemToDelete.id, itemToDelete.name);
    }
  };

  const cancelDelete = () => {
    if (deletingItemId !== null) return;

    setShowDeleteModal(false);
    setItemToDelete(null);
  };

  // Loading State
  if (isLoading) {
    return (
      <div className="min-h-[70vh] bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-14 h-14 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full border border-[#ead9c8]" />
            <div className="absolute inset-0 rounded-full border-t-2 border-[#a77b55] animate-spin" />
            <ShoppingBag
              size={20}
              className="absolute inset-0 m-auto text-[#a77b55]"
            />
          </div>

          <p className="text-[10px] uppercase tracking-[0.25em] text-[#a77b55]">
            Melake Mihiret
          </p>

          <h2 className="font-serif text-2xl text-[#29231f] mt-2">
            {t('Preparing your cart')}
          </h2>

          <p className="text-sm text-[#92877f] mt-2">
            {t('Please wait a moment...')}
          </p>
        </div>
      </div>
    );
  }

  // Empty Cart State
  if (items.length === 0) {
    return (
      <div className="min-h-[75vh] bg-white flex items-center justify-center px-5">
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-lg w-full text-center"
        >
          <div className="relative w-28 h-28 mx-auto mb-8">
            <div className="absolute inset-0 rounded-full border border-[#e9ddd1]" />

            <div className="absolute inset-3 rounded-full bg-[#faf7f3] flex items-center justify-center">
              <ShoppingBag
                size={38}
                strokeWidth={1.2}
                className="text-[#a77b55]"
              />
            </div>

            <Sparkles
              size={17}
              className="absolute -top-1 right-2 text-[#c9a786]"
            />
          </div>

          <p className="text-[10px] uppercase tracking-[0.3em] text-[#a77b55] mb-4">
            {t('Your shopping journey')}
          </p>

          <h1 className="font-serif text-4xl sm:text-5xl text-[#29231f] mb-5">
            {t('Your cart is empty')}
          </h1>

          <p className="text-[#82766d] text-sm leading-7 mb-9 max-w-sm mx-auto">
            {t('Your next beauty favorite is waiting to be discovered. Explore our collection and find something special.')}
          </p>

          <Link
            to="/products"
            className="inline-flex items-center justify-center gap-4 px-9 py-4 bg-[#29231f] text-white text-[10px] tracking-[0.2em] uppercase hover:bg-[#a77b55] transition-all duration-300"
          >
            {t('Explore Collection')}
            <ArrowRight size={16} />
          </Link>

          <div className="mt-10 pt-7 border-t border-[#eee8e2]">
            <p className="font-serif text-xl text-[#a77b55]">
              {t('Melake Mihiret Cosmetics')}
            </p>
            <p className="text-[9px] uppercase tracking-[0.25em] text-[#a49a91] mt-2">
              {t('Beauty • Elegance • Confidence')}
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen text-[#29231f]">

      {/* Page Header */}
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-12 lg:pt-16">

        <Link
          to="/products"
          className="inline-flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-[#92877f] hover:text-[#a77b55] transition-colors mb-9"
        >
          <ArrowLeft size={15} />
          {t('Continue Shopping')}
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-9 border-b border-[#eee8e2]">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-8 h-px bg-[#a77b55]" />
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#a77b55]">
                {t('Your selection')}
              </p>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#29231f]">
              {t('Shopping Bag')}
            </h1>

            <p className="text-sm text-[#92877f] mt-3">
              {t('Review your carefully selected beauty essentials.')}
            </p>
          </div>

          <div className="sm:text-right">
            <p className="font-serif text-3xl text-[#a77b55]">
              {totalQuantity}
            </p>
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#92877f] mt-1">
              {t('Total items')}
            </p>
          </div>
        </div>
      </div>

      {/* Cart Content */}
      <main className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-10 lg:py-14">

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12 lg:gap-16">

          {/* Cart Items */}
          <section>
            <div className="flex items-center justify-between mb-7">
              <h2 className="font-serif text-2xl text-[#29231f]">
                {t('Your Items')}
              </h2>

              <span className="text-[10px] uppercase tracking-[0.15em] text-[#a77b55]">
                {items.length} {t(items.length === 1 ? 'Product' : 'Products')}
              </span>
            </div>

            <div className="space-y-5">
              {items.map((item, index) => {
                const price = formatPrice(item.product.price);
                const itemTotal = price * item.quantity;

                const productId =
                  item.product.product_id || item.product.id;

                const productName =
                  item.product.name ||
                  item.product.product_name ||
                  t('Product');

                const productImage = getImageUrl(item.product);
                const stock = getStock(item.product.stock);

                const isUpdating = updatingItemId === item.id;
                const isDeleting = deletingItemId === item.id;

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.06 }}
                    className="group flex flex-col sm:flex-row gap-5 sm:gap-7 p-4 sm:p-5 border border-[#eee8e2] hover:border-[#d9c5b3] transition-all duration-300"
                  >
                    {/* Product Image */}
                    <Link
                      to={`/product/${productId}`}
                      className="relative shrink-0 overflow-hidden bg-[#f7f4f0] w-full sm:w-32 h-44 sm:h-36"
                    >
                      <img
                        src={productImage}
                        alt={productName}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src =
                            `https://picsum.photos/seed/fallback${productId}/400/400`;
                        }}
                      />
                    </Link>

                    {/* Product Information */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">

                      <div className="flex justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-[9px] uppercase tracking-[0.2em] text-[#a77b55] mb-2">
                            {t(item.product.category_name || 'Cosmetics')}
                          </p>

                          <Link
                            to={`/product/${productId}`}
                            className="font-serif text-xl sm:text-2xl text-[#29231f] hover:text-[#a77b55] transition-colors line-clamp-2"
                          >
                            {productName}
                          </Link>

                          <p className="text-xs text-[#92877f] mt-2">
                            {formatCurrency(price)} / {t('item')}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-serif text-lg sm:text-xl text-[#a77b55]">
                            {formatCurrency(itemTotal)}
                          </p>

                          <button
                            onClick={() =>
                              openDeleteModal(item.id, productName)
                            }
                            disabled={isDeleting}
                            aria-label={t('Remove {name}', { name: productName })}
                            className="mt-4 inline-flex items-center gap-2 text-[9px] uppercase tracking-[0.13em] text-[#a49a91] hover:text-red-500 transition-colors disabled:opacity-40"
                          >
                            {isDeleting ? (
                              <span className="w-3 h-3 rounded-full border border-red-400 border-t-transparent animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                            {t('Remove')}
                          </button>
                        </div>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center justify-between mt-6">
                        <div className="flex items-center border border-[#e9e2dc] h-10">
                          <button
                            onClick={() =>
                              handleUpdateQuantity(
                                item.id,
                                item.quantity - 1,
                                productName,
                                stock
                              )
                            }
                            disabled={item.quantity <= 1 || isUpdating}
                            aria-label={t('Decrease quantity')}
                            className="w-10 h-full flex items-center justify-center text-[#82766d] hover:text-[#a77b55] hover:bg-[#faf7f3] disabled:opacity-30 transition-colors"
                          >
                            <Minus size={14} />
                          </button>

                          <span className="w-9 text-center text-sm font-medium">
                            {isUpdating ? (
                              <span className="inline-block w-3 h-3 rounded-full border border-[#a77b55] border-t-transparent animate-spin" />
                            ) : (
                              item.quantity
                            )}
                          </span>

                          <button
                            onClick={() =>
                              handleUpdateQuantity(
                                item.id,
                                item.quantity + 1,
                                productName,
                                stock
                              )
                            }
                            disabled={
                              item.quantity >= stock || isUpdating
                            }
                            aria-label={t('Increase quantity')}
                            className="w-10 h-full flex items-center justify-center text-[#82766d] hover:text-[#a77b55] hover:bg-[#faf7f3] disabled:opacity-30 transition-colors"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <p className="text-[9px] uppercase tracking-[0.12em] text-[#a49a91]">
                          {stock > 0 ? t('{count} available', { count: stock }) : t('Stock unavailable')}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Order Summary */}
          <aside>
            <div className="lg:sticky lg:top-28 bg-[#faf8f5] border border-[#eee8e2] p-6 sm:p-8">

              <div className="flex items-center gap-3 mb-7">
                <span className="w-7 h-px bg-[#a77b55]" />
                <p className="text-[10px] uppercase tracking-[0.25em] text-[#a77b55]">
                  {t('Your purchase')}
                </p>
              </div>

              <h2 className="font-serif text-3xl text-[#29231f] mb-8">
                {t('Order Summary')}
              </h2>

              {/* Summary Details */}
              <div className="space-y-5 pb-7 border-b border-[#e9e0d8]">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-[#82766d]">
                    {t('Subtotal ({count} items)', { count: totalQuantity })}
                  </span>

                  <span className="text-[#29231f] font-medium">
                    {formatCurrency(safeTotal)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-sm">
                  <span className="text-[#82766d]">
                    {t('Delivery')}
                  </span>

                  <span className="text-[#a77b55] text-xs">
                    {t('Calculated at checkout')}
                  </span>
                </div>
              </div>

              {/* Total */}
              <div className="flex justify-between items-center py-7">
                <span className="font-serif text-xl text-[#29231f]">
                  {t('Total')}
                </span>

                <span className="font-serif text-2xl text-[#a77b55]">
                  {formatCurrency(safeTotal)}
                </span>
              </div>

              {/* Checkout */}
              <button
                onClick={() => navigate('/checkout')}
                disabled={items.length === 0}
                className="w-full flex items-center justify-center gap-3 bg-[#29231f] text-white py-5 px-6 text-[10px] uppercase tracking-[0.2em] hover:bg-[#a77b55] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                {t('Proceed to Checkout')}

                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>

              <Link
                to="/products"
                className="flex items-center justify-center gap-2 mt-6 text-[10px] uppercase tracking-[0.15em] text-[#82766d] hover:text-[#a77b55] transition-colors"
              >
                <ArrowLeft size={14} />
                {t('Continue Shopping')}
              </Link>

              {/* Trust Information */}
              <div className="mt-8 pt-7 border-t border-[#e9e0d8] space-y-5">
                <div className="flex items-center gap-3">
                  <ShieldCheck
                    size={19}
                    className="text-[#a77b55] shrink-0"
                  />

                  <p className="text-xs text-[#82766d]">
                    {t('Secure checkout experience')}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Truck
                    size={19}
                    className="text-[#a77b55] shrink-0"
                  />

                  <p className="text-xs text-[#82766d]">
                    {t('Delivery options at checkout')}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Sparkles
                    size={19}
                    className="text-[#a77b55] shrink-0"
                  />

                  <p className="text-xs text-[#82766d]">
                    {t('Carefully selected beauty products')}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm px-5"
            onClick={cancelDelete}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-md shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-[#eee8e2]">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.25em] text-[#a77b55] mb-1">
                    {t('Your shopping bag')}
                  </p>

                  <h3 className="font-serif text-2xl text-[#29231f]">
                    {t('Remove Item?')}
                  </h3>
                </div>

                <button
                  onClick={cancelDelete}
                  disabled={deletingItemId !== null}
                  aria-label={t('Close dialog')}
                  className="w-9 h-9 flex items-center justify-center text-[#82766d] hover:bg-[#faf7f3] hover:text-[#a77b55] transition-colors disabled:opacity-40"
                >
                  <X size={19} />
                </button>
              </div>

              {/* Modal Content */}
              <div className="px-6 py-7">
                <div className="w-14 h-14 bg-[#faf4ef] flex items-center justify-center mb-5">
                  <Trash2 size={23} className="text-[#a77b55]" />
                </div>

                <p className="text-sm text-[#51463e] leading-7">
                  {t('Are you sure you want to remove')}{' '}
                  <span className="font-semibold text-[#a77b55]">
                    {itemToDelete?.name}
                  </span>{' '}
                  {t('from your shopping bag?')}
                </p>

                <p className="text-xs text-[#a49a91] mt-3">
                  {t('You can always add this product again later.')}
                </p>
              </div>

              {/* Modal Actions */}
              <div className="px-6 py-5 border-t border-[#eee8e2] flex flex-col sm:flex-row gap-3">
                <button
                  onClick={cancelDelete}
                  disabled={deletingItemId !== null}
                  className="flex-1 py-3.5 border border-[#e9e0d8] text-[#655950] text-[10px] uppercase tracking-[0.15em] hover:bg-[#faf7f3] transition-colors disabled:opacity-40"
                >
                  {t('Keep Item')}
                </button>

                <button
                  onClick={confirmDelete}
                  disabled={deletingItemId !== null}
                  className="flex-1 py-3.5 bg-[#29231f] text-white text-[10px] uppercase tracking-[0.15em] hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {deletingItemId !== null ? (
                    <>
                      <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      {t('Removing...')}
                    </>
                  ) : (
                    t('Remove Item')
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
