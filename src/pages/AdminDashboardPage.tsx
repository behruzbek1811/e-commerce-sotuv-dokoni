import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney } from '../shared/currency.ts';
import { formatAvailability, formatOrderStatus, t } from '../shared/i18n.ts';
import type {
  AuthUser,
  DeliveryZone,
  DiscountCode,
  ExchangeRates,
  IntegrationStatus,
  Order,
  OrderStatus,
} from '../shared/types.ts';

interface AdminOverviewData {
  metrics: {
    totalRevenueUsd: number;
    totalOrders: number;
    avgOrderValueUsd: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
    openTicketsCount: number;
    newsletterCount: number;
  };
  categoryStats: {
    slug: string;
    name: string;
    productCount: number;
    totalStock: number;
  }[];
  orders: Order[];
  customers: AuthUser[];
  discounts: DiscountCode[];
  deliveryZones: DeliveryZone[];
  exchangeRates: ExchangeRates;
  integrations: IntegrationStatus;
}

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'customers'
  | 'discounts'
  | 'logistics';

const STUDIO_PRESET_IMAGES = [
  { label: 'Auto Hardware Vector', url: '' },
  {
    label: 'Studio Smartphone Titanium',
    url: '/src/assets/images/product_smartphone_titanium_1798205708542.jpg',
  },
  {
    label: 'Studio Laptop Pro',
    url: '/src/assets/images/product_laptop_pro_1798205711515.jpg',
  },
  {
    label: 'Studio Headphones ANC',
    url: '/src/assets/images/product_headphones_studio_1798205712269.jpg',
  },
  {
    label: 'Studio Smartwatch Titanium',
    url: '/src/assets/images/product_smartwatch_ultra_1798205713016.jpg',
  },
  {
    label: 'Studio Camera Mirrorless',
    url: '/src/assets/images/product_camera_cinema_1798205711404.jpg',
  },
];

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    language,
    currency,
    exchangeRates,
    products,
    categories,
    adminAccessState,
    setSession,
    authFetch,
    refreshBootstrap,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Admin Login / First-run Claim state
  const [adminName, setAdminName] = useState('NEXORA Administrator');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // New Product form
  const [newProd, setNewProd] = useState({
    name: '',
    brand: 'Apple',
    categorySlug: 'smartphones',
    sku: '',
    priceUsd: '999',
    oldPriceUsd: '',
    stockQuantity: '10',
    warrantyMonths: '12',
    imageUrl: '',
    descriptionEn: '',
  });

  // New Discount form
  const [newPromo, setNewPromo] = useState({
    code: '',
    type: 'PERCENT' as 'PERCENT' | 'FIXED_USD',
    value: '10',
    minOrderUsd: '150',
    description: '',
  });

  // Exchange Rate form
  const [rateUzs, setRateUzs] = useState(String(exchangeRates.UZS));
  const [rateEur, setRateEur] = useState(String(exchangeRates.EUR));

  const fetchOverview = useCallback(async () => {
    if (!user || user.role !== 'ADMIN') return;
    setLoadingOverview(true);
    try {
      const res = await authFetch('/api/admin/overview');
      if (res.ok) {
        const data = (await res.json()) as AdminOverviewData;
        setOverview(data);
        setRateUzs(String(data.exchangeRates.UZS));
        setRateEur(String(data.exchangeRates.EUR));
      }
    } finally {
      setLoadingOverview(false);
    }
  }, [authFetch, user]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      void fetchOverview();
    }
  }, [user, fetchOverview]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = adminAccessState.requiresInitialClaim
        ? '/api/auth/admin/claim'
        : '/api/auth/admin/login';
      const payload = adminAccessState.requiresInitialClaim
        ? { fullName: adminName, password: adminPassword }
        : { password: adminPassword };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Admin authentication failed');
      setSession(data.token, data.user);
      setAdminPassword('');
      await refreshBootstrap();
      showToast('Admin session active');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Access denied');
    } finally {
      setAuthBusy(false);
    }
  };

  // Protected Admin Gate
  if (!user || user.role !== 'ADMIN') {
    const isInitialClaim = adminAccessState.requiresInitialClaim;
    return (
      <div className="max-w-md mx-auto px-4 sm:px-8 py-16">
        <div className="bg-white rounded-3xl border border-[#101114]/10 p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <Lock className="w-6 h-6 text-[#101114]" strokeWidth={1.75} />
            <h1 className="font-display text-2xl font-bold text-[#101114]">
              {isInitialClaim ? 'Claim NEXORA Admin Access' : 'Admin Sign In'}
            </h1>
            <p className="text-xs text-[#555961] leading-relaxed">
              {isInitialClaim
                ? 'First-run setup: Set your administrator password (min 8 characters). This one-time claim locks immediately after setup and is stored securely hashed on the server.'
                : adminAccessState.envPasscodeActive
                  ? 'Enter the administrator passcode configured via server environment variables.'
                  : 'Enter your NEXORA administrator password to manage catalog, orders, and logistics.'}
            </p>
          </div>

          <form onSubmit={handleAdminAuth} className="space-y-4">
            {isInitialClaim && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#555961] block">
                  Administrator Name
                </label>
                <input
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#555961] block">
                {isInitialClaim ? 'Choose Admin Password' : 'Admin Password'}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm"
              />
            </div>

            {authError && <p className="text-xs text-red-700">{authError}</p>}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-12 rounded-xl bg-[#101114] text-[#F5F5F2] text-sm font-semibold hover:bg-[#23262E] transition-colors cursor-pointer"
            >
              {isInitialClaim ? 'Claim & Open Dashboard' : 'Unlock Admin Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify({
        ...newProd,
        priceUsd: Number(newProd.priceUsd),
        oldPriceUsd: newProd.oldPriceUsd ? Number(newProd.oldPriceUsd) : undefined,
        stockQuantity: Number(newProd.stockQuantity),
        warrantyMonths: Number(newProd.warrantyMonths),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Could not create product');
      return;
    }
    setNewProd({
      name: '',
      brand: 'Apple',
      categorySlug: 'smartphones',
      sku: '',
      priceUsd: '999',
      oldPriceUsd: '',
      stockQuantity: '10',
      warrantyMonths: '12',
      imageUrl: '',
      descriptionEn: '',
    });
    await Promise.all([refreshBootstrap(), fetchOverview()]);
    showToast('Product added to catalog');
  };

  const handleQuickPatchProduct = async (
    id: string,
    patch: { priceUsd?: number; stockQuantity?: number }
  ) => {
    const res = await authFetch(`/api/admin/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await Promise.all([refreshBootstrap(), fetchOverview()]);
      showToast('Inventory updated');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await Promise.all([refreshBootstrap(), fetchOverview()]);
      showToast('Product removed');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await authFetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchOverview();
      showToast(`Order updated to ${status}`);
    }
  };

  const handleCreateDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/discounts', {
      method: 'POST',
      body: JSON.stringify({
        ...newPromo,
        value: Number(newPromo.value),
        minOrderUsd: Number(newPromo.minOrderUsd),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Could not create promo');
      return;
    }
    setNewPromo({
      code: '',
      type: 'PERCENT',
      value: '10',
      minOrderUsd: '150',
      description: '',
    });
    await fetchOverview();
    showToast('Discount code created');
  };

  const handleToggleDiscount = async (id: string, active: boolean) => {
    const res = await authFetch(`/api/admin/discounts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    });
    if (res.ok) await fetchOverview();
  };

  const handleUpdateZoneFee = async (zoneId: string, feeUsd: number, freeThresholdUsd: number) => {
    const res = await authFetch(`/api/admin/delivery-zones/${zoneId}`, {
      method: 'PATCH',
      body: JSON.stringify({ feeUsd, freeThresholdUsd }),
    });
    if (res.ok) {
      await Promise.all([refreshBootstrap(), fetchOverview()]);
      showToast('Delivery zone updated');
    }
  };

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/exchange-rates', {
      method: 'PATCH',
      body: JSON.stringify({ UZS: Number(rateUzs), EUR: Number(rateEur) }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Invalid rate');
      return;
    }
    await Promise.all([refreshBootstrap(), fetchOverview()]);
    showToast('Currency rates updated across store');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#101114]/10">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-[#555961]">
            <ShieldCheck className="w-4 h-4 text-[#101114]" />
            <span>RBAC VERIFIED · {user.fullName}</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#101114]">
            {t(language, 'adminTitle')}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void fetchOverview()}
          className="h-10 px-4 rounded-xl border border-[#101114]/15 bg-white text-xs font-medium inline-flex items-center gap-2 hover:border-[#101114] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#E9E9E4] rounded-xl overflow-x-auto max-w-full w-fit">
        {(
          [
            { id: 'overview', label: 'Analytics & Integrations' },
            { id: 'products', label: `Products (${products.length})` },
            { id: 'orders', label: `Orders (${overview?.orders.length ?? 0})` },
            { id: 'customers', label: `Customers (${overview?.customers.length ?? 0})` },
            { id: 'discounts', label: 'Discounts' },
            { id: 'logistics', label: 'Delivery & Rates' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
              tab === item.id
                ? 'bg-white text-[#101114] shadow-xs'
                : 'text-[#555961] hover:text-[#101114]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & INTEGRATIONS */}
      {tab === 'overview' && overview && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Gross Sales Volume',
                val: formatMoney(overview.metrics.totalRevenueUsd, currency, exchangeRates),
              },
              { label: 'Total Orders', val: String(overview.metrics.totalOrders) },
              {
                label: 'Average Order Value',
                val: formatMoney(overview.metrics.avgOrderValueUsd, currency, exchangeRates),
              },
              {
                label: 'Low Stock SKUs (≤6)',
                val: String(overview.metrics.lowStockCount),
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-6 bg-white rounded-2xl border border-[#101114]/8 space-y-2"
              >
                <p className="text-xs text-[#555961]">{kpi.label}</p>
                <p className="font-mono text-2xl font-bold text-[#101114] tabular-nums">
                  {kpi.val}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Category Inventory Distribution */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#101114]/8 p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#101114]">
                Category Catalog & Stock
              </h2>
              <div className="divide-y divide-[#101114]/8 text-xs">
                {overview.categoryStats.map((cat) => (
                  <div
                    key={cat.slug}
                    className="py-2.5 flex items-center justify-between"
                  >
                    <span className="font-medium text-[#101114]">{cat.name}</span>
                    <span className="font-mono text-[#555961] tabular-nums">
                      {cat.productCount} SKUs · {cat.totalStock} units
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* External APIs & Sandbox Transparency */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#101114]/8 p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#101114]">
                External Integrations & Server Credentials
              </h2>
              <p className="text-xs text-[#555961] leading-relaxed">
                External gateways stay strictly in Sandbox mode until their official keys
                are set in server environment variables (see <code className="font-mono">.env.example</code>).
              </p>
              <div className="divide-y divide-[#101114]/8 text-xs">
                <div className="py-2.5 flex justify-between">
                  <span>PostgreSQL / Prisma (DATABASE_URL)</span>
                  <span className="font-mono">
                    {overview.integrations.databaseConfigured
                      ? 'CONFIGURED'
                      : 'IN-MEMORY SANDBOX'}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span>SMS OTP Carrier (SMS_PROVIDER_API_KEY)</span>
                  <span className="font-mono">
                    {overview.integrations.smsConfigured ? 'LIVE' : 'SANDBOX'}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span>Partner Logistics API (LOGISTICS_API_KEY)</span>
                  <span className="font-mono">
                    {overview.integrations.logisticsConfigured ? 'LIVE' : 'SANDBOX'}
                  </span>
                </div>
                {overview.integrations.paymentProviders.map((p) => (
                  <div key={p.id} className="py-2.5 flex justify-between gap-4">
                    <span>
                      {p.name}{' '}
                      <span className="text-[#555961] font-mono">
                        ({p.requiredEnvVars.join(', ')})
                      </span>
                    </span>
                    <span className="font-mono shrink-0">{p.mode}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS & INVENTORY */}
      {tab === 'products' && (
        <div className="space-y-8">
          <form
            onSubmit={handleCreateProduct}
            className="bg-white rounded-2xl border border-[#101114]/8 p-6 space-y-4"
          >
            <h2 className="font-display text-base font-semibold text-[#101114]">
              Add New Hardware Product
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Product Name"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Brand (e.g., Apple)"
                value={newProd.brand}
                onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs"
              />
              <select
                value={newProd.categorySlug}
                onChange={(e) => setNewProd({ ...newProd, categorySlug: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name.en}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="SKU (optional)"
                value={newProd.sku}
                onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Price USD"
                value={newProd.priceUsd}
                onChange={(e) => setNewProd({ ...newProd, priceUsd: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
              />
              <input
                type="number"
                placeholder="Old Price USD (optional)"
                value={newProd.oldPriceUsd}
                onChange={(e) => setNewProd({ ...newProd, oldPriceUsd: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
              />
              <input
                type="number"
                required
                min={0}
                placeholder="Stock Quantity"
                value={newProd.stockQuantity}
                onChange={(e) => setNewProd({ ...newProd, stockQuantity: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
              />
              <select
                value={newProd.imageUrl}
                onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs"
              >
                {STUDIO_PRESET_IMAGES.map((img) => (
                  <option key={img.label} value={img.url}>
                    {img.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Concise technical description"
                value={newProd.descriptionEn}
                onChange={(e) =>
                  setNewProd({ ...newProd, descriptionEn: e.target.value })
                }
                className="flex-1 h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs"
              />
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-[#101114]/8 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F5F2] border-b border-[#101114]/10 text-[#555961]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Product / SKU</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Price (USD)</th>
                    <th className="py-3 px-4 font-medium">Stock</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#101114]/8">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#101114]">{p.name}</p>
                        <p className="font-mono text-[11px] text-[#555961]">
                          {p.brand} · {p.sku}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-[#555961]">{p.categorySlug}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <input
                          type="number"
                          defaultValue={p.priceUsd}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val > 0 && val !== p.priceUsd) {
                              void handleQuickPatchProduct(p.id, { priceUsd: val });
                            }
                          }}
                          className="w-24 h-8 px-2 rounded-lg bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
                        />
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <input
                          type="number"
                          defaultValue={p.stockQuantity}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val >= 0 && val !== p.stockQuantity) {
                              void handleQuickPatchProduct(p.id, { stockQuantity: val });
                            }
                          }}
                          className="w-20 h-8 px-2 rounded-lg bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
                        />
                      </td>
                      <td className="py-3 px-4 text-[#555961]">
                        {formatAvailability(p.availabilityStatus, language)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(p.id)}
                          aria-label="Delete product"
                          className="p-1.5 text-[#555961] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS */}
      {tab === 'orders' && overview && (
        <div className="bg-white rounded-2xl border border-[#101114]/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F5F2] border-b border-[#101114]/10 text-[#555961]">
                <tr>
                  <th className="py-3 px-4 font-medium">Order / Tracking</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium">Delivery</th>
                  <th className="py-3 px-4 font-medium">Payment</th>
                  <th className="py-3 px-4 font-medium text-right">Total</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#101114]/8">
                {overview.orders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3.5 px-4 font-mono">
                      <p className="font-semibold text-[#101114]">{order.orderNumber}</p>
                      <p className="text-[11px] text-[#555961]">{order.trackingNumber}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#101114]">{order.customerName}</p>
                      <p className="text-[#555961]">{order.customerContact}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-[#101114]">{order.deliveryCity}</p>
                      <p className="text-[#555961]">{order.deliveryCarrierName}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {order.paymentMethod} · {order.paymentMode}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-right tabular-nums">
                      {formatMoney(order.totalUsd, currency, exchangeRates)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          void handleUpdateOrderStatus(
                            order.id,
                            e.target.value as OrderStatus
                          )
                        }
                        className="h-8 px-2.5 rounded-lg bg-[#F5F5F2] border border-[#101114]/15 text-xs"
                      >
                        {(
                          [
                            'PENDING_PAYMENT_SANDBOX',
                            'CONFIRMED',
                            'PACKING',
                            'IN_TRANSIT',
                            'DELIVERED',
                            'CANCELLED',
                          ] as OrderStatus[]
                        ).map((st) => (
                          <option key={st} value={st}>
                            {formatOrderStatus(st, language)}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOMERS */}
      {tab === 'customers' && overview && (
        <div className="bg-white rounded-2xl border border-[#101114]/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F5F2] border-b border-[#101114]/10 text-[#555961]">
                <tr>
                  <th className="py-3 px-4 font-medium">Name</th>
                  <th className="py-3 px-4 font-medium">Email</th>
                  <th className="py-3 px-4 font-medium">Phone</th>
                  <th className="py-3 px-4 font-medium">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#101114]/8">
                {overview.customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3.5 px-4 font-semibold text-[#101114]">{c.fullName}</td>
                    <td className="py-3.5 px-4 text-[#555961]">{c.email || '—'}</td>
                    <td className="py-3.5 px-4 font-mono text-[#555961]">{c.phone || '—'}</td>
                    <td className="py-3.5 px-4 font-mono text-[#555961]">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: DISCOUNTS */}
      {tab === 'discounts' && overview && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateDiscount}
            className="bg-white rounded-2xl border border-[#101114]/8 p-6 grid grid-cols-1 sm:grid-cols-5 gap-3"
          >
            <input
              type="text"
              required
              placeholder="CODE (e.g., VIP15)"
              value={newPromo.code}
              onChange={(e) =>
                setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })
              }
              className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
            />
            <select
              value={newPromo.type}
              onChange={(e) =>
                setNewPromo({
                  ...newPromo,
                  type: e.target.value as 'PERCENT' | 'FIXED_USD',
                })
              }
              className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs"
            >
              <option value="PERCENT">Percent (%)</option>
              <option value="FIXED_USD">Fixed (USD)</option>
            </select>
            <input
              type="number"
              required
              min={1}
              placeholder="Value"
              value={newPromo.value}
              onChange={(e) => setNewPromo({ ...newPromo, value: e.target.value })}
              className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
            />
            <input
              type="number"
              min={0}
              placeholder="Min Order USD"
              value={newPromo.minOrderUsd}
              onChange={(e) => setNewPromo({ ...newPromo, minOrderUsd: e.target.value })}
              className="h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-xs font-mono"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
            >
              Create Code
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-[#101114]/8 divide-y divide-[#101114]/8">
            {overview.discounts.map((d) => (
              <div
                key={d.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <p className="font-mono text-sm font-bold text-[#101114]">{d.code}</p>
                  <p className="text-[#555961]">
                    {d.description} · Min ${d.minOrderUsd} · Uses: {d.usageCount}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleDiscount(d.id, !d.active)}
                  className={`h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer ${
                    d.active
                      ? 'bg-[#101114] text-[#F5F5F2]'
                      : 'bg-[#F5F5F2] text-[#555961]'
                  }`}
                >
                  {d.active ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: DELIVERY SETTINGS & EXCHANGE RATES */}
      {tab === 'logistics' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#101114]/8 p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#101114]">
              Hybrid Delivery Zones & Fees (USD Base)
            </h2>
            <div className="space-y-3">
              {overview.deliveryZones.map((zone) => (
                <div
                  key={zone.id}
                  className="p-4 rounded-xl bg-[#F5F5F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#101114]">{zone.name.en}</p>
                    <p className="text-[#555961]">
                      {zone.carrierName} · {zone.estimatedDays.en}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <label className="text-[#555961]">Fee $</label>
                    <input
                      type="number"
                      defaultValue={zone.feeUsd}
                      onBlur={(e) =>
                        void handleUpdateZoneFee(
                          zone.id,
                          Number(e.target.value),
                          zone.freeThresholdUsd
                        )
                      }
                      className="w-16 h-8 px-2 rounded-lg bg-white border border-[#101114]/15"
                    />
                    <label className="text-[#555961]">Free ≥ $</label>
                    <input
                      type="number"
                      defaultValue={zone.freeThresholdUsd}
                      onBlur={(e) =>
                        void handleUpdateZoneFee(
                          zone.id,
                          zone.feeUsd,
                          Number(e.target.value)
                        )
                      }
                      className="w-20 h-8 px-2 rounded-lg bg-white border border-[#101114]/15"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSaveRates}
            className="lg:col-span-5 bg-white rounded-2xl border border-[#101114]/8 p-6 space-y-4 h-fit"
          >
            <h2 className="font-display text-base font-semibold text-[#101114]">
              Currency Exchange Rates (Base: 1 USD)
            </h2>
            <p className="text-xs text-[#555961]">
              Source: {overview.exchangeRates.source} · Updated{' '}
              {new Date(overview.exchangeRates.updatedAt).toLocaleString()}
            </p>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs text-[#555961] block">1 USD in UZS</label>
                <input
                  type="number"
                  step="1"
                  required
                  value={rateUzs}
                  onChange={(e) => setRateUzs(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#555961] block">1 USD in EUR</label>
                <input
                  type="number"
                  step="0.001"
                  required
                  value={rateEur}
                  onChange={(e) => setRateEur(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#F5F5F2] border border-[#101114]/12 text-sm font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
            >
              Update Storefront Rates
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
