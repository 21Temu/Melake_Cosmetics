
import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Sparkles, Check } from 'lucide-react';
import { Product } from '../types';
import { useCartStore } from '../store/useCartStore';
import { toast } from './MessageModal';
import { motion } from 'framer-motion';
import { t } from '../i18n';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCartStore();
  const [isAdding, setIsAdding] = React.useState(false);
  const [justAdded, setJustAdded] = React.useState(false);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const token = localStorage.getItem('token');

    if (!token) {
      toast.error(t('Please login to add items to cart'));
      window.location.href = '/login';
      return;
    }

    const stock =
      typeof product.stock === 'number'
        ? product.stock
        : parseInt(product.stock as string) || 0;

    if (stock <= 0) {
      toast.error(t('Product is out of stock'));
      return;
    }

    setIsAdding(true);
    setJustAdded(false);

    try {
      const result = await addToCart(product, 1);

      if (result.success) {
        toast.success(
          t('{name} added to cart!', { name: product.name || product.product_name })
        );
        setJustAdded(true);
        window.setTimeout(() => setJustAdded(false), 1800);
      } else {
        toast.error(result.message ? t(result.message) : t('Failed to add to cart'));
      }
    } catch (error: any) {
      console.error('Error adding to cart:', error);
      toast.error(error.message ? t(error.message) : t('Failed to add to cart'));
    } finally {
      setIsAdding(false);
    }
  };

  const formatPrice = (price: any): string => {
    const numPrice =
      typeof price === 'string' ? parseFloat(price) : Number(price);

    return Number.isFinite(numPrice) ? numPrice.toFixed(2) : '0.00';
  };

  const getStock = (): number => {
    if (typeof product.stock === 'number') return product.stock;
    if (typeof product.stock === 'string') {
      return parseInt(product.stock) || 0;
    }
    return 0;
  };

  const getImageUrl = (): string => {
    const img = product.product_image || product.image;

    if (img) {
      return img.startsWith('http')
        ? img
        : `http://localhost:8000${img}`;
    }

    return `https://picsum.photos/seed/product-${product.id}/500/600`;
  };

  const stock = getStock();
  const price = formatPrice(product.price);
  const productId = product.product_id || product.id;
  const productName =
    product.name || product.product_name || t('Product');

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45 }}
      className="h-full"
    >
      <Link
        to={`/product/${productId}`}
        className="group flex flex-col h-full bg-white border border-[#eee7e0] overflow-hidden transition-all duration-500 hover:shadow-[0_12px_35px_rgba(41,35,31,0.10)] hover:-translate-y-1"
      >
        {/* Product Image */}
        <div className="relative aspect-[4/5] overflow-hidden bg-[#f7f2ed]">
          <img
            src={getImageUrl()}
            alt={productName}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src =
                `https://picsum.photos/seed/fallback-${product.id}/500/600`;
            }}
          />

          {/* Image Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

          {/* Collection Label */}
          <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm px-3 py-2">
            <Sparkles size={11} className="text-[#a77b55]" />
            <span className="text-[9px] uppercase tracking-[0.18em] font-semibold text-[#806044]">
              {t('Collection')}
            </span>
          </div>

          {/* Stock Status */}
          {stock <= 0 && (
            <div className="absolute inset-0 bg-[#29231f]/55 backdrop-blur-[2px] flex items-center justify-center">
              <span className="border border-white/70 text-white px-5 py-3 text-[10px] uppercase tracking-[0.25em] font-semibold">
                {t('Out of Stock')}
              </span>
            </div>
          )}

          {/* Quick Add Button */}
          {stock > 0 && (
            <button
              onClick={handleAddToCart}
              disabled={isAdding}
              aria-label={t('Add {name} to cart', { name: productName })}
              className="absolute bottom-4 right-4 w-12 h-12 flex items-center justify-center bg-white text-[#29231f] shadow-md transition-all duration-300 hover:bg-[#a77b55] hover:text-white disabled:opacity-60"
            >
              {isAdding ? (
                <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : justAdded ? (
                <Check size={19} />
              ) : (
                <ShoppingCart size={19} strokeWidth={1.6} />
              )}
            </button>
          )}
        </div>

        {/* Product Information */}
        <div className="flex flex-col flex-grow px-4 sm:px-5 pt-5 pb-5">
          <p className="text-[9px] uppercase tracking-[0.25em] text-[#a77b55] font-semibold mb-2">
            {t('Melake Mihiret Cosmetics')}
          </p>

          <h3 className="font-serif text-lg sm:text-xl leading-snug text-[#29231f] line-clamp-2 group-hover:text-[#a77b55] transition-colors duration-300">
            {productName}
          </h3>

          <div className="mt-auto pt-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.15em] text-stone-400 mb-1">
                {t('Price')}
              </p>
              <span className="font-serif text-lg sm:text-xl text-[#29231f]">
                {price}{' '}
                <span className="font-sans text-xs text-stone-500">
                  {t('Birr')}
                </span>
              </span>
            </div>

            <span className="text-[9px] uppercase tracking-[0.15em] text-[#a77b55] font-semibold border-b border-[#d9c5b2] pb-1 group-hover:border-[#a77b55] transition-colors">
              {t('View Details')}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
