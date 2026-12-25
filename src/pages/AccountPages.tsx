import React, { useState } from 'react';
import { Heart, LogOut, Package, Search, Shield, User } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../shared/currency.ts';
import { formatOrderStatus, t } from '../shared/i18n.ts';
import type { OrderStatus } from '../shared/types.ts';

export const AccountPage: React.FC = () => {
  const { user, myOrders, wishlist, language, logout, navigate } = useStore();

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-8 py-20 text-center space-y-5">
        <h1 className="font-display text-2xl font-bold text-[#101114]">
          {t(language, 'accountTitle')}
        </h1>
        <p className="text-sm text-[#555961]">
          Sign in to manage your orders, warranty records, and saved hardware.
        </p>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="h-11 px-7 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
        >
          {t(language, 'goToLogin')}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#101114]/10">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#555961]">{user.role}</p>
          <h1 className="font-display text-3xl font-bold text-[#101114]">
            {user.fullName}
          </h1>
          <p className="text-sm text-[#555961]">
            {[user.email, user.phone].filter(Boolean).join(' · ')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="h-10 px-4 rounded-xl border border-[#101114]/20 text-xs font-semibold text-[#101114] inline-flex items-center gap-2 hover:bg-[#101114] hover:text-[#F5F5F2] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t(language, 'logout')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button
          type="button"
          onClick={() => navigate('/orders')}
          className="p-6 bg-white rounded-2xl border border-[#101114]/8 text-left space-y-3 hover:border-[#101114]/30 transition-colors cursor-pointer"
        >
          <Package className="w-5 h-5 text-[#101114]" />
          <div>
            <p className="font-display text-base font-semibold text-[#101114]">
              {t(language, 'myOrdersTitle')}
            </p>
            <p className="font-mono text-xs text-[#555961] tabular-nums mt-1">
              {myOrders.length} orders
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/wishlist')}
          className="p-6 bg-white rounded-2xl border border-[#101114]/8 text-left space-y-3 hover:border-[#101114]/30 transition-colors cursor-pointer"
        >
          <Heart className="w-5 h-5 text-[#101114]" />
          <div>
            <p className="font-display text-base font-semibold text-[#101114]">
              {t(language, 'wishlistTitle')}
            </p>
            <p className="font-mono text-xs text-[#555961] tabular-nums mt-1">
              {wishlist.length} saved
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate(user.role === 'ADMIN' ? '/admin' : '/support')}
          className="p-6 bg-white rounded-2xl border border-[#101114]/8 text-left space-y-3 hover:border-[#101114]/30 transition-colors cursor-pointer"
        >
          {user.role === 'ADMIN' ? (
            <Shield className="w-5 h-5 text-[#101114]" />
          ) : (
            <User className="w-5 h-5 text-[#101114]" />
          )}
          <div>
            <p className="font-display text-base font-semibold text-[#101114]">
              {user.role === 'ADMIN' ? t(language, 'adminTitle') : t(language, 'supportTitle')}
            </p>
            <p className="text-xs text-[#555961] mt-1">
              {user.role === 'ADMIN'
                ? 'Products, orders, rates & logistics'
                : 'Direct hardware specialist care'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
};

interface TrackingResult {
  orderNumber: string;
  trackingNumber: string;
  status: OrderStatus;
  deliveryCarrierName: string;
  deliveryCity: string;
  paymentMethod: string;
  paymentMode: string;
  timeline: { status: OrderStatus; timestamp: string; note: string }[];
}

export const OrdersPage: React.FC = () => {
  const { user, myOrders, language, currency, exchangeRates, navigate } = useStore();
  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackingResult, setTrackingResult] = useState<TrackingResult | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackingError(null);
    setTrackingResult(null);
    try {
      const res = await fetch(
        `/api/orders/track/${encodeURIComponent(trackingQuery.trim())}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Tracking code not found');
      setTrackingResult(data);
    } catch (err) {
      setTrackingError(err instanceof Error ? err.message : 'Not found');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 space-y-12">
      {/* Live Order Tracking Lookup */}
      <section className="bg-white rounded-3xl border border-[#101114]/8 p-7 sm:p-9 space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-[#101114]">
            {t(language, 'trackOrderTitle')}
          </h2>
          <p className="text-xs text-[#555961]">
            Try sample tracking ID: <span className="font-mono text-[#101114]">NXR-TRK-884155</span>
          </p>
        </div>

        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3 max-w-xl">
          <input
            type="text"
            required
            value={trackingQuery}
            onChange={(e) => setTrackingQuery(e.target.value)}
            placeholder={t(language, 'trackPlaceholder')}
            className="flex-1 h-11 px-4 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm font-mono"
          />
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{t(language, 'trackAction')}</span>
          </button>
        </form>

        {trackingError && <p className="text-xs text-red-700">{trackingError}</p>}

        {trackingResult && (
          <div className="p-6 rounded-2xl bg-[#F5F5F2] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <p className="font-mono font-semibold text-[#101114]">
                  {trackingResult.orderNumber} · {trackingResult.trackingNumber}
                </p>
                <p className="text-[#555961] mt-0.5">
                  {trackingResult.deliveryCarrierName} · {trackingResult.deliveryCity}
                </p>
              </div>
              <p className="font-semibold text-[#101114]">
                {formatOrderStatus(trackingResult.status, language)}
              </p>
            </div>
            <div className="space-y-2 border-t border-[#101114]/10 pt-4">
              {trackingResult.timeline.map((step, idx) => (
                <div key={`${step.timestamp}-${idx}`} className="flex items-start justify-between gap-4 text-xs">
                  <span className="text-[#101114]">{step.note}</span>
                  <span className="font-mono text-[#555961] shrink-0">
                    {new Date(step.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Signed-in User Order History */}
      <section className="space-y-6">
        <h1 className="font-display text-3xl font-bold text-[#101114]">
          {t(language, 'myOrdersTitle')}
        </h1>

        {!user ? (
          <div className="bg-white rounded-2xl border border-[#101114]/8 p-10 text-center space-y-4">
            <p className="text-sm text-[#555961]">
              Sign in to view your personal order history.
            </p>
            <button
              type="button"
              onClick={() => navigate('/auth?next=/orders')}
              className="h-10 px-6 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
            >
              {t(language, 'goToLogin')}
            </button>
          </div>
        ) : myOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#101114]/8 p-10 text-center space-y-4">
            <p className="text-sm text-[#555961]">{t(language, 'noOrdersYet')}</p>
            <button
              type="button"
              onClick={() => navigate('/store')}
              className="h-10 px-6 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
            >
              {t(language, 'continueShopping')}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {myOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-[#101114]/8 p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#101114]/8">
                  <div className="space-y-1">
                    <p className="font-mono text-sm font-semibold text-[#101114]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#555961]">
                      Tracking: <span className="font-mono text-[#101114]">{order.trackingNumber}</span> ·{' '}
                      {order.deliveryCarrierName} · {order.paymentMethod} ({order.paymentMode})
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-[#101114]">
                      {formatOrderStatus(order.status, language)}
                    </p>
                    <p className="font-mono text-sm font-bold text-[#101114] tabular-nums mt-0.5">
                      {formatMoney(order.totalUsd, currency, exchangeRates)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  {order.items.map((item) => (
                    <div
                      key={`${item.productId}-${item.colorName}`}
                      className="flex justify-between text-[#101114]"
                    >
                      <span>
                        {item.productName} ({item.colorName}) × {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatMoney(
                          item.unitPriceUsd * item.quantity,
                          currency,
                          exchangeRates
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export const WishlistPage: React.FC = () => {
  const { products, wishlist, language, navigate } = useStore();
  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 space-y-8">
      <div className="space-y-1">
        <p className="font-mono text-xs text-[#555961] tabular-nums">
          {savedProducts.length} {t(language, 'productsCount')}
        </p>
        <h1 className="font-display text-3xl font-bold text-[#101114]">
          {t(language, 'wishlistTitle')}
        </h1>
      </div>

      {savedProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#101114]/8 p-14 text-center space-y-4">
          <p className="text-sm text-[#555961]">{t(language, 'noWishlistYet')}</p>
          <button
            type="button"
            onClick={() => navigate('/store')}
            className="h-11 px-6 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
          >
            {t(language, 'continueShopping')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
