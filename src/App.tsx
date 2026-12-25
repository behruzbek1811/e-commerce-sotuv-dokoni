import React from 'react';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { SearchOverlay } from './components/SearchOverlay.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { AccountPage, OrdersPage, WishlistPage } from './pages/AccountPages.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CartPage, CheckoutPage } from './pages/CartCheckoutPages.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import {
  AboutPage,
  ContactSupportPage,
  DeliveryReturnsPage,
  FaqPage,
  LegalPage,
} from './pages/InfoPages.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';

function NexoraRouter() {
  const { route, loading, error, toast, refreshBootstrap } = useStore();
  const pathname = route.split('?')[0].replace(/\/+$/, '') || '/';

  const renderPage = () => {
    if (loading) {
      return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-24 text-center space-y-3">
          <p className="font-display text-lg font-bold tracking-[0.22em] text-[#101114]">
            NEXORA
          </p>
          <p className="text-xs font-mono text-[#555961]">Loading catalog...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
          <p className="text-sm text-[#101114]">{error}</p>
          <button
            type="button"
            onClick={() => void refreshBootstrap()}
            className="h-10 px-6 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }

    if (pathname === '/') return <HomePage />;
    if (pathname === '/store' || pathname === '/products') {
      return <CatalogPage mode="store" />;
    }
    if (pathname === '/categories') return <CatalogPage mode="categories" />;
    if (pathname.startsWith('/category/')) {
      const slug = decodeURIComponent(pathname.slice('/category/'.length));
      return <CatalogPage mode="category" categorySlug={slug} />;
    }
    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.slice('/product/'.length));
      return <ProductDetailPage slug={slug} />;
    }
    if (pathname === '/search') return <CatalogPage mode="search" />;
    if (pathname === '/cart') return <CartPage />;
    if (pathname === '/checkout') return <CheckoutPage />;
    if (pathname === '/auth' || pathname === '/login' || pathname === '/register') {
      return <AuthPage />;
    }
    if (pathname === '/account') return <AccountPage />;
    if (pathname === '/orders') return <OrdersPage />;
    if (pathname === '/wishlist') return <WishlistPage />;
    if (pathname === '/about') return <AboutPage />;
    if (pathname === '/contact') return <ContactSupportPage mode="contact" />;
    if (pathname === '/support') return <ContactSupportPage mode="support" />;
    if (pathname === '/faq') return <FaqPage />;
    if (pathname === '/delivery') return <DeliveryReturnsPage />;
    if (pathname === '/privacy') return <LegalPage type="privacy" />;
    if (pathname === '/terms') return <LegalPage type="terms" />;
    if (pathname === '/admin') return <AdminDashboardPage />;

    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F2] text-[#101114]">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <SearchOverlay />
      <CartDrawer />

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl bg-[#101114] text-[#F5F5F2] text-xs font-medium shadow-xl border border-white/10"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <NexoraRouter />
    </StoreProvider>
  );
}
