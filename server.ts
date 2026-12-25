import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  AvailabilityStatus,
  Currency,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
} from './src/shared/types.ts';
import {
  isSafeImageUrl,
  isValidEmail,
  isValidPhone,
  normalizePhone,
  parsePositiveNumber,
  sanitizeText,
} from './src/shared/validation.ts';
import {
  hashPassword,
  issueOtp,
  signSessionToken,
  timingSafeEqualString,
  verifyOtpCode,
  verifyPassword,
  verifySessionToken,
} from './server/security.ts';
import { store, type StoredUser } from './server/store.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

const VALID_PAYMENT_METHODS: PaymentMethod[] = [
  'UZCARD',
  'HUMO',
  'VISA',
  'MASTERCARD',
  'PAYME',
  'CLICK',
];

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'PENDING_PAYMENT_SANDBOX',
  'CONFIRMED',
  'PACKING',
  'IN_TRANSIT',
  'DELIVERED',
  'CANCELLED',
];

const VALID_AVAILABILITY: AvailabilityStatus[] = [
  'IN_STOCK',
  'LOW_STOCK',
  'PRE_ORDER',
  'OUT_OF_STOCK',
];

function extractBearerUser(req: Request): StoredUser | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) return undefined;
  return store.users.find((u) => u.id === payload.userId);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = extractBearerUser(req);
  if (!user || user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  req.authUser = user;
  next();
}

