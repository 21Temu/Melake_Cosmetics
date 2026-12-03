
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  ShieldCheck,
  Truck,
  Heart,
  Star,
  Instagram,
  ShoppingBag,
  Flower2,
} from 'lucide-react';

import ProductCard from '../components/ProductCard';
import { Product } from '../types';
import { apiClient } from '../api/client';
import { t } from '../i18n';

// --------------------------------------------------
// DATA
// --------------------------------------------------

const CATEGORIES = [
  {
    name: 'Face',
    subtitle: 'Your natural radiance',
    description: 'Discover complexion essentials that celebrate your natural beauty.',
    slug: 'face',
    image:
      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Lips',
    subtitle: 'Make a statement',
    description: 'Beautiful shades, luxurious textures, unforgettable confidence.',
    slug: 'lips',
    image:
      'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Eyes',
    subtitle: 'Eyes that captivate',
    description: 'Everything you need to create your signature look.',
    slug: 'eyes',
    image:
      'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=900&q=85',
  },
];

const BENEFITS = [
  {
    icon: Sparkles,
    title: 'Beauty in every detail',
    description: 'Thoughtfully selected beauty essentials for your everyday glow.',
  },
  {
    icon: ShieldCheck,
    title: 'Quality you can trust',
    description: 'Carefully selected products with quality at the heart of everything.',
  },
  {
    icon: Truck,
    title: 'Delivered with care',
    description: 'A smooth shopping experience from our store to your doorstep.',
  },
  {
    icon: Heart,
    title: 'Made for your confidence',
    description: 'Beauty is personal. Find products that make you feel like you.',
  },
];

// --------------------------------------------------
// FALLBACK PRODUCTS
// --------------------------------------------------

const mk = (
  id: number,
  name: string,
  slug: string,
  description: string,
  price: number,
  stock: number,
  cat: [number, string, string]
): Product => ({
  id,
  name,
  slug,
  description,
  price,
  stock,
  category: {
    id: cat[0],
    name: cat[1],
    slug: cat[2],
  },
  image: `https://picsum.photos/seed/cosmetics${id}/500/600`,
  is_featured: true,
  created_at: new Date().toISOString(),
});

const FACE: [number, string, string] = [1, 'Face', 'face'];
const LIPS: [number, string, string] = [2, 'Lips', 'lips'];
const EYES: [number, string, string] = [3, 'Eyes', 'eyes'];

const FALLBACK_PRODUCTS: Product[] = [
  mk(1, 'Luminous Silk Foundation', 'luminous-silk', 'Flawless coverage', 64, 10, FACE),
  mk(2, 'Velvet Matte Lipstick', 'velvet-matte', 'Long-lasting color', 38, 5, LIPS),
  mk(3, 'Radiant Glow Highlighter', 'radiant-glow', 'Subtle shimmer', 42, 15, FACE),
  mk(4, 'Volume Mascara', 'volume-mascara', 'Intense volume', 28, 20, EYES),
  mk(5, 'Nourishing Face Cream', 'nourishing-cream', 'Deep hydration', 45, 12, FACE),
  mk(6, 'Matte Lipstick Set', 'matte-lipstick', 'Set of 3 shades', 55, 8, LIPS),
];

// --------------------------------------------------
// ANIMATION
// --------------------------------------------------

const ease = [0.22, 1, 0.36, 1] as const;

function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, delay, ease }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// --------------------------------------------------
// MAIN HOMEPAGE
// --------------------------------------------------

