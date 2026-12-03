
import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  ArrowUpDown,
  ArrowRight,
  Sparkles,
  LayoutGrid,
  ShoppingBag,
  RotateCcw,
  Check,
} from 'lucide-react';

import ProductCard from '../components/ProductCard';
import { Product, Category } from '../types';
import { apiClient } from '../api/client';
import { t } from '../i18n';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type SortOption = 'newest' | 'price_low' | 'price_high';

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
      initial={reduce ? false : { opacity: 0, y: 20 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.65, delay, ease }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryParam = searchParams.get('category');
  const searchParam = searchParams.get('search');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState(searchParam || '');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    categoryParam
  );

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);

  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const reduce = useReducedMotion();

  // --------------------------------------------------
  // SYNC URL PARAMETERS
  // --------------------------------------------------

  useEffect(() => {
    setSelectedCategory(searchParams.get('category'));
    setSearchTerm(searchParams.get('search') || '');
  }, [searchParams]);

  // --------------------------------------------------
  // FETCH CATEGORIES
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    const fetchCategories = async () => {
      try {
        const response = await apiClient.get('categories/');

        const data = response.data?.results || response.data || [];

        const mappedCategories: Category[] = data.map((cat: any) => ({
          id: cat.category_id || cat.id,
          name: cat.name,
          slug:
            cat.slug ||
            cat.name?.toLowerCase().trim().replace(/\s+/g, '-') ||
            `cat-${cat.id}`,
          description: cat.description,
        }));

        if (active) {
          setCategories(mappedCategories);
        }
      } catch (error) {
        console.error('Error fetching categories:', error);

        if (active) {
          setCategories([
            { id: 1, name: 'Skincare', slug: 'skincare' },
            { id: 2, name: 'Makeup', slug: 'makeup' },
            { id: 3, name: 'Fragrance', slug: 'fragrance' },
          ]);
        }
      } finally {
        if (active) {
          setCategoriesLoading(false);
        }
      }
    };

    fetchCategories();

    return () => {
      active = false;
    };
  }, []);

  // --------------------------------------------------
  // FETCH PRODUCTS
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    const fetchProducts = async () => {
      setIsLoading(true);

      try {
        let url = 'products/';

        const selectedCat = categories.find(
          (category) => category.slug === selectedCategory
        );

        if (selectedCategory && selectedCat) {
          url = `products/by_category/?category_id=${selectedCat.id}`;
        }

        if (searchTerm.trim()) {
          url = `products/search/?q=${encodeURIComponent(searchTerm.trim())}`;
        }

        const response = await apiClient.get(url);

        let productsData = response.data?.results || response.data || [];

        if (!Array.isArray(productsData)) {
          productsData = productsData ? [productsData] : [];
        }

        const mappedProducts: Product[] = productsData
          .filter((product: any) => product != null)
          .map((product: any) => ({
            ...product,

            id: product.product_id || product.id,

            name: product.product_name || product.name,

            slug:
              product.slug ||
              product.product_name?.toLowerCase().trim().replace(/\s+/g, '-') ||
              `product-${product.product_id || product.id}`,

            description: product.description || '',

            price:
              typeof product.price === 'string'
                ? parseFloat(product.price)
                : Number(product.price || 0),

            stock:
              typeof product.stock === 'string'
                ? parseInt(product.stock, 10)
                : Number(product.stock || 0),

            category:
              product.category_name ||
              product.category ||
              'Uncategorized',

            category_name: product.category_name,

            image:
              product.product_image ||
              product.image ||
              '',

            product_image: product.product_image,

            is_featured:
              product.is_featured ||
              product.status === true,

            created_at: product.created_at,
          }));

        if (active) {
          setProducts(mappedProducts);
        }
      } catch (error) {
        console.error('Error fetching products:', error);

        if (active) {
          setProducts([]);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    if (!categoriesLoading) {
      fetchProducts();
    }

    return () => {
      active = false;
    };
  }, [selectedCategory, searchTerm, categories, categoriesLoading]);

  // --------------------------------------------------
  // SORT PRODUCTS
  // --------------------------------------------------

  const sortedProducts = useMemo(() => {
    const result = [...products];

    if (sortBy === 'price_low') {
      result.sort((a, b) => a.price - b.price);
    }

    if (sortBy === 'price_high') {
      result.sort((a, b) => b.price - a.price);
    }

    if (sortBy === 'newest') {
      result.sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
      );
    }

    return result;
  }, [products, sortBy]);

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();

    const params = new URLSearchParams(searchParams);

    if (searchTerm.trim()) {
      params.set('search', searchTerm.trim());
    } else {
      params.delete('search');
    }

    setSearchParams(params);
  };

  // --------------------------------------------------
  // CATEGORY FILTER
  // --------------------------------------------------

  const handleCategorySelect = (slug: string | null) => {
    setSelectedCategory(slug);

    const params = new URLSearchParams(searchParams);

    if (slug) {
      params.set('category', slug);
    } else {
      params.delete('category');
    }

    setSearchParams(params);
    setIsFilterOpen(false);
  };

  // --------------------------------------------------
  // CLEAR FILTERS
  // --------------------------------------------------

  const clearFilters = () => {
    setSelectedCategory(null);
    setSearchTerm('');
    setSortBy('newest');
    setSearchParams({});
    setIsFilterOpen(false);
  };

  // --------------------------------------------------
  // SORT OPTIONS
  // --------------------------------------------------

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'newest', label:     t('Newest arrivals') },
    { value: 'price_low', label: t('Price: Low to High') },
    { value: 'price_high', label: t('Price: High to Low') },
  ];

  const activeCategory = categories.find(
    (category) => category.slug === selectedCategory
  );

  // --------------------------------------------------
  // SIDEBAR CONTENT
  // --------------------------------------------------

  const categorySidebar = (
    <div className="border border-[#eee8e2] bg-white p-6">

      <div className="mb-6 flex items-center justify-between">
        <h3 className="font-serif text-xl">{t('Categories')}</h3>

        {selectedCategory && (
          <button
            onClick={() => handleCategorySelect(null)}
            className="text-[10px] font-semibold uppercase tracking-wider text-[#b28b6c] hover:text-[#29231f]"
          >
            {t('Clear')}
          </button>
        )}
      </div>

      <div className="mb-5 h-px bg-[#eee8e2]" />

      <div className="space-y-1">

        <button
          onClick={() => handleCategorySelect(null)}
          className={`group flex w-full items-center justify-between px-3 py-3 text-left text-sm transition-all ${
            selectedCategory === null
              ? 'bg-[#f8f4f0] font-semibold text-[#a17a5c]'
              : 'text-[#77716c] hover:bg-[#faf8f5] hover:text-[#29231f]'
          }`}
        >
          {t('All Products')}

          {selectedCategory === null && (
            <Check size={15} className="text-[#b28b6c]" />
          )}
        </button>

        {categories.map((category) => {
          const active = selectedCategory === category.slug;

          return (
            <button
              key={category.id}
              onClick={() => handleCategorySelect(category.slug)}
              className={`group flex w-full items-center justify-between px-3 py-3 text-left text-sm transition-all ${
                active
                  ? 'bg-[#f8f4f0] font-semibold text-[#a17a5c]'
                  : 'text-[#77716c] hover:bg-[#faf8f5] hover:text-[#29231f]'
              }`}
            >
              {t(category.name)}

              {active && (
                <Check size={15} className="text-[#b28b6c]" />
              )}
            </button>
          );
        })}
      </div>

      <div className="my-7 h-px bg-[#eee8e2]" />

      <div className="flex items-start gap-3">
        <Sparkles
          size={18}
          strokeWidth={1.4}
          className="mt-0.5 shrink-0 text-[#b28b6c]"
        />

        <div>
          <p className="font-serif text-sm">{t('Discover your beauty')}</p>

          <p className="mt-1 text-xs leading-6 text-[#918a84]">
            {t('Find the products that make every moment special.')}
          </p>
        </div>
      </div>

      <button
        onClick={clearFilters}
        className="mt-7 flex w-full items-center justify-center gap-2 border border-[#e9ded4] py-3 text-[10px] font-semibold uppercase tracking-widest text-[#7d7168] transition-all hover:border-[#b28b6c] hover:text-[#a17a5c]"
      >
        <RotateCcw size={13} />
        {t('Reset filters')}
      </button>
    </div>
  );

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <main className="min-h-screen bg-white text-[#29231f]">

      {/* ==========================================
          PAGE HERO
      ========================================== */}

      <section className="relative overflow-hidden border-b border-[#eee8e2] bg-[#faf8f5]">

        <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-[#eadfd4]" />

        <div className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full border border-[#eadfd4]" />

        <div className="relative mx-auto max-w-[1440px] px-5 py-16 text-center sm:px-10 sm:py-20 lg:px-20">

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mb-5 flex items-center justify-center gap-3"
          >
            <span className="h-px w-8 bg-[#bd9676]" />

            <span className="text-[10px] font-semibold uppercase tracking-[0.35em] text-[#ad8768]">
              {t('Melake Mihiret Cosmetics')}
            </span>

            <span className="h-px w-8 bg-[#bd9676]" />
          </motion.div>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease }}
            className="font-serif text-5xl font-normal tracking-tight sm:text-6xl md:text-7xl"
          >
            {t('Our Collection')}
            <span className="italic text-[#b28b6c]">.</span>
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mx-auto mt-5 max-w-lg text-sm leading-7 text-[#89827c] sm:text-base"
          >
            {t('Discover the art of beautiful living. Explore our carefully selected collection of cosmetics and skincare essentials.')}
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-7 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[#a18b79]"
          >
            <span>{t('Home')}</span>
            <span>/</span>
            <span className="text-[#29231f]">{t('Shop')}</span>
          </motion.div>
        </div>
      </section>

      {/* ==========================================
          COLLECTION CONTENT
      ========================================== */}

      <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-10 sm:py-16 lg:px-20">

        {/* TOOLBAR */}

        <Reveal>
          <div className="mb-10 flex flex-col gap-6 border-b border-[#eee8e2] pb-7">

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

              <div>
                <div className="mb-3 flex items-center gap-2">
                  <span className="h-px w-6 bg-[#bd9676]" />

                  <span className="text-[9px] font-semibold uppercase tracking-[0.3em] text-[#ad8768]">
                    {t('Find your favorites')}
                  </span>
                </div>

                <h2 className="font-serif text-3xl sm:text-4xl">
                  {t(activeCategory?.name || 'Everything beautiful')}
                </h2>

                <p className="mt-2 text-xs text-[#918a84]">
                  {activeCategory?.description ||
                    t('Explore our complete beauty collection.')}
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#918a84]">
                <LayoutGrid size={15} />

                <span>
                  {isLoading
                    ? t('Discovering products...')
                    : t('{count} products', { count: sortedProducts.length })}
                </span>
              </div>
            </div>

            {/* SEARCH AND SORT */}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

              <form
                onSubmit={handleSearch}
                className="relative flex-1"
              >
                <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#aa9b8e]"
                />

                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('Search your favorite beauty products...')}
                  className="h-12 w-full border border-[#e9e2dc] bg-white pl-11 pr-12 text-sm text-[#29231f] outline-none transition-all placeholder:text-[#b0aaa4] focus:border-[#bd9676] focus:ring-1 focus:ring-[#bd9676]/20"
                />

                <button
                  type="submit"
                  aria-label={t('Search products')}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center bg-[#29231f] text-white transition-colors hover:bg-[#a17a5c]"
                >
                  <ArrowRight size={15} />
                </button>
              </form>

              <div className="flex gap-3">

                {/* MOBILE FILTER */}

                <button
                  onClick={() => setIsFilterOpen(true)}
                  className="flex h-12 flex-1 items-center justify-center gap-2 border border-[#e9e2dc] px-5 text-xs font-medium transition-colors hover:border-[#bd9676] sm:hidden"
                >
                  <SlidersHorizontal size={15} />
                  {t('Filters')}
                </button>

                {/* SORT DROPDOWN */}

                <div className="relative flex-1 sm:flex-none">

                  <button
                    onClick={() => setShowSortMenu(!showSortMenu)}
                    className="flex h-12 w-full items-center justify-center gap-3 border border-[#e9e2dc] px-5 text-xs transition-colors hover:border-[#bd9676] sm:min-w-[205px] sm:justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <ArrowUpDown size={14} className="text-[#ad8768]" />

                      {sortOptions.find((option) => option.value === sortBy)?.label}
                    </span>

                    <ChevronDown
                      size={15}
                      className={`transition-transform ${
                        showSortMenu ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showSortMenu && (
                    <>
                      <button
                        aria-label={t('Close sorting menu')}
                        className="fixed inset-0 z-20 cursor-default"
                        onClick={() => setShowSortMenu(false)}
                      />

                      <div className="absolute right-0 top-full z-30 mt-2 w-full min-w-[210px] border border-[#eee8e2] bg-white py-2 shadow-[0_12px_35px_rgba(0,0,0,0.08)]">

                        {sortOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => {
                              setSortBy(option.value);
                              setShowSortMenu(false);
                            }}
                            className={`flex w-full items-center justify-between px-4 py-3 text-left text-xs transition-colors hover:bg-[#faf8f5] ${
                              sortBy === option.value
                                ? 'font-semibold text-[#ad8768]'
                                : 'text-[#77716c]'
                            }`}
                          >
                            {option.label}

                            {sortBy === option.value && (
                              <Check size={14} />
                            )}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* ==========================================
            SIDEBAR AND PRODUCTS
        ========================================== */}

        <div className="flex items-start gap-9">

          {/* DESKTOP SIDEBAR */}

          <aside className="hidden w-[245px] shrink-0 md:block">
            <Reveal>
              {categorySidebar}
            </Reveal>
          </aside>

          {/* PRODUCT GRID */}

          <div className="min-w-0 flex-1">

            {/* ACTIVE FILTERS */}

            {(selectedCategory || searchTerm) && (
              <div className="mb-6 flex flex-wrap items-center gap-2">

                <span className="mr-1 text-[10px] uppercase tracking-wider text-[#918a84]">
                  {t('Active filters:')}
                </span>

                {selectedCategory && (
                  <button
                    onClick={() => handleCategorySelect(null)}
                    className="flex items-center gap-2 border border-[#e9ded4] bg-[#faf8f5] px-3 py-2 text-[10px] text-[#a17a5c]"
                  >
                    {activeCategory?.name || selectedCategory}
                    <X size={12} />
                  </button>
                )}

                {searchTerm && (
                  <button
                    onClick={() => {
                      setSearchTerm('');

                      const params = new URLSearchParams(searchParams);
                      params.delete('search');
                      setSearchParams(params);
                    }}
                    className="flex items-center gap-2 border border-[#e9ded4] bg-[#faf8f5] px-3 py-2 text-[10px] text-[#a17a5c]"
                  >
                    {t('Search: {term}', { term: searchTerm })}
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            {/* LOADING */}

            {isLoading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">

                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={`skeleton-${index}`}
                    className="animate-pulse"
                  >
                    <div className="mb-4 aspect-[4/5] bg-[#f4f0ec]" />

                    <div className="mb-3 h-3 w-3/4 bg-[#f4f0ec]" />

                    <div className="mb-2 h-4 w-1/2 bg-[#f4f0ec]" />

                    <div className="h-4 w-1/3 bg-[#f4f0ec]" />
                  </div>
                ))}
              </div>
            ) : sortedProducts.length > 0 ? (

              /* PRODUCTS */

              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">

                {sortedProducts.map((product, index) => (
                  <Reveal
                    key={product.id}
                    delay={Math.min(index * 0.04, 0.2)}
                  >
                    <ProductCard product={product} />
                  </Reveal>
                ))}
              </div>

            ) : (

              /* EMPTY STATE */

              <div className="flex min-h-[430px] flex-col items-center justify-center border border-dashed border-[#e9ded4] bg-[#fdfcfa] px-6 text-center">

                <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#e9ded4] bg-white">
                  <ShoppingBag
                    size={29}
                    strokeWidth={1.2}
                    className="text-[#b28b6c]"
                  />
                </div>

                <h3 className="mt-7 font-serif text-3xl">
                  {t('Nothing found.')}
                </h3>

                <p className="mt-3 max-w-sm text-sm leading-7 text-[#918a84]">
                  {t("We couldn't find products matching your search. Try another keyword or explore our complete collection.")}
                </p>

                <button
                  onClick={clearFilters}
                  className="mt-7 inline-flex items-center gap-3 bg-[#29231f] px-7 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#a17a5c]"
                >
                  <RotateCcw size={14} />
                  {t('Explore all products')}
                </button>
              </div>
            )}

            {/* BOTTOM NOTE */}

            {!isLoading && sortedProducts.length > 0 && (
              <div className="mt-12 flex flex-col items-center justify-center gap-3 border-t border-[#eee8e2] pt-8 text-center">

                <Sparkles
                  size={19}
                  strokeWidth={1.3}
                  className="text-[#b28b6c]"
                />

                <p className="font-serif text-lg italic text-[#77675a]">
                  {t('Beauty is in every detail.')}
                </p>

                <p className="text-[9px] uppercase tracking-[0.2em] text-[#a49a91]">
                  {t('Melake Mihiret Cosmetics')}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==========================================
          MOBILE FILTER DRAWER
      ========================================== */}

      {isFilterOpen && (
        <div className="fixed inset-0 z-[100] md:hidden">

          {/* BACKDROP */}

          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setIsFilterOpen(false)}
            aria-label={t('Close filters')}
            className="absolute inset-0 h-full w-full bg-black/40 backdrop-blur-[2px]"
          />

          {/* DRAWER */}

          <motion.div
            initial={reduce ? false : { x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.35, ease }}
            className="absolute bottom-0 left-0 top-0 w-[85%] max-w-[360px] overflow-y-auto bg-white p-6 shadow-2xl"
          >

            <div className="mb-8 flex items-center justify-between border-b border-[#eee8e2] pb-5">

              <div>
                <p className="text-[9px] uppercase tracking-[0.25em] text-[#ad8768]">
                  {t('Refine your search')}
                </p>

                <h3 className="mt-2 font-serif text-2xl">
                  {t('Filters')}
                </h3>
              </div>

              <button
                onClick={() => setIsFilterOpen(false)}
                aria-label={t('Close filters')}
                className="flex h-10 w-10 items-center justify-center border border-[#eee8e2] transition-colors hover:bg-[#faf8f5]"
              >
                <X size={18} />
              </button>
            </div>

            {categorySidebar}

            <button
              onClick={() => setIsFilterOpen(false)}
              className="mt-5 flex w-full items-center justify-center gap-2 bg-[#29231f] py-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#a17a5c]"
            >
              {t('View products')}
              <ArrowRight size={15} />
            </button>
          </motion.div>
        </div>
      )}
    </main>
  );
}
