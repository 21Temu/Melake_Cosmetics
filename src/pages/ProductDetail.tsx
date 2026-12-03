
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Minus,
  Plus,
  ShoppingBag,
  ArrowLeft,
  ShieldCheck,
  Truck,
  RefreshCw,
  Sparkles,
  Check,
  Package
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  createRealtimeClient,
  type MaterializedLiveQuerySubscription,
  type SealedLiveQuery,
} from '@neon/realtime/client';
import { Product } from '../types';
import { apiClient } from '../api/client';
import { useCartStore } from '../store/useCartStore';
import { toast } from '../components/MessageModal';
import { t } from '../i18n';

interface LiveProduct {
  product_id: number;
  product_name: string;
  description: string;
  price: string;
  stock: number;
  product_image: string | null;
  category_name: string;
}

interface LiveProductQueryResponse {
  query: SealedLiveQuery<LiveProduct>;
  realtime_url: string;
}

const Reveal = ({
  children,
  delay = 0,
  className = ''
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 22 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export default function ProductDetail() {
  const { id, slug } = useParams<{ id?: string; slug?: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCartStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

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

  useEffect(() => {
    const fetchProduct = async () => {
      setIsLoading(true);
      setError(null);
      setQuantity(1);

      const identifier = id || slug;

      if (!identifier) {
        setError(        t('No product identifier provided.'));
        setIsLoading(false);
        return;
      }

      try {
        const res = await apiClient.get(`products/${identifier}/`);
        const fetchedProduct = res.data;

        if (!fetchedProduct) {
          throw new Error(t('No product data received.'));
        }

        const processedProduct: Product = {
          id: fetchedProduct.product_id || fetchedProduct.id,
          product_id: fetchedProduct.product_id,
          name: fetchedProduct.product_name || fetchedProduct.name,
          product_name: fetchedProduct.product_name,
          description: fetchedProduct.description || '',
          price: formatPrice(fetchedProduct.price),
          stock: getStock(fetchedProduct.stock),
          image: fetchedProduct.product_image || fetchedProduct.image,
          product_image: fetchedProduct.product_image,
          category: fetchedProduct.category_name || fetchedProduct.category,
          category_name: fetchedProduct.category_name,
          is_featured:
            fetchedProduct.status === true || fetchedProduct.is_featured,
          status: fetchedProduct.status,
          sold_count: fetchedProduct.sold_count || 0,
          created_at: fetchedProduct.created_at,
          slug: fetchedProduct.slug
        };

        setProduct(processedProduct);
      } catch (err: any) {
        console.error('Error fetching product:', err);
        setError(
          err.response?.data?.message ||
          t(err.message || 'Failed to load product.')
        );
        toast.error(t('Failed to load product details.'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchProduct();
  }, [id, slug]);

  useEffect(() => {
    const productId = product?.id;
    if (!productId) return;

    let disposed = false;
    let renewalTimer: ReturnType<typeof setTimeout> | undefined;
    let subscription: MaterializedLiveQuerySubscription<LiveProduct> | undefined;
    let client: ReturnType<typeof createRealtimeClient> | undefined;
    let hasReportedError = false;
    let subscriptionFailed = false;

    const fetchSealedQuery = async () => {
      const response = await apiClient.post<LiveProductQueryResponse>(
        `products/${productId}/live-query/`,
        {},
      );
      return response.data;
    };

    const applyLiveProduct = (liveProduct: LiveProduct) => {
      const liveStock = getStock(liveProduct.stock);
      setProduct((current) => {
        if (!current) return current;
        return {
          ...current,
          name: liveProduct.product_name,
          description: liveProduct.description,
          price: formatPrice(liveProduct.price),
          stock: liveStock,
          image: liveProduct.product_image || current.image,
          product_image: liveProduct.product_image || current.image,
        };
      });
      setQuantity((current) => Math.min(current, liveStock || 1));
    };

    const reportUnavailable = (error: unknown) => {
      if (disposed || hasReportedError) return;
      hasReportedError = true;
      console.error('Live product updates are unavailable:', error);
      toast.error(t('Live product updates are temporarily unavailable.'));
    };

    const scheduleRenewal = (expiresAt: number) => {
      if (renewalTimer) clearTimeout(renewalTimer);
      renewalTimer = setTimeout(() => {
        void renewQuery();
      }, Math.max(0, expiresAt - Date.now() - 10_000));
    };

    const renewQuery = async () => {
      if (disposed || subscriptionFailed || !subscription) return;

      let next: LiveProductQueryResponse;
      try {
        next = await fetchSealedQuery();
      } catch (error) {
        reportUnavailable(error);
        if (!disposed && !subscriptionFailed) {
          renewalTimer = setTimeout(() => {
            void renewQuery();
          }, 1_000);
        }
        return;
      }

      if (disposed || subscriptionFailed || !subscription) return;
      scheduleRenewal(next.query.expiresAt);
      try {
        await subscription.renew(next.query);
      } catch (error) {
        subscriptionFailed = true;
        if (renewalTimer) clearTimeout(renewalTimer);
        reportUnavailable(error);
      }
    };

    const startSubscription = async () => {
      try {
        const initial = await fetchSealedQuery();
        if (disposed) return;

        client = createRealtimeClient({ url: initial.realtime_url });
        subscription = client.subscribe(initial.query);
        subscription.onChange((snapshot) => {
          if (snapshot.status === 'error') {
            subscriptionFailed = true;
            if (renewalTimer) clearTimeout(renewalTimer);
            reportUnavailable(snapshot.error);
            return;
          }
          if (snapshot.data === undefined) return;

          const liveProduct = snapshot.data[0];
          if (liveProduct) {
            applyLiveProduct(liveProduct);
          } else {
            setError(t('The product you are looking for could not be found.'));
            setProduct(null);
          }
        });
        scheduleRenewal(initial.query.expiresAt);
      } catch (error) {
        reportUnavailable(error);
      }
    };

    void startSubscription();
    return () => {
      disposed = true;
      if (renewalTimer) clearTimeout(renewalTimer);
      subscription?.unsubscribe();
      client?.close();
    };
  }, [product?.id]);

  const currentStock = getStock(product?.stock);
  const currentPrice = formatPrice(product?.price);

  const productName =
    product?.name || product?.product_name || t('Product');

  const categoryName = product
    ? typeof product.category === 'string'
      ? t(product.category_name || product.category)
      : t(product.category?.name || product.category_name || 'Cosmetics')
    : t('Cosmetics');

  const getProductImage = (): string => {
    const image = product?.product_image || product?.image;

    if (!image) {
      return `https://picsum.photos/seed/${product?.id || 'cosmetics'}/900/1100`;
    }

    if (image.startsWith('http')) {
      return image;
    }

    return `http://localhost:8000${image}`;
  };

  const productImage = getProductImage();

  const handleQuantityChange = (type: 'increment' | 'decrement') => {
    if (type === 'increment' && quantity < currentStock) {
      setQuantity((previous) => previous + 1);
    }

    if (type === 'decrement' && quantity > 1) {
      setQuantity((previous) => previous - 1);
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;

    if (currentStock <= 0) {
      toast.error(t('This product is currently out of stock.'));
      return;
    }

    if (quantity > currentStock) {
      toast.error(t('The requested quantity is not available.'));
      return;
    }

    try {
      setIsAddingToCart(true);

      const productWithNumberPrice = {
        ...product,
        price: currentPrice,
        stock: currentStock
      };

      await addToCart(productWithNumberPrice, quantity);

      toast.success(t('{count} {name} added to your cart.', { count: quantity, name: productName }));
    } catch (err) {
      console.error('Add to cart error:', err);
      toast.error(t('Unable to add this product to your cart.'));
    } finally {
      setIsAddingToCart(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-[75vh] bg-white flex items-center justify-center px-6">
        <div className="text-center">
          <div className="relative mx-auto mb-6 w-14 h-14">
            <div className="absolute inset-0 rounded-full border border-[#ead9c8]" />
            <div className="absolute inset-0 rounded-full border-t-2 border-[#a77b55] animate-spin" />
            <Sparkles
              size={20}
              className="absolute inset-0 m-auto text-[#a77b55]"
            />
          </div>
          <p className="text-sm tracking-[0.2em] uppercase text-[#a77b55]">
            {t('Please wait')}
          </p>
          <h2 className="font-serif text-2xl text-[#29231f] mt-2">
            {t('Preparing your experience')}
          </h2>
          <p className="text-sm text-[#92877f] mt-2">
            {t('Loading product details...')}
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !product) {
    return (
      <div className="min-h-[70vh] bg-white flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <div className="w-20 h-20 rounded-full bg-[#f8f3ee] flex items-center justify-center mx-auto mb-6">
            <Package size={30} className="text-[#a77b55]" />
          </div>

          <p className="text-xs uppercase tracking-[0.25em] text-[#a77b55] mb-3">
            {t('Product unavailable')}
          </p>

          <h2 className="font-serif text-4xl text-[#29231f] mb-4">
            {t('Something went wrong')}
          </h2>

          <p className="text-[#857a72] text-sm leading-7 mb-8">
            {t(error || 'The product you are looking for could not be found.')}
          </p>

          <button
            onClick={() => navigate('/products')}
            className="inline-flex items-center gap-3 px-8 py-4 bg-[#29231f] text-white text-sm tracking-wider hover:bg-[#a77b55] transition-colors duration-300"
          >
            <ArrowLeft size={17} />
            {t('RETURN TO SHOP')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen text-[#29231f]">

      {/* Breadcrumb / Back Navigation */}
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-8">
        <button
          onClick={() => navigate(-1)}
          className="group inline-flex items-center gap-3 text-xs tracking-[0.15em] uppercase text-[#92877f] hover:text-[#a77b55] transition-colors"
        >
          <span className="w-9 h-9 rounded-full border border-[#e9e2dc] flex items-center justify-center group-hover:border-[#a77b55] transition-colors">
            <ArrowLeft size={15} />
          </span>
          {t('Back to shopping')}
        </button>
      </div>

      {/* Main Product Section */}
      <main className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center">

          {/* Product Image */}
          <Reveal className="relative mx-auto w-full max-w-[400px]">
            <div className="relative bg-[#f7f4f0] overflow-hidden aspect-[4/5] max-h-[500px]">
              <img
                src={productImage}
                alt={productName}
                className="w-full h-full object-cover transition-transform duration-1000 hover:scale-[1.04]"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src =
                    `https://picsum.photos/seed/fallback${product.id}/900/1100`;
                }}
              />

              {/* Image Label */}
              <div className="absolute top-5 left-5">
                <span className="bg-white/90 backdrop-blur-sm px-4 py-2 text-[10px] tracking-[0.2em] uppercase text-[#725b49]">
                  Melake Mihiret
                </span>
              </div>

              {product.is_featured && (
                <div className="absolute top-5 right-5">
                  <span className="bg-[#a77b55] text-white px-4 py-2 text-[10px] tracking-[0.15em] uppercase flex items-center gap-2">
                    <Sparkles size={12} />
                      {t('Featured')}
                  </span>
                </div>
              )}

              {/* Image Bottom Label */}
              <div className="absolute bottom-5 left-5 right-5">
                <div className="bg-white/85 backdrop-blur-md px-5 py-4 flex items-center justify-between">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-[#a77b55]">
                      {t('Carefully selected')}
                    </p>
                    <p className="font-serif text-lg mt-1">
                      {t('Beauty in every detail')}
                    </p>
                  </div>
                  <Sparkles size={20} className="text-[#a77b55]" />
                </div>
              </div>
            </div>
          </Reveal>

          {/* Product Information */}
          <Reveal delay={0.15} className="flex flex-col">
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-8 h-px bg-[#a77b55]" />
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#a77b55]">
                {categoryName}
                </p>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] leading-[1.12] text-[#29231f]">
                {productName}
              </h1>

              <div className="mt-7 flex items-center gap-4">
                <span className="font-serif text-3xl text-[#a77b55]">
                  {currentPrice.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })}{' '}
                  <span className="text-lg">{t('Birr')}</span>
                </span>
              </div>
            </div>

            <div className="w-16 h-px bg-[#e6d8ca] mb-7" />

            {/* Description */}
            <p className="text-[#82766d] leading-8 text-[15px] max-w-xl">
              {product.description ||
                t('Discover a carefully selected beauty essential, created to complement your daily beauty routine.')}
            </p>

            {/* Availability */}
            <div className="mt-9 py-6 border-y border-[#eee8e2]">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#92877f] mb-2">
                    {t('Availability')}
                  </p>

                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        currentStock > 0 ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                    />
                    <span className="text-sm font-medium">
                      {t(currentStock > 0 ? 'Available now' : 'Currently unavailable')}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#92877f] mb-2">
                    {t('Stock')}
                  </p>
                  <p className="text-sm text-[#82766d]">
                    {currentStock > 0
                      ? t('{count} items available', { count: currentStock })
                      : t('Out of stock')}
                  </p>
                </div>
              </div>
            </div>

            {/* Quantity and Cart */}
            <div className="mt-8">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#92877f] mb-4">
                {t('Select quantity')}
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                {/* Quantity Selector */}
                <div className="flex items-center justify-between border border-[#e9e2dc] h-[58px] px-3 sm:w-[150px]">
                  <button
                    onClick={() => handleQuantityChange('decrement')}
                    disabled={quantity <= 1 || currentStock <= 0}
                    aria-label={t('Decrease quantity')}
                    className="w-9 h-9 flex items-center justify-center text-[#82766d] hover:text-[#a77b55] disabled:opacity-30 transition-colors"
                  >
                    <Minus size={16} />
                  </button>

                  <span className="font-serif text-lg min-w-[25px] text-center">
                    {quantity}
                  </span>

                  <button
                    onClick={() => handleQuantityChange('increment')}
                    disabled={quantity >= currentStock || currentStock <= 0}
                    aria-label={t('Increase quantity')}
                    className="w-9 h-9 flex items-center justify-center text-[#82766d] hover:text-[#a77b55] disabled:opacity-30 transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                {/* Add to Cart */}
                <button
                  onClick={handleAddToCart}
                  disabled={currentStock <= 0 || isAddingToCart}
                  className="flex-1 h-[58px] flex items-center justify-center gap-3 bg-[#29231f] text-white text-[11px] uppercase tracking-[0.2em] hover:bg-[#a77b55] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  {isAddingToCart ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      {t('Adding...')}
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={18} />
                      {t(currentStock > 0 ? 'Add to bag' : 'Out of stock')}
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Product Total */}
            <div className="mt-6 flex items-center justify-between bg-[#faf8f5] px-5 py-4">
              <span className="text-xs text-[#82766d] tracking-wider">
                {t('Subtotal')}
              </span>
              <span className="font-serif text-xl text-[#a77b55]">
                {(currentPrice * quantity).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}{' '}
                {t('Birr')}
              </span>
            </div>

            {/* Trust Features */}
            <div className="mt-10 grid grid-cols-3 gap-3">
              <div className="text-center">
                <div className="w-11 h-11 rounded-full bg-[#f8f4ef] flex items-center justify-center mx-auto mb-3">
                  <ShieldCheck size={19} className="text-[#a77b55]" />
                </div>
                <p className="text-[9px] uppercase tracking-[0.12em] text-[#82766d]">
                  {t('Quality')}
                </p>
                <p className="text-[9px] text-[#a49a91] mt-1">{t('Selected products')}</p>
              </div>

              <div className="text-center">
                <div className="w-11 h-11 rounded-full bg-[#f8f4ef] flex items-center justify-center mx-auto mb-3">
                  <Truck size={19} className="text-[#a77b55]" />
                </div>
                <p className="text-[9px] uppercase tracking-[0.12em] text-[#82766d]">
                  {t('Delivery')}
                </p>
                <p className="text-[9px] text-[#a49a91] mt-1">{t('Delivery options')}</p>
              </div>

              <div className="text-center">
                <div className="w-11 h-11 rounded-full bg-[#f8f4ef] flex items-center justify-center mx-auto mb-3">
                  <RefreshCw size={19} className="text-[#a77b55]" />
                </div>
                <p className="text-[9px] uppercase tracking-[0.12em] text-[#82766d]">
                  {t('Support')}
                </p>
                <p className="text-[9px] text-[#a49a91] mt-1">{t('Customer care')}</p>
              </div>
            </div>
          </Reveal>
        </div>
      </main>

      {/* Bottom Brand Statement */}
      <section className="border-t border-[#eee8e2] bg-[#faf8f5]">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-12 lg:py-16">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#a77b55] mb-3">
                {t('Melake Mihiret Cosmetics')}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#29231f]">
                {t('Your beauty, your expression.')}
              </h2>
            </div>

            <button
              onClick={() => navigate('/products')}
              className="inline-flex items-center gap-4 border border-[#d8c8b9] px-7 py-4 text-[10px] tracking-[0.2em] uppercase text-[#725b49] hover:bg-[#29231f] hover:text-white hover:border-[#29231f] transition-all duration-300"
            >
              {t('Explore collection')}
              <ArrowLeft size={15} className="rotate-180" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
