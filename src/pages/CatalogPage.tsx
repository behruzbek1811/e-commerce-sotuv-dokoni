import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatAvailability, t } from '../shared/i18n.ts';
import type { AvailabilityStatus } from '../shared/types.ts';

interface CatalogPageProps {
  mode: 'store' | 'categories' | 'category' | 'search';
  categorySlug?: string;
}

export const CatalogPage: React.FC<CatalogPageProps> = ({ mode, categorySlug }) => {
  const {
    route,
    navigate,
    categories,
    products,
    brands,
    language,
    addRecentSearch,
  } = useStore();

  const searchParams = useMemo(() => {
    const queryStr = route.includes('?') ? route.slice(route.indexOf('?')) : '';
    return new URLSearchParams(queryStr);
  }, [route]);

  const [queryInput, setQueryInput] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    categorySlug || searchParams.get('category') || ''
  );
  const [selectedBrand, setSelectedBrand] = useState(searchParams.get('brand') || '');
  const [maxPriceUsd, setMaxPriceUsd] = useState<number>(8000);
  const [minRating, setMinRating] = useState<number>(0);
  const [availability, setAvailability] = useState<AvailabilityStatus | ''>('');
  const [onlyOffers, setOnlyOffers] = useState(searchParams.get('offers') === '1');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>(
    'featured'
  );
  const [filtersMobileOpen, setFiltersMobileOpen] = useState(false);

  useEffect(() => {
    setQueryInput(searchParams.get('q') || '');
    setSelectedCategory(categorySlug || searchParams.get('category') || '');
    setSelectedBrand(searchParams.get('brand') || '');
    setOnlyOffers(searchParams.get('offers') === '1');
  }, [categorySlug, searchParams]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const filteredProducts = useMemo(() => {
    const q = queryInput.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory && p.categorySlug !== selectedCategory) return false;
      if (selectedBrand && p.brand.toLowerCase() !== selectedBrand.toLowerCase()) {
        return false;
      }
      if (p.priceUsd > maxPriceUsd) return false;
      if (p.rating < minRating) return false;
      if (availability && p.availabilityStatus !== availability) return false;
      if (onlyOffers && !p.isSpecialOffer && p.discountPercent <= 0) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.sku} ${p.categorySlug} ${p.description.en} ${p.description.uz} ${p.description.ru}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') return list.sort((a, b) => a.priceUsd - b.priceUsd);
    if (sortBy === 'price_desc') return list.sort((a, b) => b.priceUsd - a.priceUsd);
    if (sortBy === 'rating') return list.sort((a, b) => b.rating - a.rating);
    return list.sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [
    products,
    queryInput,
    selectedCategory,
    selectedBrand,
    maxPriceUsd,
    minRating,
    availability,
    onlyOffers,
    sortBy,
  ]);

  const resetAllFilters = () => {
    setQueryInput('');
    if (mode !== 'category') setSelectedCategory('');
    setSelectedBrand('');
    setMaxPriceUsd(8000);
    setMinRating(0);
    setAvailability('');
    setOnlyOffers(false);
    setSortBy('featured');
  };

  // Categories Directory View (/categories)
  if (mode === 'categories') {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs text-[#555961]">NEXORA · 11</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#101114]">
            {t(language, 'allCategories')}
          </h1>
          <p className="text-sm text-[#555961] leading-relaxed">
            {t(language, 'heroSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => {
            const catProducts = products.filter((p) => p.categorySlug === cat.slug);
            const cover = catProducts.find((p) => p.images[0])?.images[0];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="group bg-white rounded-2xl border border-[#101114]/8 overflow-hidden text-left flex flex-col hover:border-[#101114]/25 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <ProductVisual
                    src={cover}
                    alt={cat.name[language]}
                    visualType={cat.visualType}
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-lg font-semibold text-[#101114]">
                        {cat.name[language]}
                      </h2>
                      <span className="font-mono text-xs text-[#555961] tabular-nums">
                        {catProducts.length}
                      </span>
                    </div>
                    <p className="text-xs text-[#555961] leading-relaxed">
                      {cat.description[language]}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#101114] inline-flex items-center gap-1.5">
                    <span>{t(language, 'viewAll')}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const pageHeading =
    mode === 'category' && activeCategoryObj
      ? activeCategoryObj.name[language]
      : mode === 'search'
        ? queryInput
          ? `“${queryInput}”`
          : t(language, 'searchAction')
        : onlyOffers
          ? t(language, 'tabOffers')
          : t(language, 'navStore');

  const filterPanelContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-[#101114]">
          {t(language, 'filters')}
        </h2>
        <button
          type="button"
          onClick={resetAllFilters}
          className="text-xs text-[#555961] hover:text-[#101114] cursor-pointer"
        >
          {t(language, 'resetFilters')}
        </button>
      </div>

      {/* Category Filter */}
      {mode !== 'category' && (
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#555961] block">
            {t(language, 'categoryLabel')}
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-[#F5F5F2] border border-[#101114]/12 text-xs text-[#101114]"
          >
            <option value="">{t(language, 'allCategories')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name[language]}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Brand Filter */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-[#555961] block">
          {t(language, 'brandLabel')}
        </label>
        <select
          value={selectedBrand}
          onChange={(e) => setSelectedBrand(e.target.value)}
          className="w-full h-10 px-3 rounded-lg bg-[#F5F5F2] border border-[#101114]/12 text-xs text-[#101114]"
        >
          <option value="">All</option>
          {brands.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </select>
      </div>

      {/* Price Ceiling Filter */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#555961]">{t(language, 'priceRange')}</span>
          <span className="font-mono text-[#101114] tabular-nums">≤ ${maxPriceUsd}</span>
        </div>
        <input
          type="range"
          min={200}
          max={8000}
          step={100}
          value={maxPriceUsd}
          onChange={(e) => setMaxPriceUsd(Number(e.target.value))}
          className="w-full accent-[#101114]"
        />
      </div>

      {/* Minimum Rating Filter */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-[#555961] block">
          {t(language, 'ratingLabel')}
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {[0, 4.5, 4.8].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setMinRating(r)}
              className={`h-9 rounded-lg text-xs font-mono cursor-pointer transition-colors ${
                minRating === r
                  ? 'bg-[#101114] text-[#F5F5F2]'
                  : 'bg-[#F5F5F2] text-[#101114] hover:bg-[#E7E7E2]'
              }`}
            >
              {r === 0 ? 'All' : `${r}+ ★`}
            </button>
          ))}
        </div>
      </div>

      {/* Availability Filter */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-[#555961] block">
          {t(language, 'availabilityLabel')}
        </label>
        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value as AvailabilityStatus | '')}
          className="w-full h-10 px-3 rounded-lg bg-[#F5F5F2] border border-[#101114]/12 text-xs text-[#101114]"
        >
          <option value="">All</option>
          {(['IN_STOCK', 'LOW_STOCK', 'PRE_ORDER', 'OUT_OF_STOCK'] as AvailabilityStatus[]).map(
            (st) => (
              <option key={st} value={st}>
                {formatAvailability(st, language)}
              </option>
            )
          )}
        </select>
      </div>

      <label className="flex items-center gap-2.5 text-xs text-[#101114] cursor-pointer">
        <input
          type="checkbox"
          checked={onlyOffers}
          onChange={(e) => setOnlyOffers(e.target.checked)}
          className="accent-[#101114] w-4 h-4"
        />
        <span>{t(language, 'tabOffers')}</span>
      </label>
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      {/* Header & Inline Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#101114]/10">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#555961] tabular-nums">
            {filteredProducts.length} {t(language, 'productsCount')}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#101114]">
            {pageHeading}
          </h1>
          {activeCategoryObj && (
            <p className="text-sm text-[#555961] max-w-2xl">
              {activeCategoryObj.description[language]}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (queryInput.trim()) addRecentSearch(queryInput.trim());
            }}
            className="relative flex-1 sm:w-72"
          >
            <Search className="w-4 h-4 text-[#555961] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={t(language, 'searchPlaceholder')}
              className="w-full h-10 pl-10 pr-3 rounded-xl bg-white border border-[#101114]/12 text-xs text-[#101114] focus:outline-none focus:border-[#101114]"
            />
          </form>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label={t(language, 'sortBy')}
            className="h-10 px-3.5 rounded-xl bg-white border border-[#101114]/12 text-xs font-medium text-[#101114]"
          >
            <option value="featured">{t(language, 'sortFeatured')}</option>
            <option value="price_asc">{t(language, 'sortPriceAsc')}</option>
            <option value="price_desc">{t(language, 'sortPriceDesc')}</option>
            <option value="rating">{t(language, 'sortRating')}</option>
          </select>

          <button
            type="button"
            onClick={() => setFiltersMobileOpen(true)}
            className="lg:hidden h-10 px-4 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t(language, 'filters')}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Desktop Sidebar Filters + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-white p-6 rounded-2xl border border-[#101114]/8 sticky top-24">
          {filterPanelContent}
        </aside>

        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#101114]/8 p-14 text-center space-y-4">
              <p className="text-sm text-[#555961]">{t(language, 'noSearchResults')}</p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-5 py-2.5 text-xs font-medium bg-[#101114] text-[#F5F5F2] rounded-lg cursor-pointer"
              >
                {t(language, 'resetFilters')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {filtersMobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#101114]/50 flex justify-end lg:hidden"
          onClick={() => setFiltersMobileOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white h-full p-6 overflow-y-auto space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#101114]/10">
              <span className="font-display font-semibold text-base text-[#101114]">
                {t(language, 'filters')}
              </span>
              <button
                type="button"
                onClick={() => setFiltersMobileOpen(false)}
                className="p-1.5 text-[#555961]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}
    </div>
  );
};
