import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Minus,
  Plus,
  ShieldAlert,
  Trash2,
  Truck,
} from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../shared/currency.ts';
import { formatOrderStatus, t } from '../shared/i18n.ts';
import type { Order, PaymentMethod } from '../shared/types.ts';

export const CartPage: React.FC = () => {
  const {
    cart,
    products,
    cartSubtotalUsd,
    deliveryZones,
    language,
    currency,
    exchangeRates,
    updateCartQty,
    removeFromCart,
    navigate,
  } = useStore();

  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountUsd: number;
    description: string;
  } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [selectedZoneCode, setSelectedZoneCode] = useState(
    deliveryZones[0]?.code || 'TASHKENT_EXPRESS'
  );

  const zone =
    deliveryZones.find((z) => z.code === selectedZoneCode) || deliveryZones[0];
  const discountUsd = appliedPromo ? appliedPromo.discountUsd : 0;
  const discountedSubtotal = Math.max(0, cartSubtotalUsd - discountUsd);
  const deliveryFeeUsd =
    !zone || cart.length === 0
      ? 0
      : discountedSubtotal >= zone.freeThresholdUsd
        ? 0
        : zone.feeUsd;
  const totalUsd = Math.max(0, discountedSubtotal + deliveryFeeUsd);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: promoCode, subtotalUsd: cartSubtotalUsd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid code');
      setAppliedPromo({
        code: data.code,
        discountUsd: data.discountUsd,
        description: data.description,
      });
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err instanceof Error ? err.message : 'Invalid code');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-[#101114]">
          {t(language, 'cartTitle')}
        </h1>
        <p className="text-sm text-[#555961]">{t(language, 'cartEmpty')}</p>
        <button
          type="button"
          onClick={() => navigate('/store')}
          className="h-11 px-7 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
        >
          {t(language, 'continueShopping')}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#101114]">
        {t(language, 'cartTitle')}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => {
            const product = products.find((p) => p.id === item.productId);
            if (!product) return null;
            return (
              <div
                key={`${item.productId}-${item.colorName}`}
                className="bg-white rounded-2xl border border-[#101114]/8 p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/product/${product.slug}`)}
                  className="w-full sm:w-28 aspect-[4/3] rounded-xl overflow-hidden shrink-0 cursor-pointer"
                >
                  <ProductVisual
                    src={product.images[0]}
                    alt={product.name}
                    visualType={product.visualType}
                  />
                </button>

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs text-[#555961]">{product.brand}</p>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${product.slug}`)}
                    className="font-display text-base font-semibold text-[#101114] hover:underline text-left cursor-pointer"
                  >
                    {product.name}
                  </button>
                  <p className="text-xs text-[#555961]">
                    {item.colorName} · {product.sku}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5 w-full sm:w-auto">
                  <div className="inline-flex items-center border border-[#101114]/15 rounded-xl">
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQty(item.productId, item.colorName, item.quantity - 1)
                      }
                      className="h-9 w-9 inline-flex items-center justify-center hover:bg-[#F5F5F2] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center font-mono text-xs tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQty(item.productId, item.colorName, item.quantity + 1)
                      }
                      className="h-9 w-9 inline-flex items-center justify-center hover:bg-[#F5F5F2] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="font-mono text-sm font-semibold text-[#101114] tabular-nums min-w-[100px] text-right">
                    {formatMoney(product.priceUsd * item.quantity, currency, exchangeRates)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.colorName)}
                    aria-label="Remove item"
                    className="p-2 text-[#555961] hover:text-[#101114] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary & Promo */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#101114]/8 p-6 space-y-6 sticky top-24">
          <div className="space-y-3">
            <label className="text-xs font-medium text-[#555961] block">
              {t(language, 'deliveryZoneLabel')}
            </label>
            <select
              value={selectedZoneCode}
              onChange={(e) => setSelectedZoneCode(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs text-[#101114]"
            >
              {deliveryZones.map((z) => (
                <option key={z.id} value={z.code}>
                  {z.name[language]} ({z.estimatedDays[language]})
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleApplyPromo} className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder={t(language, 'promoPlaceholder')}
                className="flex-1 h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono text-[#101114] focus:outline-none focus:border-[#101114]"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl border border-[#101114]/20 text-xs font-semibold text-[#101114] hover:bg-[#101114] hover:text-[#F5F5F2] transition-colors cursor-pointer"
              >
                {t(language, 'applyPromo')}
              </button>
            </div>
            {appliedPromo && (
              <p className="text-xs text-[#101114]">
                {appliedPromo.code}: {appliedPromo.description}
              </p>
            )}
            {promoError && <p className="text-xs text-red-700">{promoError}</p>}
          </form>

          <div className="pt-4 border-t border-[#101114]/10 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#555961]">{t(language, 'subtotal')}</span>
              <span className="font-mono tabular-nums">
                {formatMoney(cartSubtotalUsd, currency, exchangeRates)}
              </span>
            </div>
            {discountUsd > 0 && (
              <div className="flex justify-between text-[#101114]">
                <span>{t(language, 'discount')}</span>
                <span className="font-mono tabular-nums">
                  -{formatMoney(discountUsd, currency, exchangeRates)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#555961]">{t(language, 'deliveryFee')}</span>
              <span className="font-mono tabular-nums">
                {deliveryFeeUsd === 0
                  ? t(language, 'freeDelivery')
                  : formatMoney(deliveryFeeUsd, currency, exchangeRates)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#101114]/10 flex justify-between text-base font-semibold text-[#101114]">
              <span>{t(language, 'total')}</span>
              <span className="font-mono tabular-nums">
                {formatMoney(totalUsd, currency, exchangeRates)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate(
                appliedPromo
                  ? `/checkout?promo=${encodeURIComponent(appliedPromo.code)}&zone=${encodeURIComponent(selectedZoneCode)}`
                  : `/checkout?zone=${encodeURIComponent(selectedZoneCode)}`
              )
            }
            className="w-full h-12 rounded-xl bg-[#101114] text-[#F5F5F2] text-sm font-semibold hover:bg-[#23262E] transition-colors cursor-pointer"
          >
            {t(language, 'proceedCheckout')}
          </button>
        </aside>
      </div>
    </div>
  );
};

export const CheckoutPage: React.FC = () => {
  const {
    route,
    user,
    cart,
    products,
    cartSubtotalUsd,
    deliveryZones,
    paymentProviders,
    language,
    currency,
    exchangeRates,
    authFetch,
    clearCart,
    refreshBootstrap,
    refreshMyOrders,
    lastOrder,
    setLastOrder,
    navigate,
  } = useStore();

  const params = useMemo(() => {
    const queryStr = route.includes('?') ? route.slice(route.indexOf('?')) : '';
    return new URLSearchParams(queryStr);
  }, [route]);

  const [recipientName, setRecipientName] = useState(user?.fullName || '');
  const [recipientPhone, setRecipientPhone] = useState(user?.phone || '+998');
  const [deliveryCity, setDeliveryCity] = useState('Tashkent');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryZoneCode, setDeliveryZoneCode] = useState(
    params.get('zone') || deliveryZones[0]?.code || 'TASHKENT_EXPRESS'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PAYME');
  const [promoCode, setPromoCode] = useState(params.get('promo') || '');
  const [promoDiscountUsd, setPromoDiscountUsd] = useState(0);
  const [promoApplied, setPromoApplied] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const selectedZone =
    deliveryZones.find((z) => z.code === deliveryZoneCode) || deliveryZones[0];
  const discountedSubtotal = Math.max(0, cartSubtotalUsd - promoDiscountUsd);
  const deliveryFeeUsd =
    !selectedZone || cart.length === 0
      ? 0
      : discountedSubtotal >= selectedZone.freeThresholdUsd
        ? 0
        : selectedZone.feeUsd;
  const totalUsd = Math.max(0, discountedSubtotal + deliveryFeeUsd);

  const applyPromo = async () => {
    if (!promoCode.trim()) return;
    setError(null);
    const res = await fetch('/api/promo/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: promoCode, subtotalUsd: cartSubtotalUsd }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPromoDiscountUsd(0);
      setPromoApplied(null);
      setError(data.error || 'Invalid promo code');
      return;
    }
    setPromoDiscountUsd(data.discountUsd);
    setPromoApplied(data.code);
  };

  // Order Confirmation State
  const orderToShow = confirmedOrder || (cart.length === 0 ? lastOrder : null);
  if (orderToShow && confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-14">
        <div className="bg-white rounded-3xl border border-[#101114]/10 p-8 sm:p-12 space-y-8">
          <div className="space-y-3">
            <CheckCircle2 className="w-10 h-10 text-[#101114]" strokeWidth={1.75} />
            <h1 className="font-display text-3xl font-bold text-[#101114]">
              {t(language, 'orderConfirmedTitle')}
            </h1>
            <p className="text-sm text-[#555961] leading-relaxed">
              {orderToShow.paymentNotice}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl bg-[#F5F5F2] text-xs">
            <div>
              <p className="text-[#555961]">{t(language, 'orderNumberLabel')}</p>
              <p className="font-mono font-semibold text-[#101114] mt-1">
                {orderToShow.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-[#555961]">{t(language, 'trackingNumberLabel')}</p>
              <p className="font-mono font-semibold text-[#101114] mt-1">
                {orderToShow.trackingNumber}
              </p>
            </div>
            <div>
              <p className="text-[#555961]">Status</p>
              <p className="font-semibold text-[#101114] mt-1">
                {formatOrderStatus(orderToShow.status, language)}
              </p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            {orderToShow.items.map((item) => (
              <div
                key={`${item.productId}-${item.colorName}`}
                className="flex justify-between py-2 border-b border-[#101114]/8"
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
            <div className="flex justify-between font-semibold pt-2">
              <span>{t(language, 'total')}</span>
              <span className="font-mono tabular-nums">
                {formatMoney(orderToShow.totalUsd, currency, exchangeRates)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="h-11 px-6 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
            >
              {t(language, 'viewMyOrders')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/store')}
              className="h-11 px-6 rounded-xl border border-[#101114]/20 text-xs font-semibold text-[#101114] cursor-pointer"
            >
              {t(language, 'continueShopping')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Auth Gate: Only registered users can place orders
  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-8 py-20">
        <div className="bg-white rounded-3xl border border-[#101114]/10 p-10 text-center space-y-5">
          <Lock className="w-8 h-8 mx-auto text-[#101114]" strokeWidth={1.75} />
          <h1 className="font-display text-2xl font-bold text-[#101114]">
            {t(language, 'checkoutTitle')}
          </h1>
          <p className="text-sm text-[#555961] leading-relaxed">
            {t(language, 'authRequiredCheckout')}
          </p>
          <button
            type="button"
            onClick={() => navigate('/auth?next=/checkout')}
            className="h-12 px-7 rounded-xl bg-[#101114] text-[#F5F5F2] text-sm font-semibold cursor-pointer"
          >
            {t(language, 'goToLogin')}
          </button>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-8 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#101114]">
          {t(language, 'cartEmpty')}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/store')}
          className="h-11 px-6 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
        >
          {t(language, 'continueShopping')}
        </button>
      </div>
    );
  }

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart,
          recipientName,
          recipientPhone,
          deliveryCity,
          deliveryAddress,
          deliveryZoneCode,
          paymentMethod,
          promoCode: promoApplied || promoCode.trim() || undefined,
          currency,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not place order');
      setConfirmedOrder(data.order);
      setLastOrder(data.order);
      clearCart();
      await Promise.all([refreshBootstrap(), refreshMyOrders()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#101114]">
        {t(language, 'checkoutTitle')}
      </h1>

      <form
        onSubmit={handleSubmitOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Delivery Details */}
          <section className="bg-white rounded-2xl border border-[#101114]/8 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#101114]">
              01. {t(language, 'deliveryDetails')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  {t(language, 'recipientName')}
                </label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm text-[#101114]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  {t(language, 'recipientPhone')}
                </label>
                <input
                  type="tel"
                  required
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm font-mono text-[#101114]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  {t(language, 'cityLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm text-[#101114]"
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  {t(language, 'addressLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Amir Temur Ave 107B, Apt 14"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm text-[#101114]"
                />
              </div>
            </div>

            {/* Hybrid Delivery Selector */}
            <div className="pt-2 space-y-3">
              <p className="text-xs font-medium text-[#555961]">
                {t(language, 'deliveryZoneLabel')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {deliveryZones.map((zone) => {
                  const active = deliveryZoneCode === zone.code;
                  const isFree = discountedSubtotal >= zone.freeThresholdUsd;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setDeliveryZoneCode(zone.code)}
                      className={`p-4 rounded-xl border text-left space-y-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#101114] bg-[#F5F5F2]'
                          : 'border-[#101114]/10 hover:border-[#101114]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#555961]">
                        <span className="inline-flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5" />
                          {zone.carrierName}
                        </span>
                        <span>{zone.estimatedDays[language]}</span>
                      </div>
                      <p className="text-xs font-semibold text-[#101114]">
                        {zone.name[language]}
                      </p>
                      <p className="text-xs font-mono text-[#101114] tabular-nums">
                        {isFree
                          ? t(language, 'freeDelivery')
                          : formatMoney(zone.feeUsd, currency, exchangeRates)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. Payment Sandbox Architecture (Zero card storage, zero fake live charge) */}
          <section className="bg-white rounded-2xl border border-[#101114]/8 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#101114]">
              02. {t(language, 'paymentMethodLabel')}
            </h2>

            <div className="p-4 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 flex items-start gap-3 text-xs text-[#101114]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{t(language, 'sandboxPaymentBanner')}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {paymentProviders.map((provider) => {
                const selected = paymentMethod === provider.id;
                return (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => setPaymentMethod(provider.id)}
                    className={`p-4 rounded-xl border text-left space-y-1.5 transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#101114] bg-[#101114] text-[#F5F5F2]'
                        : 'border-[#101114]/12 text-[#101114] hover:border-[#101114]/35'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold">
                        {provider.name}
                      </span>
                      <span
                        className={`font-mono text-[10px] ${
                          selected ? 'text-[#B9C0CA]' : 'text-[#555961]'
                        }`}
                      >
                        {provider.mode}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] leading-snug ${
                        selected ? 'text-[#B9C0CA]' : 'text-[#555961]'
                      }`}
                    >
                      {provider.note[language]}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#101114]/8 p-6 space-y-5 sticky top-24">
          <h2 className="font-display text-base font-semibold text-[#101114]">
            Order Summary
          </h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {cart.map((item) => {
              const p = products.find((prod) => prod.id === item.productId);
              if (!p) return null;
              return (
                <div
                  key={`${item.productId}-${item.colorName}`}
                  className="flex justify-between gap-3 text-xs"
                >
                  <span className="text-[#101114]">
                    {p.name} <span className="text-[#555961]">×{item.quantity}</span>
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatMoney(p.priceUsd * item.quantity, currency, exchangeRates)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 pt-2 border-t border-[#101114]/8">
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder={t(language, 'promoPlaceholder')}
              className="flex-1 h-9 px-3 rounded-lg bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => void applyPromo()}
              className="h-9 px-3 rounded-lg border border-[#101114]/20 text-xs font-medium cursor-pointer"
            >
              {t(language, 'applyPromo')}
            </button>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#101114]/10 text-sm">
            <div className="flex justify-between">
              <span className="text-[#555961]">{t(language, 'subtotal')}</span>
              <span className="font-mono tabular-nums">
                {formatMoney(cartSubtotalUsd, currency, exchangeRates)}
              </span>
            </div>
            {promoDiscountUsd > 0 && (
              <div className="flex justify-between">
                <span className="text-[#555961]">{t(language, 'discount')}</span>
                <span className="font-mono tabular-nums">
                  -{formatMoney(promoDiscountUsd, currency, exchangeRates)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#555961]">{t(language, 'deliveryFee')}</span>
              <span className="font-mono tabular-nums">
                {deliveryFeeUsd === 0
                  ? t(language, 'freeDelivery')
                  : formatMoney(deliveryFeeUsd, currency, exchangeRates)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#101114]/10">
              <span>{t(language, 'total')}</span>
              <span className="font-mono tabular-nums">
                {formatMoney(totalUsd, currency, exchangeRates)}
              </span>
            </div>
          </div>

          {error && <p className="text-xs text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-xl bg-[#101114] text-[#F5F5F2] text-sm font-semibold hover:bg-[#23262E] transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Processing...' : t(language, 'placeOrderSandbox')}
          </button>
        </aside>
      </form>
    </div>
  );
};
