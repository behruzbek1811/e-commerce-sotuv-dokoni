import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../shared/currency.ts';
import { formatAvailability, t } from '../shared/i18n.ts';

interface ProductDetailPageProps {
  slug: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug }) => {
  const {
    products,
    categories,
    deliveryZones,
    language,
    currency,
    exchangeRates,
    navigate,
    addToCart,
    toggleWishlist,
    isWishlisted,
    user,
    authFetch,
    refreshBootstrap,
    showToast,
  } = useStore();

  const product = products.find((p) => p.slug === slug);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'specs' | 'reviews' | 'warranty'>('specs');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
      .slice(0, 3);
  }, [product, products]);

  if (!product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#101114]">
          Product not found
        </h1>
        <button
          type="button"
          onClick={() => navigate('/store')}
          className="px-5 py-2.5 text-xs font-medium bg-[#101114] text-[#F5F5F2] rounded-lg cursor-pointer"
        >
          {t(language, 'continueShopping')}
        </button>
      </div>
    );
  }

  const activeColor = selectedColor || product.colors[0]?.name || 'Standard';
  const category = categories.find((c) => c.slug === product.categorySlug);
  const saved = isWishlisted(product.id);
  const outOfStock = product.availabilityStatus === 'OUT_OF_STOCK';

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSubmitting(true);
    try {
      const res = await authFetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not publish review');
      setReviewComment('');
      await refreshBootstrap();
      showToast('Review published');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Error');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-16">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#555961]">
        <button
          type="button"
          onClick={() => navigate('/store')}
          className="inline-flex items-center gap-1 hover:text-[#101114] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t(language, 'navStore')}</span>
        </button>
        {category && (
          <>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => navigate(`/category/${category.slug}`)}
              className="hover:text-[#101114] cursor-pointer"
            >
              {category.name[language]}
            </button>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="text-[#101114] truncate">{product.name}</span>
      </div>

      {/* Contiguous Purchase Module: Sticky Gallery Left + Purchase Controls Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] w-full rounded-3xl overflow-hidden bg-white border border-[#101114]/8">
            <ProductVisual
              src={product.images[0]}
              alt={product.name}
              visualType={product.visualType}
              brand={product.brand}
            />
          </div>
          <div className="grid grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-white rounded-2xl border border-[#101114]/8 space-y-1">
              <p className="font-mono text-[#555961]">SKU</p>
              <p className="font-mono font-medium text-[#101114]">{product.sku}</p>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-[#101114]/8 space-y-1">
              <p className="font-mono text-[#555961]">WARRANTY</p>
              <p className="font-mono font-medium text-[#101114]">
                {product.warrantyMonths}m NEXORA
              </p>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-[#101114]/8 space-y-1">
              <p className="font-mono text-[#555961]">STOCK</p>
              <p className="font-mono font-medium text-[#101114] tabular-nums">
                {product.stockQuantity} {t(language, 'stockLeft')}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#101114]/8 p-7 sm:p-9 space-y-7">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#555961]">
              <span className="font-semibold text-[#101114]">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{formatAvailability(product.availabilityStatus, language)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-[#101114]">
                <Star className="w-3.5 h-3.5 fill-[#101114]" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#101114]">
              {product.name}
            </h1>

            <p className="text-sm text-[#555961] leading-relaxed">
              {product.description[language]}
            </p>
          </div>

          {/* Pricing Block */}
          <div className="py-5 border-y border-[#101114]/10 flex items-baseline gap-4">
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#101114] tabular-nums">
              {formatMoney(product.priceUsd, currency, exchangeRates)}
            </p>
            {product.oldPriceUsd && product.oldPriceUsd > product.priceUsd && (
              <>
                <p className="font-mono text-sm text-[#555961] line-through tabular-nums">
                  {formatMoney(product.oldPriceUsd, currency, exchangeRates)}
                </p>
                <span className="font-mono text-xs font-semibold text-[#101114]">
                  -{product.discountPercent}%
                </span>
              </>
            )}
          </div>

          {/* Color Finishes */}
          {product.colors.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#555961]">
                {t(language, 'colorLabel')}:{' '}
                <span className="text-[#101114] font-semibold">{activeColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => {
                  const isSelected = activeColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`h-10 px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#101114] bg-[#F5F5F2] text-[#101114]'
                          : 'border-[#101114]/12 text-[#555961] hover:border-[#101114]/35'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#101114]/20 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Primary Actions */}
          <div className="space-y-3">
            <div className="flex gap-3">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product.id, activeColor, 1)}
                className={`flex-1 h-12 px-6 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  outOfStock
                    ? 'bg-[#ECECE8] text-[#555961] cursor-not-allowed'
                    : 'bg-[#101114] text-[#F5F5F2] hover:bg-[#23262E]'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{outOfStock ? t(language, 'outOfStock') : t(language, 'addToCart')}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={saved ? t(language, 'wishlistSaved') : t(language, 'wishlistAdd')}
                className={`h-12 w-12 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
                  saved
                    ? 'bg-[#101114] border-[#101114] text-[#F5F5F2]'
                    : 'border-[#101114]/15 text-[#101114] hover:border-[#101114]'
                }`}
              >
                <Heart className="w-5 h-5" fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>

            {!outOfStock && (
              <button
                type="button"
                onClick={() => {
                  addToCart(product.id, activeColor, 1);
                  navigate('/checkout');
                }}
                className="w-full h-11 rounded-xl border border-[#101114]/20 text-xs font-semibold text-[#101114] hover:bg-[#F5F5F2] transition-colors cursor-pointer"
              >
                {t(language, 'buyNow')}
              </button>
            )}
          </div>

          {/* Direct Warranty & Delivery Summary */}
          <div className="pt-4 border-t border-[#101114]/8 space-y-2.5 text-xs text-[#555961]">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#101114] shrink-0" />
              <span>
                {product.warrantyMonths} {t(language, 'warrantyMonths')}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#101114] shrink-0" />
              <span>
                {deliveryZones[0]
                  ? `${deliveryZones[0].name[language]} · ${deliveryZones[0].estimatedDays[language]}`
                  : 'NEXORA Hybrid Delivery'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specs, Reviews & Delivery Tabs */}
      <section className="bg-white rounded-3xl border border-[#101114]/8 p-7 sm:p-10 space-y-8">
        <div className="flex items-center gap-2 border-b border-[#101114]/10 pb-4 overflow-x-auto">
          {(
            [
              { id: 'specs', label: t(language, 'specsTab') },
              {
                id: 'reviews',
                label: `${t(language, 'reviewsTab')} (${product.reviews.length})`,
              },
              { id: 'warranty', label: t(language, 'warrantyTab') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#101114] text-[#F5F5F2]'
                  : 'text-[#555961] hover:text-[#101114]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'specs' && (
          <div className="divide-y divide-[#101114]/8 max-w-3xl">
            {product.specs.map((spec) => (
              <div
                key={spec.label}
                className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm"
              >
                <span className="text-[#555961]">{spec.label}</span>
                <span className="sm:col-span-2 font-mono text-xs sm:text-sm text-[#101114]">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-4">
              {product.reviews.length === 0 ? (
                <p className="text-sm text-[#555961]">No customer reviews yet.</p>
              ) : (
                product.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-5 rounded-2xl bg-[#F5F5F2] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#101114]">
                        {rev.authorName}
                      </span>
                      <span className="font-mono text-[#555961]">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-mono text-[#101114]">
                      {'★'.repeat(rev.rating)}
                      <span className="text-[#555961] ml-1">
                        {rev.verified ? '· Verified Owner' : ''}
                      </span>
                    </div>
                    <p className="text-sm text-[#101114]/90 leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5">
              {user ? (
                <form
                  onSubmit={handleReviewSubmit}
                  className="p-6 rounded-2xl border border-[#101114]/10 space-y-4"
                >
                  <h3 className="font-display text-base font-semibold text-[#101114]">
                    {t(language, 'writeReview')}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className={`h-9 w-9 rounded-lg font-mono text-sm cursor-pointer ${
                          star <= reviewRating
                            ? 'bg-[#101114] text-[#F5F5F2]'
                            : 'bg-[#F5F5F2] text-[#555961]'
                        }`}
                      >
                        {star}★
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={4}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder={t(language, 'reviewPlaceholder')}
                    className="w-full p-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm text-[#101114] focus:outline-none focus:border-[#101114]"
                  />
                  {reviewError && <p className="text-xs text-red-700">{reviewError}</p>}
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="w-full h-11 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold hover:bg-[#23262E] transition-colors cursor-pointer"
                  >
                    {t(language, 'submitReview')}
                  </button>
                </form>
              ) : (
                <div className="p-6 rounded-2xl bg-[#F5F5F2] space-y-3">
                  <p className="text-sm text-[#555961]">{t(language, 'loginToReview')}</p>
                  <button
                    type="button"
                    onClick={() => navigate('/auth')}
                    className="px-5 py-2.5 rounded-lg bg-[#101114] text-[#F5F5F2] text-xs font-medium cursor-pointer"
                  >
                    {t(language, 'goToLogin')}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'warranty' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {deliveryZones.map((zone) => (
              <div
                key={zone.id}
                className="p-5 rounded-2xl bg-[#F5F5F2] space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#555961]">
                  <span>
                    {zone.carrierType === 'NEXORA_OWN'
                      ? 'NEXORA Own Fleet'
                      : 'Partner Logistics'}
                  </span>
                  <span>{zone.estimatedDays[language]}</span>
                </div>
                <p className="font-display text-sm font-semibold text-[#101114]">
                  {zone.name[language]}
                </p>
                <p className="text-xs text-[#555961] tabular-nums">
                  {formatMoney(zone.feeUsd, currency, exchangeRates)} · Free over{' '}
                  {formatMoney(zone.freeThresholdUsd, currency, exchangeRates)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-[#101114]">
            {t(language, 'tabRecommended')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
