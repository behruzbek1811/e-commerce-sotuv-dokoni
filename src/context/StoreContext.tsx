import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  AuthUser,
  CartItem,
  Category,
  Currency,
  DeliveryZone,
  ExchangeRates,
  Language,
  Order,
  PaymentProviderInfo,
  Product,
  StoreBootstrap,
} from '../shared/types.ts';

interface StoreContextValue {
  // Navigation
  route: string;
  navigate: (to: string) => void;

  // Bootstrap & Catalog
  loading: boolean;
  error: string | null;
  categories: Category[];
  products: Product[];
  deliveryZones: DeliveryZone[];
  exchangeRates: ExchangeRates;
  paymentProviders: PaymentProviderInfo[];
  brands: string[];
  adminAccessState: {
    requiresInitialClaim: boolean;
    envPasscodeActive: boolean;
  };
  refreshBootstrap: () => Promise<void>;

  // Preferences
  language: Language;
  setLanguage: (lang: Language) => void;
  currency: Currency;
  setCurrency: (curr: Currency) => void;

  // Auth (session token kept strictly in React memory — never localStorage)
  user: AuthUser | null;
  authToken: string | null;
  setSession: (token: string, user: AuthUser) => void;
  logout: () => void;
  authFetch: (url: string, init?: RequestInit) => Promise<Response>;

  // Cart & Drawer
  cart: CartItem[];
  cartCount: number;
  cartSubtotalUsd: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (productId: string, colorName?: string, qty?: number) => void;
  updateCartQty: (productId: string, colorName: string, qty: number) => void;
  removeFromCart: (productId: string, colorName: string) => void;
  clearCart: () => void;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  // Search
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  recentSearches: string[];
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;

  // User Orders & Last Confirmation
  myOrders: Order[];
  refreshMyOrders: () => Promise<void>;
  lastOrder: Order | null;
  setLastOrder: (order: Order | null) => void;

  // Toast Notification
  toast: string | null;
  showToast: (message: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const DEFAULT_RATES: ExchangeRates = {
  USD: 1,
  UZS: 12850,
  EUR: 0.92,
  source: 'CBU Reference',
  updatedAt: new Date().toISOString(),
};

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => {
    const path = window.location.pathname + window.location.search;
    return path || '/';
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [exchangeRates, setExchangeRates] = useState<ExchangeRates>(DEFAULT_RATES);
  const [paymentProviders, setPaymentProviders] = useState<PaymentProviderInfo[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [adminAccessState, setAdminAccessState] = useState({
    requiresInitialClaim: true,
    envPasscodeActive: false,
  });

  const [language, setLanguageState] = useState<Language>(() => {
    const saved = window.localStorage.getItem('nexora_lang');
    if (saved === 'uz' || saved === 'ru' || saved === 'en') return saved;
    return 'uz';
  });

  const [currency, setCurrencyState] = useState<Currency>(() => {
    const saved = window.localStorage.getItem('nexora_curr');
    if (saved === 'UZS' || saved === 'USD' || saved === 'EUR') return saved;
    return 'UZS';
  });

  // Security: Auth token stays strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorageJson<CartItem[]>('nexora_cart', [])
  );
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorageJson<string[]>('nexora_wishlist', [])
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    readStorageJson<string[]>('nexora_recent_searches', [
      'iPhone 16 Pro Max',
      'MacBook Pro M4',
      'Leica Q3',
    ])
  );

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((to: string) => {
    if (to !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const handlePop = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setCartDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Failed to load NEXORA catalog');
      const data = (await res.json()) as StoreBootstrap;
      setCategories(data.categories);
      setProducts(data.products);
      setDeliveryZones(data.deliveryZones);
      setExchangeRates(data.exchangeRates);
      setPaymentProviders(data.paymentProviders);
      setBrands(data.brands);
      setAdminAccessState(data.adminAccessState);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('nexora_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setCurrency = useCallback((curr: Currency) => {
    setCurrencyState(curr);
    try {
      window.localStorage.setItem('nexora_curr', curr);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('nexora_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem('nexora_wishlist', JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'nexora_recent_searches',
        JSON.stringify(recentSearches)
      );
    } catch {
      // ignore
    }
  }, [recentSearches]);

  const authFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      if (!headers.has('Content-Type') && init.body) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    [authToken]
  );

  const refreshMyOrders = useCallback(async () => {
    if (!authToken) {
      setMyOrders([]);
      return;
    }
    try {
      const res = await authFetch('/api/orders/my');
      if (res.ok) {
        const data = (await res.json()) as { orders: Order[] };
        setMyOrders(data.orders);
      }
    } catch {
      // ignore
    }
  }, [authToken, authFetch]);

  useEffect(() => {
    if (authToken) {
      void refreshMyOrders();
    } else {
      setMyOrders([]);
    }
  }, [authToken, refreshMyOrders]);

  const setSession = useCallback((token: string, nextUser: AuthUser) => {
    setAuthToken(token);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setMyOrders([]);
    showToast('Signed out');
  }, [showToast]);

  const addToCart = useCallback(
    (productId: string, colorName?: string, qty = 1) => {
      const product = products.find((p) => p.id === productId);
      if (!product || product.availabilityStatus === 'OUT_OF_STOCK') return;
      const resolvedColor = colorName || product.colors[0]?.name || 'Standard';

      setCart((prev) => {
        const existing = prev.find(
          (i) => i.productId === productId && i.colorName === resolvedColor
        );
        if (existing) {
          return prev.map((i) =>
            i.productId === productId && i.colorName === resolvedColor
              ? { ...i, quantity: Math.min(product.stockQuantity, i.quantity + qty) }
              : i
          );
        }
        return [
          ...prev,
          {
            productId,
            colorName: resolvedColor,
            quantity: Math.min(product.stockQuantity, Math.max(1, qty)),
          },
        ];
      });
      setCartDrawerOpen(true);
    },
    [products]
  );

  const updateCartQty = useCallback(
    (productId: string, colorName: string, qty: number) => {
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? product.stockQuantity : 20;
      if (qty <= 0) {
        setCart((prev) =>
          prev.filter(
            (i) => !(i.productId === productId && i.colorName === colorName)
          )
        );
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId && i.colorName === colorName
            ? { ...i, quantity: Math.min(maxStock, qty) }
            : i
        )
      );
    },
    [products]
  );

  const removeFromCart = useCallback((productId: string, colorName: string) => {
    setCart((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && i.colorName === colorName)
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev]
    );
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => [
      clean,
      ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 6));
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotalUsd = useMemo(() => {
    return (
      Math.round(
        cart.reduce((sum, item) => {
          const prod = products.find((p) => p.id === item.productId);
          return sum + (prod ? prod.priceUsd * item.quantity : 0);
        }, 0) * 100
      ) / 100
    );
  }, [cart, products]);

  const value: StoreContextValue = {
    route,
    navigate,
    loading,
    error,
    categories,
    products,
    deliveryZones,
    exchangeRates,
    paymentProviders,
    brands,
    adminAccessState,
    refreshBootstrap,
    language,
    setLanguage,
    currency,
    setCurrency,
    user,
    authToken,
    setSession,
    logout,
    authFetch,
    cart,
    cartCount,
    cartSubtotalUsd,
    cartDrawerOpen,
    setCartDrawerOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    wishlist,
    toggleWishlist,
    isWishlisted,
    searchOpen,
    setSearchOpen,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    myOrders,
    refreshMyOrders,
    lastOrder,
    setLastOrder,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