export default function Home() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reduce = useReducedMotion();

  useEffect(() => {
    let active = true;

    const fetchProducts = async () => {
      try {
        const response = await apiClient.get('products/');

        const products = response.data?.results || response.data || [];

        if (active) {
          setFeaturedProducts(
            products.filter((product: Product) => product.is_featured).length
              ? products.filter((product: Product) => product.is_featured).slice(0, 8)
              : products.slice(0, 8)
          );
        }
      } catch (error) {
        console.error('Error fetching featured products:', error);

        if (active) {
          setFeaturedProducts(FALLBACK_PRODUCTS);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen overflow-hidden bg-white text-[#25211f]">

      {/* ==========================================
          HERO SECTION
      ========================================== */}

      <section className="relative bg-white">
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 pb-20 pt-12 sm:px-10 md:grid-cols-2 md:gap-16 md:pb-28 md:pt-20 lg:px-20">

          {/* LEFT CONTENT */}

          <div className="relative z-10 text-center md:text-left">

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="mb-7 inline-flex items-center gap-3"
            >
              <span className="h-px w-9 bg-[#bd9676]" />

              <span className="text-[10px] font-semibold uppercase tracking-[0.35em] text-[#a17a5c] sm:text-xs">
                {t('The Art of Beauty')}
              </span>

              <span className="h-px w-9 bg-[#bd9676]" />
            </motion.div>

            <motion.h1
              initial={reduce ? false : { opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.1, ease }}
              className="font-serif text-[48px] font-normal leading-[1.08] tracking-[-0.045em] sm:text-6xl lg:text-[76px]"
            >
              {t('Beauty is an')}
              <br />

              <span className="font-normal italic text-[#b28b6c]">
                {t('expression')}
              </span>

              <br />

              {t('of you.')}
            </motion.h1>

            <motion.p
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.25 }}
              className="mx-auto mt-7 max-w-md text-sm leading-8 text-[#85807b] sm:text-base md:mx-0"
            >
              {t('Discover a world of beautiful possibilities. Thoughtfully selected cosmetics and skincare essentials to celebrate your unique beauty.')}
            </motion.p>

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="mt-9 flex flex-wrap items-center justify-center gap-4 md:justify-start"
            >
              <Link
                to="/products"
                className="group inline-flex items-center gap-4 bg-[#29231f] px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-all duration-300 hover:bg-[#a17a5c]"
              >
                {t('Explore collection')}

                <ArrowRight
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>

              <Link
                to="/products"
                className="inline-flex items-center gap-2 border-b border-[#c7ad98] pb-2 text-xs font-medium text-[#51453e] transition-colors hover:text-[#b28b6c]"
              >
                {t('Discover more')}
                <ArrowUpRight size={14} />
              </Link>
            </motion.div>

            {/* TRUST INDICATOR */}

            <motion.div
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.7 }}
              className="mt-12 flex items-center justify-center gap-4 md:justify-start"
            >
              <div className="flex -space-x-3">
                {[
                  'photo-1534528741775-53994a69daeb',
                  'photo-1524504388940-b1c1722653e1',
                  'photo-1531123897727-8f129e1688ce',
                ].map((photo) => (
                  <img
                    key={photo}
                    src={`https://images.unsplash.com/${photo}?auto=format&fit=crop&w=100&h=100&q=80`}
                    alt={t('Beauty customer')}
                    className="h-9 w-9 rounded-full border-[3px] border-white object-cover"
                  />
                ))}
              </div>

              <div className="text-left">
                <div className="flex gap-0.5 text-[#bc966c]">
                  {[1, 2, 3, 4, 5].map((item) => (
                    <Star key={item} size={11} fill="currentColor" />
                  ))}
                </div>

                <p className="mt-1 text-[10px] tracking-wide text-[#88817a]">
                  {t('Beauty begins with confidence.')}
                </p>
              </div>
            </motion.div>
          </div>

          {/* RIGHT HERO IMAGE */}

          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, delay: 0.15, ease }}
            className="relative mx-auto w-full max-w-[540px]"
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-[#f6f1ed]">

              <img
                src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1100&q=90"
                alt={t('Elegant beauty portrait')}
                fetchPriority="high"
                className="h-full w-full object-cover object-center transition-transform duration-[1500ms] hover:scale-105"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />

              <div className="absolute bottom-7 left-7 text-white">
                <p className="text-[10px] uppercase tracking-[0.3em]">
                  Melake Mihiret
                </p>

                <p className="mt-2 font-serif text-3xl italic">
                  {t('Your beauty, your story.')}
                </p>
              </div>
            </div>

            {/* FLOATING PRODUCT CARD */}

            <motion.div
              animate={reduce ? undefined : { y: [0, -9, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-7 -left-3 flex max-w-[245px] items-center gap-4 border border-[#eee8e2] bg-white p-3 shadow-[0_15px_50px_rgba(0,0,0,0.08)] sm:-left-12 sm:p-4"
            >
              <img
                src="https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=180&h=180&q=85"
                alt="Luxury lipstick"
                className="h-16 w-16 object-cover"
              />

              <div>
                <p className="text-[9px] uppercase tracking-[0.2em] text-[#ad8b6e]">
                  {t('Customer favorite')}
                </p>

                <h3 className="mt-1 font-serif text-sm font-semibold">
                  {t('Velvet Collection')}
                </h3>

                <Link
                  to="/products"
                  className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider"
                >
                  {t('Shop now')}
                  <ArrowRight size={11} />
                </Link>
              </div>
            </motion.div>

            {/* DECORATIVE CIRCLE */}

            <div className="pointer-events-none absolute -right-5 -top-5 -z-10 h-32 w-32 rounded-full border border-[#e9ded4] sm:-right-10 sm:-top-10 sm:h-48 sm:w-48" />
          </motion.div>
        </div>
      </section>

      {/* ==========================================
          BENEFITS SECTION
      ========================================== */}

      <section className="border-y border-[#eee9e4] bg-[#fdfcfa]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-8 px-5 py-12 sm:px-10 md:grid-cols-4 md:gap-5 lg:px-20">

          {BENEFITS.map(({ icon: Icon, title, description }, index) => (
            <Reveal key={title} delay={index * 0.08}>
              <div className="flex flex-col items-center text-center md:flex-row md:items-start md:gap-4 md:text-left">
                <div className="mb-4 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e9ddd2] text-[#ad8768] md:mb-0">
                  <Icon size={19} strokeWidth={1.4} />
                </div>

                <div>
                  <h3 className="font-serif text-sm font-semibold sm:text-base">
                    {t(title)}
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-[#918a84]">
                    {t(description)}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ==========================================
          FEATURED PRODUCTS
      ========================================== */}

      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-20">

          <Reveal>
            <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">

              <div>
                <div className="mb-4 flex items-center gap-3">
                  <span className="h-px w-8 bg-[#bd9676]" />

                  <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#ad8768]">
                    {t('Curated for you')}
                  </span>
                </div>

                <h2 className="font-serif text-4xl font-normal tracking-tight sm:text-5xl">
                  {t('The beauty edit')}<span className="italic text-[#b28b6c]">.</span>
                </h2>

                <p className="mt-4 max-w-md text-sm leading-7 text-[#918a84]">
                  {t('Explore our most-loved beauty essentials, carefully selected to bring out your best.')}
                </p>
              </div>

              <Link
                to="/products"
                className="group inline-flex w-fit items-center gap-3 border-b border-[#c9ad96] pb-2 text-xs font-semibold uppercase tracking-[0.15em] transition-colors hover:text-[#ad8768]"
              >
                {t('View all products')}

                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
            </div>
          </Reveal>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-7">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="mb-4 aspect-[4/5] bg-[#f4f0ec]" />
                  <div className="mb-3 h-3 w-3/4 bg-[#f4f0ec]" />
                  <div className="h-3 w-1/3 bg-[#f4f0ec]" />
                </div>
              ))}
            </div>
          ) : featuredProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-7">
              {featuredProducts.map((product, index) => (
                <Reveal key={product.id ?? index} delay={index * 0.05}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <ShoppingBag className="mx-auto text-[#bd9676]" size={35} />

              <p className="mt-4 font-serif text-xl">
                {t('Something beautiful is coming.')}
              </p>

              <p className="mt-2 text-sm text-[#918a84]">
                {t('Check back soon for our latest collection.')}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ==========================================
          CATEGORY SECTION
      ========================================== */}

      <section className="bg-[#faf8f5] py-20 sm:py-28">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-20">

          <Reveal>
            <div className="mb-12 text-center">
              <div className="mb-5 flex items-center justify-center gap-3">
                <span className="h-px w-8 bg-[#bd9676]" />

                <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#ad8768]">
                  {t('Find your favorites')}
                </span>

                <span className="h-px w-8 bg-[#bd9676]" />
              </div>

              <h2 className="font-serif text-4xl font-normal sm:text-5xl">
                {t('Explore the collection')}
              </h2>

              <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#918a84]">
                {t('From effortless everyday beauty to your most glamorous moments, find everything you love.')}
              </p>
            </div>
          </Reveal>

          <div className="grid gap-5 sm:grid-cols-3 sm:gap-6">
            {CATEGORIES.map((category, index) => (
              <Reveal key={category.slug} delay={index * 0.12}>
                <Link
                  to={`/products?category=${category.slug}`}
                  className="group relative block overflow-hidden bg-[#eee8e2]"
                >
                  <div className="aspect-[4/5] overflow-hidden">
                    <img
                      src={category.image}
                      alt={t(category.name)}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-110"
                    />
                  </div>

                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-100" />

                  <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-7">

                    <span className="text-[9px] font-medium uppercase tracking-[0.25em] text-white/75">
                      {t(category.subtitle)}
                    </span>

                    <div className="mt-2 flex items-center justify-between gap-3">
                      <h3 className="font-serif text-3xl sm:text-4xl">
                        {t(category.name)}
                      </h3>

                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/60 transition-all duration-300 group-hover:border-white group-hover:bg-white group-hover:text-[#29231f]">
                        <ArrowUpRight size={19} />
                      </span>
                    </div>

                    <p className="mt-3 max-w-[260px] text-xs leading-6 text-white/75">
                      {t(category.description)}
                    </p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ==========================================
          BRAND STORY
      ========================================== */}

      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 sm:px-10 md:grid-cols-2 md:gap-20 lg:px-20">

          <Reveal>
            <div className="relative mx-auto max-w-[520px]">
              <div className="aspect-[5/4] overflow-hidden bg-[#f3eee9]">
                <img
                  src="https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1100&q=85"
                  alt={t('Luxury beauty and skincare products')}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-1000 hover:scale-105"
                />
              </div>

              <div className="absolute -bottom-7 -right-3 flex h-28 w-28 flex-col items-center justify-center rounded-full border border-[#e9ded4] bg-white text-center shadow-sm sm:-right-7 sm:h-36 sm:w-36">
                <Flower2 size={23} strokeWidth={1} className="text-[#b28b6c]" />

                <span className="mt-2 font-serif text-sm italic">
                  {t('Beauty')}
                </span>

                <span className="text-[9px] uppercase tracking-[0.2em] text-[#918a84]">
                  {t('In every detail')}
                </span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="mx-auto max-w-lg pt-5 md:pt-0">

              <div className="mb-5 flex items-center gap-3">
                <span className="h-px w-8 bg-[#bd9676]" />

                <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#ad8768]">
                  {t('Our philosophy')}
                </span>
              </div>

              <h2 className="font-serif text-4xl font-normal leading-tight tracking-tight sm:text-5xl">
                {t('More than beauty.')}
                <br />

                <span className="italic text-[#b28b6c]">
                  {t("It's a feeling.")}
                </span>
              </h2>

              <p className="mt-7 text-sm leading-8 text-[#89827c]">
                {t('At Melake Mihiret Cosmetics, we believe beauty is more than what you see in the mirror. It is the confidence to express yourself, the freedom to explore your style, and the joy of discovering what makes you feel wonderful.')}
              </p>

              <p className="mt-4 text-sm leading-8 text-[#89827c]">
                {t('Our collection brings together beauty essentials designed to make your everyday moments feel special.')}
              </p>

              <Link
                to="/products"
                className="group mt-9 inline-flex items-center gap-3 bg-[#29231f] px-8 py-4 text-[10px] font-semibold uppercase tracking-[0.17em] text-white transition-all duration-300 hover:bg-[#a17a5c]"
              >
                {t('Discover our collection')}

                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ==========================================
          NEWSLETTER / CLOSING BANNER
      ========================================== */}

      <section className="px-5 pb-20 sm:px-10 sm:pb-28 lg:px-20">
        <Reveal>
          <div className="relative mx-auto max-w-[1440px] overflow-hidden bg-[#29231f] px-6 py-20 text-center text-white sm:px-12 sm:py-24">

            <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full border border-white/10" />

            <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full border border-white/10" />

            <Sparkles
              size={26}
              strokeWidth={1}
              className="mx-auto mb-6 text-[#c6a080]"
            />

            <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-[#c6a080]">
              {t('A little luxury, every day')}
            </p>

            <h2 className="mx-auto mt-5 max-w-2xl font-serif text-4xl font-normal leading-tight sm:text-5xl md:text-6xl">
              {t('Your next favorite')}
              <br />

              <span className="italic text-[#c6a080]">
                {t('beauty moment awaits.')}
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-white/60">
              {t('Explore our collection and discover the beauty essentials that make every day extraordinary.')}
            </p>

            <Link
              to="/products"
              className="group mt-9 inline-flex items-center gap-4 bg-white px-9 py-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#29231f] transition-all duration-300 hover:bg-[#c6a080] hover:text-white"
            >
              {t('Shop the collection')}

              <ArrowRight
                size={15}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ==========================================
          INSTAGRAM / SOCIAL SECTION
      ========================================== */}

      <section className="border-t border-[#eee9e4] bg-white py-16">
        <div className="mx-auto max-w-[1440px] px-5 text-center sm:px-10 lg:px-20">

          <Reveal>
            <Instagram
              size={22}
              strokeWidth={1.3}
              className="mx-auto text-[#ad8768]"
            />

            <h2 className="mt-4 font-serif text-3xl">
              {t('Beauty looks beautiful on you.')}
            </h2>

            <p className="mt-3 text-xs tracking-wide text-[#918a84]">
              {t('Discover your beauty. Express your individuality.')}
            </p>

            <Link
              to="/products"
              className="mt-6 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ad8768] transition-colors hover:text-[#29231f]"
            >
              {t('Explore Melake Mihiret')}
              <ArrowUpRight size={14} />
            </Link>
          </Reveal>
        </div>
      </section>

    </main>
  );
}
