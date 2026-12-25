import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../shared/currency.ts';
import { t } from '../shared/i18n.ts';
import { ProductVisual } from './ProductVisual.tsx';

export const SearchOverlay: React.FC = () => {
  const {
    searchOpen,
    setSearchOpen,
    products,
    categories,
    brands,
    language,
    currency,
    exchangeRates,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    navigate,
  } = useStore();

  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        matchedProducts: products.filter((p) => p.featured).slice(0, 4),
        matchedBrands: brands.slice(0, 6),
        matchedCategories: categories.slice(0, 5),
      };
    }

    const matchedProducts = products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.categorySlug.toLowerCase().includes(q) ||
          p.description[language].toLowerCase().includes(q)
      )
      .slice(0, 6);

    const matchedBrands = brands.filter((b) => b.toLowerCase().includes(q));
    const matchedCategories = categories.filter(
      (c) =>
        c.name[language].toLowerCase().includes(q) ||
        c.name.en.toLowerCase().includes(q)
    );

    return { matchedProducts, matchedBrands, matchedCategories };
  }, [query, products, brands, categories, language]);

  if (!searchOpen) return null;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) addRecentSearch(trimmed);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#101114]/55 backdrop-blur-sm flex items-start justify-center pt-12 sm:pt-20 px-4"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-3xl bg-[#F5F5F2] rounded-2xl shadow-2xl border border-[#101114]/12 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={submitSearch}
          className="flex items-center gap-3 px-5 py-4 border-b border-[#101114]/10 bg-white"
        >
          <Search className="w-5 h-5 text-[#555961] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(language, 'searchPlaceholder')}
            className="w-full bg-transparent text-base text-[#101114] placeholder:text-[#555961]/70 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-[#555961] hover:text-[#101114] px-2 py-1 cursor-pointer"
            >
              {t(language, 'clearRecent')}
            </button>
          )}
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-[#101114] text-[#F5F5F2] rounded-lg hover:bg-[#23262E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(language, 'searchAction')}
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close"
            className="p-2 text-[#555961] hover:text-[#101114] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="p-6 max-h-[72vh] overflow-y-auto space-y-6">
          {/* Recent Searches */}
          {!query.trim() && recentSearches.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-[#555961]">
                  {t(language, 'recentSearches')}
                </p>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs text-[#555961] hover:text-[#101114] cursor-pointer"
                >
                  {t(language, 'clearRecent')}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setQuery(term);
                      addRecentSearch(term);
                      navigate(`/search?q=${encodeURIComponent(term)}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#101114] bg-white border border-[#101114]/10 rounded-lg hover:border-[#101114]/30 transition-colors cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#555961]" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Brand & Category Quick Suggestions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {results.matchedCategories.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[#555961] mb-2.5">
                  {t(language, 'suggestedCategories')}
                </p>
                <div className="space-y-1">
                  {results.matchedCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => navigate(`/category/${cat.slug}`)}
                      className="w-full flex items-center justify-between px-3 py-2 text-sm text-[#101114] hover:bg-white rounded-lg transition-colors cursor-pointer"
                    >
                      <span>{cat.name[language]}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#555961]" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.matchedBrands.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[#555961] mb-2.5">
                  {t(language, 'suggestedBrands')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {results.matchedBrands.map((brand) => (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => {
                        addRecentSearch(brand);
                        navigate(`/search?brand=${encodeURIComponent(brand)}`);
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-[#101114] bg-white border border-[#101114]/10 rounded-lg hover:bg-[#101114] hover:text-[#F5F5F2] transition-colors cursor-pointer"
                    >
                      {brand}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Product Matches */}
          <div>
            <p className="text-xs font-medium text-[#555961] mb-3">
              {t(language, 'suggestedProducts')}
            </p>
            {results.matchedProducts.length === 0 ? (
              <p className="text-sm text-[#555961] py-6 text-center">
                {t(language, 'noSearchResults')}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.matchedProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      if (query.trim()) addRecentSearch(query.trim());
                      navigate(`/product/${product.slug}`);
                    }}
                    className="group flex items-center gap-3.5 p-2.5 bg-white border border-[#101114]/8 rounded-xl hover:border-[#101114]/25 transition-colors text-left cursor-pointer"
                  >
                    <div className="w-16 h-14 rounded-lg overflow-hidden shrink-0">
                      <ProductVisual
                        src={product.images[0]}
                        alt={product.name}
                        visualType={product.visualType}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[#555961] truncate">{product.brand}</p>
                      <p className="text-sm font-medium text-[#101114] truncate">
                        {product.name}
                      </p>
                      <p className="text-xs font-mono font-medium text-[#101114] tabular-nums mt-0.5">
                        {formatMoney(product.priceUsd, currency, exchangeRates)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
