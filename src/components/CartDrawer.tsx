import React from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../shared/currency.ts';
import { t } from '../shared/i18n.ts';
import { ProductVisual } from './ProductVisual.tsx';

export const CartDrawer: React.FC = () => {
  const {
    cartDrawerOpen,
    setCartDrawerOpen,
    cart,
    products,
    cartSubtotalUsd,
    language,
    currency,
    exchangeRates,
    updateCartQty,
    removeFromCart,
    navigate,
  } = useStore();

  if (!cartDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#101114]/45 backdrop-blur-xs flex justify-end"
      onClick={() => setCartDrawerOpen(false)}
    >
      <aside
        className="w-full max-w-md bg-[#F5F5F2] h-full shadow-2xl border-l border-[#101114]/10 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#101114]/10 flex items-center justify-between bg-white">
          <h2 className="font-display text-lg font-semibold text-[#101114]">
            {t(language, 'cartTitle')}
          </h2>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close"
            className="p-2 text-[#555961] hover:text-[#101114] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-[#555961]">{t(language, 'cartEmpty')}</p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/store');
                }}
                className="px-5 py-2.5 text-xs font-medium bg-[#101114] text-[#F5F5F2] rounded-lg cursor-pointer"
              >
                {t(language, 'continueShopping')}
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              if (!product) return null;
              return (
                <div
                  key={`${item.productId}-${item.colorName}`}
                  className="flex gap-4 p-3.5 bg-white rounded-xl border border-[#101114]/8"
                >
                  <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0">
                    <ProductVisual
                      src={product.images[0]}
                      alt={product.name}
                      visualType={product.visualType}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCartDrawerOpen(false);
                          navigate(`/product/${product.slug}`);
                        }}
                        className="text-left text-sm font-medium text-[#101114] hover:underline truncate cursor-pointer"
                      >
                        {product.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.colorName)}
                        aria-label="Remove"
                        className="text-[#555961] hover:text-[#101114] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#555961]">{item.colorName}</p>
                    <div className="flex items-center justify-between pt-1">
                      <div className="inline-flex items-center border border-[#101114]/15 rounded-lg">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.productId, item.colorName, item.quantity - 1)
                          }
                          className="h-7 w-7 inline-flex items-center justify-center text-[#101114] hover:bg-[#F5F5F2] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-mono tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.productId, item.colorName, item.quantity + 1)
                          }
                          className="h-7 w-7 inline-flex items-center justify-center text-[#101114] hover:bg-[#F5F5F2] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#101114] tabular-nums">
                        {formatMoney(
                          product.priceUsd * item.quantity,
                          currency,
                          exchangeRates
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#101114]/10 bg-white space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#555961]">{t(language, 'subtotal')}</span>
              <span className="font-mono font-semibold text-[#101114] tabular-nums">
                {formatMoney(cartSubtotalUsd, currency, exchangeRates)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="py-3 px-4 text-xs font-medium border border-[#101114]/20 text-[#101114] rounded-lg hover:bg-[#F5F5F2] transition-colors cursor-pointer"
              >
                {t(language, 'cartTitle')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 px-4 text-xs font-medium bg-[#101114] text-[#F5F5F2] rounded-lg hover:bg-[#23262E] transition-colors cursor-pointer"
              >
                {t(language, 'proceedCheckout')}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