function ensureAdminUserRecord(): StoredUser {
  let admin = store.users.find((u) => u.role === 'ADMIN');
  if (!admin) {
    admin = {
      id: 'usr-nexora-admin',
      fullName: 'NEXORA Administrator',
      email: 'admin@nexora.uz',
      phone: null,
      passwordHash: store.claimedAdminPasswordHash,
      role: 'ADMIN',
      createdAt: new Date().toISOString(),
    };
    store.users.push(admin);
    store.claimedAdminUserId = admin.id;
  }
  return admin;
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers (iframe-safe: no X-Frame-Options)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // =========================================================================
  // PUBLIC BOOTSTRAP & CATALOG API
  // =========================================================================

  // Lightweight, secret-free health check for hosting platforms (Render, etc.)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      status: 'healthy',
      service: 'nexora',
      mode: process.env.DATABASE_URL ? 'configured' : 'sandbox',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/bootstrap', (_req, res) => {
    const envPasscodeActive = Boolean(process.env.ADMIN_PASSCODE?.trim());
    res.json({
      categories: store.categories.slice().sort((a, b) => a.sortOrder - b.sortOrder),
      products: store.products,
      deliveryZones: store.deliveryZones.filter((z) => z.active),
      exchangeRates: store.exchangeRates,
      paymentProviders: store.getPaymentProviders(),
      brands: store.getBrands(),
      adminAccessState: {
        requiresInitialClaim: !envPasscodeActive && !store.claimedAdminPasswordHash,
        envPasscodeActive,
      },
    });
  });

  app.get('/api/products', (req, res) => {
    const q = sanitizeText(req.query.q, 120).toLowerCase();
    const category = sanitizeText(req.query.category, 80);
    const brand = sanitizeText(req.query.brand, 80);
    const minPrice = req.query.minPrice ? parsePositiveNumber(req.query.minPrice, 0) : 0;
    const maxPrice = req.query.maxPrice ? parsePositiveNumber(req.query.maxPrice, Infinity) : Infinity;
    const minRating = req.query.minRating ? parsePositiveNumber(req.query.minRating, 0) : 0;
    const availability = sanitizeText(req.query.availability, 40);

    const filtered = store.products.filter((p) => {
      if (category && p.categorySlug !== category) return false;
      if (brand && p.brand.toLowerCase() !== brand.toLowerCase()) return false;
      if (p.priceUsd < minPrice || p.priceUsd > maxPrice) return false;
      if (p.rating < minRating) return false;
      if (availability && p.availabilityStatus !== availability) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.sku} ${p.categorySlug} ${p.description.en} ${p.description.uz} ${p.description.ru}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.json({ products: filtered });
  });

  app.post('/api/products/:id/reviews', requireAuth, (req: AuthedRequest, res) => {
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const rating = Math.round(parsePositiveNumber(req.body?.rating, 0));
    const comment = sanitizeText(req.body?.comment, 800);
    if (rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    if (comment.length < 4) {
      res.status(400).json({ error: 'Please write at least 4 characters.' });
      return;
    }

    const review = {
      id: `rev-${crypto.randomBytes(6).toString('hex')}`,
      productId: product.id,
      authorName: req.authUser!.fullName,
      rating,
      comment,
      verified: true,
      createdAt: new Date().toISOString(),
    };
    product.reviews.unshift(review);
    product.reviewCount = product.reviews.length;
    const sum = product.reviews.reduce((acc, r) => acc + r.rating, 0);
    product.rating = Math.round((sum / product.reviews.length) * 10) / 10;

    res.status(201).json({ review, product });
  });

  // =========================================================================
  // AUTHENTICATION (Email + Password & Phone + SMS OTP + Admin Claim/Login)
  // =========================================================================

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: store.toPublicUser(req.authUser!) });
  });

  app.post('/api/auth/register', (req, res) => {
    const fullName = sanitizeText(req.body?.fullName, 100);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rawPhone = sanitizeText(req.body?.phone, 32);

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (store.users.some((u) => u.email?.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    let phone: string | null = null;
    if (rawPhone) {
      if (!isValidPhone(rawPhone)) {
        res.status(400).json({ error: 'Invalid phone number format.' });
        return;
      }
      phone = normalizePhone(rawPhone);
      if (store.users.some((u) => u.phone === phone)) {
        res.status(409).json({ error: 'An account with this phone number already exists.' });
        return;
      }
    }

    const newUser: StoredUser = {
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      fullName,
      email,
      phone,
      passwordHash: hashPassword(password),
      role: 'CUSTOMER',
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    const token = signSessionToken(newUser.id, newUser.role);
    res.status(201).json({ token, user: store.toPublicUser(newUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }
    const user = store.users.find((u) => u.email?.toLowerCase() === email);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: store.toPublicUser(user) });
  });

  app.post('/api/auth/otp/request', (req, res) => {
    const rawPhone = sanitizeText(req.body?.phone, 32);
    if (!isValidPhone(rawPhone)) {
      res.status(400).json({ error: 'Enter a valid phone number (e.g., +998901234567).' });
      return;
    }
    const phone = normalizePhone(rawPhone);
    const { code, expiresInSec } = issueOtp(phone);
    const smsConfigured = Boolean(process.env.SMS_PROVIDER_API_KEY);

    res.json({
      phone,
      expiresInSec,
      mode: smsConfigured ? 'LIVE' : 'SANDBOX',
      // Only expose test code when external SMS provider is unconfigured (transparent sandbox mode)
      sandboxCode: smsConfigured ? undefined : code,
      notice: smsConfigured
        ? 'SMS verification code dispatched via configured provider.'
        : 'Sandbox Mode: SMS_PROVIDER_API_KEY is not configured on the server. Use the displayed sandbox code to test verification.',
    });
  });

  app.post('/api/auth/otp/verify', (req, res) => {
    const rawPhone = sanitizeText(req.body?.phone, 32);
    const code = sanitizeText(req.body?.code, 12);
    const fullNameInput = sanitizeText(req.body?.fullName, 100);

    if (!isValidPhone(rawPhone) || !/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'Valid phone number and 6-digit code are required.' });
      return;
    }
    const phone = normalizePhone(rawPhone);
    const check = verifyOtpCode(phone, code);
    if (!check.ok) {
      res.status(401).json({ error: check.error });
      return;
    }

    let user = store.users.find((u) => u.phone === phone);
    if (!user) {
      user = {
        id: `usr-${crypto.randomBytes(6).toString('hex')}`,
        fullName: fullNameInput.length >= 2 ? fullNameInput : `NEXORA Member ${phone.slice(-4)}`,
        email: null,
        phone,
        passwordHash: null,
        role: 'CUSTOMER',
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
    }

    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: store.toPublicUser(user) });
  });

  // First-run Admin Claim (atomic lock once claimed, overridden if process.env.ADMIN_PASSCODE is configured)
  app.post('/api/auth/admin/claim', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({
        error: 'Admin passcode is managed via server environment variables. Sign in directly.',
      });
      return;
    }
    if (store.claimedAdminPasswordHash) {
      res.status(409).json({
        error: 'Admin access has already been claimed. Please sign in with your admin password.',
      });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const fullName = sanitizeText(req.body?.fullName, 100) || 'NEXORA Administrator';
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    store.claimedAdminPasswordHash = hashPassword(password);
    const admin = ensureAdminUserRecord();
    admin.fullName = fullName;
    admin.passwordHash = store.claimedAdminPasswordHash;

    const token = signSessionToken(admin.id, 'ADMIN');
    res.status(201).json({ token, user: store.toPublicUser(admin) });
  });

  app.post('/api/auth/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Admin password is required.' });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let authorized = false;

    if (envPasscode) {
      authorized = timingSafeEqualString(password, envPasscode);
    } else if (store.claimedAdminPasswordHash) {
      authorized = verifyPassword(password, store.claimedAdminPasswordHash);
    } else {
      res.status(400).json({
        error: 'Admin access has not been claimed yet. Complete first-run setup first.',
      });
      return;
    }

    if (!authorized) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const admin = ensureAdminUserRecord();
    const token = signSessionToken(admin.id, 'ADMIN');
    res.json({ token, user: store.toPublicUser(admin) });
  });

  // =========================================================================
  // PROMO CODES, ORDERS, TRACKING & PAYMENT SANDBOX
  // =========================================================================

  app.post('/api/promo/validate', (req, res) => {
    const code = sanitizeText(req.body?.code, 40).toUpperCase();
    const subtotalUsd = parsePositiveNumber(req.body?.subtotalUsd, 0);
    const promo = store.discounts.find((d) => d.code === code && d.active);
    if (!promo) {
      res.status(404).json({ error: 'Invalid or expired discount code.' });
      return;
    }
    if (subtotalUsd < promo.minOrderUsd) {
      res.status(400).json({
        error: `Minimum order of $${promo.minOrderUsd} required for code ${promo.code}.`,
      });
      return;
    }
    const discountUsd =
      promo.type === 'PERCENT'
        ? Math.round(subtotalUsd * (promo.value / 100) * 100) / 100
        : Math.min(subtotalUsd, promo.value);

    res.json({
      code: promo.code,
      type: promo.type,
      value: promo.value,
      discountUsd,
      description: promo.description,
    });
  });

  app.get('/api/orders/my', requireAuth, (req: AuthedRequest, res) => {
    const myOrders = store.orders
      .filter((o) => o.userId === req.authUser!.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ orders: myOrders });
  });

  app.get('/api/orders/track/:trackingNumber', (req, res) => {
    const code = sanitizeText(req.params.trackingNumber, 40).toUpperCase();
    const order = store.orders.find(
      (o) =>
        o.trackingNumber.toUpperCase() === code || o.orderNumber.toUpperCase() === code
    );
    if (!order) {
      res.status(404).json({ error: 'Order or tracking code not found.' });
      return;
    }
    // Return privacy-safe tracking projection (no private street address)
    res.json({
      orderNumber: order.orderNumber,
      trackingNumber: order.trackingNumber,
      status: order.status,
      deliveryCarrierName: order.deliveryCarrierName,
      deliveryCity: order.deliveryCity,
      paymentMethod: order.paymentMethod,
      paymentMode: order.paymentMode,
      timeline: order.timeline,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    });
  });

  app.post('/api/orders', requireAuth, (req: AuthedRequest, res) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    const recipientName = sanitizeText(req.body?.recipientName, 120);
    const recipientPhone = sanitizeText(req.body?.recipientPhone, 32);
    const deliveryCity = sanitizeText(req.body?.deliveryCity, 80);
    const deliveryAddress = sanitizeText(req.body?.deliveryAddress, 240);
    const deliveryZoneCode = sanitizeText(req.body?.deliveryZoneCode, 40);
    const paymentMethod = sanitizeText(req.body?.paymentMethod, 30) as PaymentMethod;
    const promoCodeInput = sanitizeText(req.body?.promoCode, 40).toUpperCase();
    const currencyInput = sanitizeText(req.body?.currency, 10) as Currency;

    if (recipientName.length < 2 || !isValidPhone(recipientPhone)) {
      res.status(400).json({ error: 'Valid recipient name and phone number are required.' });
      return;
    }
    if (deliveryCity.length < 2 || deliveryAddress.length < 5) {
      res.status(400).json({ error: 'Complete delivery city and street address are required.' });
      return;
    }
    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      res.status(400).json({ error: 'Unsupported payment method selected.' });
      return;
    }

    const zone = store.deliveryZones.find(
      (z) => z.code === deliveryZoneCode && z.active
    );
    if (!zone) {
      res.status(400).json({ error: 'Selected delivery zone is unavailable.' });
      return;
    }

    // Authoritative server-side catalog lookup and stock validation
    const orderItems: Order['items'] = [];
    let subtotalUsd = 0;

    for (const item of rawItems) {
      const productId = sanitizeText(item?.productId, 80);
      const quantity = Math.floor(parsePositiveNumber(item?.quantity, 0));
      const colorName = sanitizeText(item?.colorName, 60);
      if (!productId || quantity < 1 || quantity > 20) {
        res.status(400).json({ error: 'Invalid cart item quantity.' });
        return;
      }
      const product = store.products.find((p) => p.id === productId);
      if (!product) {
        res.status(404).json({ error: 'One or more products are no longer available.' });
        return;
      }
      if (product.availabilityStatus === 'OUT_OF_STOCK' || product.stockQuantity < quantity) {
        res.status(409).json({
          error: `Insufficient stock for ${product.name}. Available: ${product.stockQuantity}.`,
        });
        return;
      }
      const chosenColor =
        product.colors.find((c) => c.name === colorName)?.name ??
        product.colors[0]?.name ??
        'Standard';
      orderItems.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        colorName: chosenColor,
        quantity,
        unitPriceUsd: product.priceUsd,
      });
      subtotalUsd += product.priceUsd * quantity;
    }

    subtotalUsd = Math.round(subtotalUsd * 100) / 100;

    // Server-side promo validation
    let discountUsd = 0;
    let promoCodeApplied: string | null = null;
    if (promoCodeInput) {
      const promo = store.discounts.find((d) => d.code === promoCodeInput && d.active);
      if (promo && subtotalUsd >= promo.minOrderUsd) {
        discountUsd =
          promo.type === 'PERCENT'
            ? Math.round(subtotalUsd * (promo.value / 100) * 100) / 100
            : Math.min(subtotalUsd, promo.value);
        promoCodeApplied = promo.code;
        promo.usageCount += 1;
      }
    }

    const discountedSubtotal = Math.max(0, subtotalUsd - discountUsd);
    const deliveryFeeUsd =
      discountedSubtotal >= zone.freeThresholdUsd ? 0 : zone.feeUsd;
    const totalUsd = Math.round((discountedSubtotal + deliveryFeeUsd) * 100) / 100;

    // Reserve stock atomically
    for (const oi of orderItems) {
      const prod = store.products.find((p) => p.id === oi.productId);
      if (prod) {
        prod.stockQuantity = Math.max(0, prod.stockQuantity - oi.quantity);
        if (prod.stockQuantity === 0) {
          prod.availabilityStatus = 'OUT_OF_STOCK';
        } else if (prod.stockQuantity <= 5) {
          prod.availabilityStatus = 'LOW_STOCK';
        }
      }
    }

    const providerInfo = store.getPaymentProviders().find((p) => p.id === paymentMethod);
    const isLive = Boolean(providerInfo?.configured);
    const suffix = crypto.randomInt(100000, 999999).toString();
    const orderNum = `NXR-${new Date().getFullYear()}-${1003 + store.orders.length}`;
    const trackingNumber = `NXR-TRK-${suffix}`;
    const currency: Currency =
      currencyInput === 'USD' || currencyInput === 'EUR' || currencyInput === 'UZS'
        ? currencyInput
        : 'UZS';
    const exchangeRateUsed =
      currency === 'UZS'
        ? store.exchangeRates.UZS
        : currency === 'EUR'
          ? store.exchangeRates.EUR
          : 1;

    const now = new Date().toISOString();
    const order: Order = {
      id: `ord-${crypto.randomBytes(6).toString('hex')}`,
      orderNumber: orderNum,
      trackingNumber,
      userId: req.authUser!.id,
      customerName: req.authUser!.fullName,
      customerContact: req.authUser!.email || req.authUser!.phone || normalizePhone(recipientPhone),
      status: isLive ? 'CONFIRMED' : 'PENDING_PAYMENT_SANDBOX',
      paymentMethod,
      paymentMode: isLive ? 'LIVE' : 'SANDBOX',
      paymentReference: `${isLive ? 'LIVE' : 'SBX'}-${paymentMethod}-${suffix}`,
      paymentNotice: isLive
        ? `Routed to official ${paymentMethod} merchant gateway.`
        : `Sandbox Mode: No real charge was processed and no card details were stored. Configure ${providerInfo?.requiredEnvVars.join(', ')} on the server to enable live ${paymentMethod} settlement.`,
      deliveryZoneCode: zone.code,
      deliveryZoneName: zone.name.en,
      deliveryCarrierType: zone.carrierType,
      deliveryCarrierName: zone.carrierName,
      deliveryAddress,
      deliveryCity,
      recipientName,
      recipientPhone: normalizePhone(recipientPhone),
      currency,
      exchangeRateUsed,
      subtotalUsd,
      discountUsd,
      deliveryFeeUsd,
      totalUsd,
      promoCodeApplied,
      items: orderItems,
      timeline: [
        {
          status: isLive ? 'CONFIRMED' : 'PENDING_PAYMENT_SANDBOX',
          timestamp: now,
          note: isLive
            ? 'Order confirmed and queued for fulfillment.'
            : `Order recorded in Sandbox mode via ${paymentMethod}. Awaiting live merchant gateway settlement or manual Admin confirmation.`,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(order);
    res.status(201).json({ order });
  });

  // =========================================================================
  // NEWSLETTER & CUSTOMER SUPPORT
  // =========================================================================

  app.post('/api/newsletter', (req, res) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const language = sanitizeText(req.body?.language, 8) || 'uz';
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!store.newsletterSubscribers.some((s) => s.email === email)) {
      store.newsletterSubscribers.push({
        id: `sub-${crypto.randomBytes(5).toString('hex')}`,
        email,
        language,
        createdAt: new Date().toISOString(),
      });
    }
    res.status(201).json({ ok: true });
  });

  app.post('/api/support', (req, res) => {
    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 32);
    const topic = sanitizeText(req.body?.topic, 80) || 'General Inquiry';
    const orderRef = sanitizeText(req.body?.orderRef, 40);
    const message = sanitizeText(req.body?.message, 1500);

    if (name.length < 2 || !isValidEmail(email) || message.length < 8) {
      res.status(400).json({
        error: 'Please enter your name, a valid email, and a message (min 8 characters).',
      });
      return;
    }

    const ticket = {
      id: `TKT-${crypto.randomInt(10000, 99999)}`,
      name,
      email,
      phone,
      topic,
      orderRef,
      message,
      status: 'OPEN' as const,
      createdAt: new Date().toISOString(),
    };
    store.supportTickets.unshift(ticket);
    res.status(201).json({ ticket });
  });

  // =========================================================================
  // PROTECTED ADMIN DASHBOARD API (RBAC: ADMIN ONLY)
  // =========================================================================

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const activeOrders = store.orders.filter((o) => o.status !== 'CANCELLED');
    const totalRevenueUsd =
      Math.round(activeOrders.reduce((s, o) => s + o.totalUsd, 0) * 100) / 100;
    const avgOrderValueUsd =
      activeOrders.length > 0
        ? Math.round((totalRevenueUsd / activeOrders.length) * 100) / 100
        : 0;
    const lowStockProducts = store.products.filter((p) => p.stockQuantity <= 6);

    const categoryStats = store.categories.map((cat) => {
      const prods = store.products.filter((p) => p.categorySlug === cat.slug);
      const stock = prods.reduce((sum, p) => sum + p.stockQuantity, 0);
      return {
        slug: cat.slug,
        name: cat.name.en,
        productCount: prods.length,
        totalStock: stock,
      };
    });

    res.json({
      metrics: {
        totalRevenueUsd,
        totalOrders: store.orders.length,
        avgOrderValueUsd,
        totalCustomers: store.users.filter((u) => u.role === 'CUSTOMER').length,
        totalProducts: store.products.length,
        lowStockCount: lowStockProducts.length,
        openTicketsCount: store.supportTickets.filter((t) => t.status === 'OPEN').length,
        newsletterCount: store.newsletterSubscribers.length,
      },
      categoryStats,
      orders: store.orders,
      customers: store.users
        .filter((u) => u.role === 'CUSTOMER')
        .map((u) => store.toPublicUser(u)),
      discounts: store.discounts,
      deliveryZones: store.deliveryZones,
      exchangeRates: store.exchangeRates,
      supportTickets: store.supportTickets,
      integrations: store.getIntegrationStatus(),
    });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const name = sanitizeText(req.body?.name, 140);
    const brand = sanitizeText(req.body?.brand, 80);
    const categorySlug = sanitizeText(req.body?.categorySlug, 80);
    const sku = sanitizeText(req.body?.sku, 40).toUpperCase();
    const priceUsd = parsePositiveNumber(req.body?.priceUsd, 0);
    const oldPriceUsdRaw = req.body?.oldPriceUsd ? parsePositiveNumber(req.body.oldPriceUsd, 0) : null;
    const stockQuantity = Math.floor(parsePositiveNumber(req.body?.stockQuantity, 0));
    const warrantyMonths = Math.max(6, Math.floor(parsePositiveNumber(req.body?.warrantyMonths, 12)));
    const descriptionEn = sanitizeText(req.body?.descriptionEn, 600);
    const imageUrl = sanitizeText(req.body?.imageUrl, 300);

    const cat = store.categories.find((c) => c.slug === categorySlug);
    if (!name || !brand || !cat || priceUsd <= 0) {
      res.status(400).json({ error: 'Name, brand, valid category, and positive price are required.' });
      return;
    }
    if (imageUrl && !isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Image URL must be an https:// URL or /src/assets/ path.' });
      return;
    }

    const slugBase = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slug = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;
    const discountPercent =
      oldPriceUsdRaw && oldPriceUsdRaw > priceUsd
        ? Math.round(((oldPriceUsdRaw - priceUsd) / oldPriceUsdRaw) * 100)
        : 0;

    const newProduct: Product = {
      id: `prod-${crypto.randomBytes(5).toString('hex')}`,
      slug,
      sku: sku || `NXR-${crypto.randomInt(10000, 99999)}`,
      name,
      brand,
      categorySlug: cat.slug,
      description: {
        uz: descriptionEn || `${brand} ${name} — NEXORA rasmiy katalog mahsuloti.`,
        ru: descriptionEn || `${brand} ${name} — оригинальное устройство каталога NEXORA.`,
        en: descriptionEn || `${brand} ${name} — verified hardware from the NEXORA catalog.`,
      },
      priceUsd,
      oldPriceUsd: oldPriceUsdRaw && oldPriceUsdRaw > priceUsd ? oldPriceUsdRaw : null,
      discountPercent,
      images: imageUrl ? [imageUrl] : [],
      visualType: cat.visualType,
      specs: [
        { label: 'Brand', value: brand },
        { label: 'Warranty', value: `${warrantyMonths} Months Official NEXORA` },
      ],
      colors: [
        { name: 'Obsidian Black', hex: '#141518' },
        { name: 'Titanium Silver', hex: '#B9C0CA' },
      ],
      stockQuantity,
      rating: 5.0,
      reviewCount: 0,
      warrantyMonths,
      availabilityStatus:
        stockQuantity === 0 ? 'OUT_OF_STOCK' : stockQuantity <= 5 ? 'LOW_STOCK' : 'IN_STOCK',
      featured: Boolean(req.body?.featured),
      isNewArrival: true,
      isBestSeller: false,
      isSpecialOffer: discountPercent > 0,
      recommended: true,
      reviews: [],
    };

    store.products.unshift(newProduct);
    res.status(201).json({ product: newProduct });
  });

  app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    if (req.body?.name) product.name = sanitizeText(req.body.name, 140);
    if (req.body?.brand) product.brand = sanitizeText(req.body.brand, 80);
    if (req.body?.priceUsd !== undefined) {
      const price = parsePositiveNumber(req.body.priceUsd, 0);
      if (price > 0) product.priceUsd = price;
    }
    if (req.body?.oldPriceUsd !== undefined) {
      const oldPrice = parsePositiveNumber(req.body.oldPriceUsd, 0);
      product.oldPriceUsd = oldPrice > product.priceUsd ? oldPrice : null;
      product.discountPercent = product.oldPriceUsd
        ? Math.round(((product.oldPriceUsd - product.priceUsd) / product.oldPriceUsd) * 100)
        : 0;
      product.isSpecialOffer = product.discountPercent > 0;
    }
    if (req.body?.stockQuantity !== undefined) {
      product.stockQuantity = Math.floor(parsePositiveNumber(req.body.stockQuantity, 0));
    }
    if (
      req.body?.availabilityStatus &&
      VALID_AVAILABILITY.includes(req.body.availabilityStatus)
    ) {
      product.availabilityStatus = req.body.availabilityStatus;
    } else if (req.body?.stockQuantity !== undefined) {
      product.availabilityStatus =
        product.stockQuantity === 0
          ? 'OUT_OF_STOCK'
          : product.stockQuantity <= 5
            ? 'LOW_STOCK'
            : 'IN_STOCK';
    }
    if (typeof req.body?.imageUrl === 'string') {
      const trimmed = req.body.imageUrl.trim();
      if (!trimmed) {
        product.images = [];
      } else if (isSafeImageUrl(trimmed)) {
        product.images = [trimmed];
      } else {
        res.status(400).json({ error: 'Invalid image URL.' });
        return;
      }
    }

    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    store.products.splice(idx, 1);
    res.json({ ok: true });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const status = sanitizeText(req.body?.status, 40) as OrderStatus;
    const note = sanitizeText(req.body?.note, 240);
    if (!VALID_ORDER_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const now = new Date().toISOString();
    order.status = status;
    order.updatedAt = now;
    order.timeline.push({
      status,
      timestamp: now,
      note: note || `Status updated to ${status} by NEXORA Operations.`,
    });
    res.json({ order });
  });

  app.post('/api/admin/discounts', requireAdmin, (req, res) => {
    const code = sanitizeText(req.body?.code, 32).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const type: 'PERCENT' | 'FIXED_USD' =
      req.body?.type === 'FIXED_USD' ? 'FIXED_USD' : 'PERCENT';
    const value = parsePositiveNumber(req.body?.value, 0);
    const minOrderUsd = parsePositiveNumber(req.body?.minOrderUsd, 0);
    const description = sanitizeText(req.body?.description, 160);

    if (code.length < 3 || value <= 0 || (type === 'PERCENT' && value > 70)) {
      res.status(400).json({ error: 'Valid code (min 3 chars) and discount value required.' });
      return;
    }
    if (store.discounts.some((d) => d.code === code)) {
      res.status(409).json({ error: 'Discount code already exists.' });
      return;
    }
    const discount = {
      id: `disc-${crypto.randomBytes(4).toString('hex')}`,
      code,
      type,
      value,
      minOrderUsd,
      active: true,
      usageCount: 0,
      description: description || `${value}${type === 'PERCENT' ? '%' : ' USD'} promo`,
    };
    store.discounts.unshift(discount);
    res.status(201).json({ discount });
  });

  app.patch('/api/admin/discounts/:id', requireAdmin, (req, res) => {
    const discount = store.discounts.find((d) => d.id === req.params.id);
    if (!discount) {
      res.status(404).json({ error: 'Discount not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') {
      discount.active = req.body.active;
    }
    res.json({ discount });
  });

  app.patch('/api/admin/delivery-zones/:id', requireAdmin, (req, res) => {
    const zone = store.deliveryZones.find((z) => z.id === req.params.id);
    if (!zone) {
      res.status(404).json({ error: 'Delivery zone not found.' });
      return;
    }
    if (req.body?.feeUsd !== undefined) {
      zone.feeUsd = parsePositiveNumber(req.body.feeUsd, zone.feeUsd);
    }
    if (req.body?.freeThresholdUsd !== undefined) {
      zone.freeThresholdUsd = parsePositiveNumber(
        req.body.freeThresholdUsd,
        zone.freeThresholdUsd
      );
    }
    if (typeof req.body?.active === 'boolean') {
      zone.active = req.body.active;
    }
    if (req.body?.carrierName) {
      zone.carrierName = sanitizeText(req.body.carrierName, 80);
    }
    res.json({ zone });
  });

  app.patch('/api/admin/exchange-rates', requireAdmin, (req, res) => {
    const uzs = parsePositiveNumber(req.body?.UZS, 0);
    const eur = parsePositiveNumber(req.body?.EUR, 0);
    if (uzs < 1000 || uzs > 100000 || eur < 0.2 || eur > 5) {
      res.status(400).json({ error: 'Provide realistic UZS and EUR rates relative to 1 USD.' });
      return;
    }
    store.exchangeRates = {
      USD: 1,
      UZS: Math.round(uzs * 100) / 100,
      EUR: Math.round(eur * 1000) / 1000,
      source: 'Admin Verified Rate',
      updatedAt: new Date().toISOString(),
    };
    res.json({ exchangeRates: store.exchangeRates });
  });

  // =========================================================================
  // VITE DEV MIDDLEWARE / PRODUCTION STATIC HOSTING
  // =========================================================================

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`NEXORA platform running on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start NEXORA server:', err);
  process.exit(1);
});
