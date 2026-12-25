import React, { useState } from 'react';
import { Check, Heart, Plus, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../shared/currency.ts';
import { formatAvailability, t } from '../shared/i18n.ts';
import type { Product } from '../shared/types.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    language,
    currency,
    exchangeRates,
    navigate,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useStore();
  const [justAdded, setJustAdded] = useState(false);

  const saved = isWishlisted(product.id);
  const outOfStock = product.availabilityStatus === 'OUT_OF_STOCK';

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    addToCart(product.id, product.colors[0]?.name, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article
      onClick={() => navigate(`/product/${product.slug}`)}
      className="group bg-white rounded-2xl border border-[#101114]/8 overflow-hidden flex flex-col cursor-pointer transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#101114]/20"
    >
      {/* Visual Stage — 4:3 consistent aspect ratio */}
      <div className="relative aspect-[4/3] w-full bg-[#ECECE8] overflow-hidden">
        <ProductVisual
          src={product.images[0]}
          alt={product.name}
          visualType={product.visualType}
          brand={product.brand}
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={saved ? t(language, 'wishlistSaved') : t(language, 'wishlistAdd')}
          className={`absolute top-3 right-3 h-9 w-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
            saved
              ? 'bg-[#101114] text-[#F5F5F2]'
              : 'bg-white/85 text-[#101114] hover:bg-white'
          }`}
        >
          <Heart
            className="w-4 h-4"
            fill={saved ? 'currentColor' : 'none'}
            strokeWidth={1.75}
          />
        </button>
      </div>

      {/* Clean unboxed editorial metadata */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#555961]">
            <span className="font-medium text-[#101114]/80">{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{formatAvailability(product.availabilityStatus, language)}</span>
            {product.discountPercent > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#101114] font-medium">
                  -{product.discountPercent}%
                </span>
              </>
            )}
          </div>

          <h3 className="font-display text-base font-semibold text-[#101114] leading-snug line-clamp-2">
            {product.name}
          </h3>

          <div className="flex items-center gap-1.5 text-xs text-[#555961] tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[#101114] text-[#101114]" />
            <span className="font-medium text-[#101114]">{product.rating.toFixed(1)}</span>
            <span aria-hidden="true">·</span>
            <span>
              {product.warrantyMonths}m
            </span>
          </div>
        </div>

        {/* Baseline-aligned price + quick add */}
        <div className="pt-3 border-t border-[#101114]/8 flex items-end justify-between gap-3">
          <div className="min-w-0">
            {product.oldPriceUsd && product.oldPriceUsd > product.priceUsd && (
              <p className="text-xs font-mono text-[#555961] line-through tabular-nums">
                {formatMoney(product.oldPriceUsd, currency, exchangeRates)}
              </p>
            )}
            <p className="text-[15px] font-mono font-semibold text-[#101114] tabular-nums truncate">
              {formatMoney(product.priceUsd, currency, exchangeRates)}
            </p>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleQuickAdd}
            className={`h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              outOfStock
                ? 'bg-[#ECECE8] text-[#555961] cursor-not-allowed'
                : justAdded
                  ? 'bg-[#101114]/85 text-[#F5F5F2]'
                  : 'bg-[#101114] text-[#F5F5F2] hover:bg-[#242730]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{t(language, 'addedToCart')}</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>{outOfStock ? t(language, 'outOfStock') : t(language, 'addToCart')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
