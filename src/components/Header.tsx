import React, { useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { t } from '../shared/i18n.ts';
import type { Currency, Language } from '../shared/types.ts';

export const Header: React.FC = () => {
  const {
    route,
    navigate,
    language,
    setLanguage,
    currency,
    setCurrency,
    cartCount,
    wishlist,
    user,
    setSearchOpen,
    setCartDrawerOpen,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pathname = route.split('?')[0];

  const navLinks = [
    { path: '/store', label: t(language, 'navStore') },
    { path: '/categories', label: t(language, 'navCategories') },
    { path: '/store?offers=1', label: t(language, 'navOffers') },
    { path: '/support', label: t(language, 'navSupport') },
    { path: '/admin', label: t(language, 'navAdmin') },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F5F5F2]/92 backdrop-blur-md border-b border-[#101114]/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Pure minimalist NEXORA Wordmark — no icons or subtitle */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="font-display text-lg sm:text-xl font-bold tracking-[0.22em] text-[#101114] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
        >
          NEXORA
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#555961]"
        >
          {navLinks.map((item) => {
            const isActive =
              item.path === '/store?offers=1'
                ? route === '/store?offers=1'
                : pathname === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#101114] font-semibold'
                    : 'hover:text-[#101114]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[1.5px] bg-[#101114]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Functional Storefront Utilities + Primary Bag Action */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label={t(language, 'searchAction')}
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-[#101114] hover:bg-[#101114]/6 transition-colors cursor-pointer"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => navigate('/wishlist')}
            aria-label={t(language, 'wishlistTitle')}
            className="relative h-10 w-10 inline-flex items-center justify-center rounded-lg text-[#101114] hover:bg-[#101114]/6 transition-colors cursor-pointer"
          >
            <Heart className="w-[18px] h-[18px]" strokeWidth={1.75} />
            {wishlist.length > 0 && (
              <span className="absolute top-1.5 right-1.5 font-mono text-[10px] font-semibold text-[#101114] tabular-nums">
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate(user ? '/account' : '/auth')}
            aria-label={t(language, 'accountTitle')}
            className="h-10 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-sm text-[#101114] hover:bg-[#101114]/6 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-[18px] h-[18px]" strokeWidth={1.75} />
            {user && (
              <span className="hidden xl:inline text-xs font-medium max-w-[96px] truncate">
                {user.fullName.split(' ')[0]}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[#101114] text-[#F5F5F2] text-xs font-medium hover:bg-[#23262E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            <span className="font-mono tabular-nums">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Menu"
            className="lg:hidden h-10 w-10 inline-flex items-center justify-center rounded-lg text-[#101114] hover:bg-[#101114]/6 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#101114]/10 bg-[#F5F5F2] px-4 py-4 space-y-4">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(item.path);
                }}
                className="text-left px-3 py-2.5 text-sm font-medium text-[#101114] hover:bg-[#101114]/5 rounded-lg"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="pt-3 border-t border-[#101114]/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#E9E9E4] rounded-lg">
              {(['uz', 'ru', 'en'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md uppercase ${
                    language === lang
                      ? 'bg-[#101114] text-[#F5F5F2]'
                      : 'text-[#555961]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#E9E9E4] rounded-lg">
              {(['UZS', 'USD', 'EUR'] as Currency[]).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrency(curr)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md ${
                    currency === curr
                      ? 'bg-[#101114] text-[#F5F5F2]'
                      : 'text-[#555961]'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
