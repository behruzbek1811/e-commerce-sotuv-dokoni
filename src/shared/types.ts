export type Language = 'uz' | 'ru' | 'en';
export type Currency = 'UZS' | 'USD' | 'EUR';
export type UserRole = 'CUSTOMER' | 'ADMIN';

export type AvailabilityStatus =
  | 'IN_STOCK'
  | 'LOW_STOCK'
  | 'PRE_ORDER'
  | 'OUT_OF_STOCK';

export type DeliveryCarrierType = 'NEXORA_OWN' | 'PARTNER_LOGISTICS';

export type PaymentMethod =
  | 'UZCARD'
  | 'HUMO'
  | 'VISA'
  | 'MASTERCARD'
  | 'PAYME'
  | 'CLICK';

export type OrderStatus =
  | 'PENDING_PAYMENT_SANDBOX'
  | 'CONFIRMED'
  | 'PACKING'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'CANCELLED';

export interface LocalizedText {
  uz: string;
  ru: string;
  en: string;
}

export interface Category {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  sortOrder: number;
  visualType:
    | 'smartphones'
    | 'laptops'
    | 'tablets'
    | 'smartwatches'
    | 'audio'
    | 'tv-monitors'
    | 'gaming'
    | 'cameras'
    | 'accessories'
    | 'smart-home'
    | 'appliances';
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  brand: string;
  categorySlug: string;
  description: LocalizedText;
  priceUsd: number;
  oldPriceUsd?: number | null;
  discountPercent: number;
  images: string[];
  visualType: Category['visualType'];
  specs: ProductSpec[];
  colors: ProductColor[];
  stockQuantity: number;
  rating: number;
  reviewCount: number;
  warrantyMonths: number;
  availabilityStatus: AvailabilityStatus;
  featured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isSpecialOffer: boolean;
  recommended: boolean;
  reviews: ProductReview[];
}

export interface DeliveryZone {
  id: string;
  code: string;
  name: LocalizedText;
  carrierType: DeliveryCarrierType;
  carrierName: string;
  feeUsd: number;
  freeThresholdUsd: number;
  estimatedDays: LocalizedText;
  active: boolean;
}

export interface DiscountCode {
  id: string;
  code: string;
  type: 'PERCENT' | 'FIXED_USD';
  value: number;
  minOrderUsd: number;
  active: boolean;
  usageCount: number;
  description: string;
}

export interface ExchangeRates {
  USD: number;
  UZS: number;
  EUR: number;
  source: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  colorName: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  colorName: string;
  quantity: number;
  unitPriceUsd: number;
}

export interface OrderTimelineStep {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  trackingNumber: string;
  userId: string;
  customerName: string;
  customerContact: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentMode: 'SANDBOX' | 'LIVE';
  paymentReference: string;
  paymentNotice: string;
  deliveryZoneCode: string;
  deliveryZoneName: string;
  deliveryCarrierType: DeliveryCarrierType;
  deliveryCarrierName: string;
  deliveryAddress: string;
  deliveryCity: string;
  recipientName: string;
  recipientPhone: string;
  currency: Currency;
  exchangeRateUsed: number;
  subtotalUsd: number;
  discountUsd: number;
  deliveryFeeUsd: number;
  totalUsd: number;
  promoCodeApplied: string | null;
  items: OrderItem[];
  timeline: OrderTimelineStep[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentProviderInfo {
  id: PaymentMethod;
  name: string;
  region: string;
  mode: 'SANDBOX' | 'LIVE';
  configured: boolean;
  requiredEnvVars: string[];
  note: LocalizedText;
}

export interface IntegrationStatus {
  databaseConfigured: boolean;
  smsConfigured: boolean;
  logisticsConfigured: boolean;
  adminPasscodeEnvConfigured: boolean;
  adminClaimed: boolean;
  paymentProviders: PaymentProviderInfo[];
}

export interface StoreBootstrap {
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
}
