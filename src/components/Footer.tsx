import React, { useState } from 'react';
import { useStore } from '../context/StoreContext.tsx';
import { t } from '../shared/i18n.ts';
import type { Currency, Language } from '../shared/types.ts';

export const Footer: React.FC = () => {
  const { language, setLanguage, currency, setCurrency, navigate } = useStore();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'ok' | 'err'>('idle');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, language }),
      });
      if (!res.ok) throw new Error('Invalid email');
      setStatus('ok');
      setEmail('');
    } catch {
      setStatus('err');
    }
  };

  return (
    <footer className="bg-[#101114] text-[#F5F5F2] mt-24 border-t border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 space-y-14">
        {/* Top Row: Brand Wordmark + Newsletter */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="lg:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-2xl font-bold tracking-[0.24em] text-[#F5F5F2] cursor-pointer"
            >
              NEXORA
            </button>
            <p className="text-sm text-[#B9C0CA] max-w-md leading-relaxed">
              {t(language, 'slogan')} — {t(language, 'standardDesc')}
            </p>
          </div>

          <div className="lg:col-span-7 lg:flex lg:justify-end">
            <div className="w-full max-w-lg space-y-3">
              <p className="font-display text-base font-semibold text-[#F5F5F2]">
                {t(language, 'newsletterTitle')}
              </p>
              <p className="text-xs text-[#B9C0CA]">{t(language, 'newsletterSub')}</p>
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t(language, 'newsletterPlaceholder')}
                  className="flex-1 h-11 px-4 rounded-lg bg-white/8 border border-white/15 text-sm text-[#F5F5F2] placeholder:text-[#B9C0CA]/60 focus:outline-none focus:border-[#B9C0CA]"
                />
                <button
                  type="submit"
                  className="h-11 px-6 rounded-lg bg-[#F5F5F2] text-[#101114] text-xs font-semibold hover:bg-[#B9C0CA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t(language, 'newsletterCta')}
                </button>
              </form>
              {status === 'ok' && (
                <p className="text-xs text-[#B9C0CA]">{t(language, 'newsletterSuccess')}</p>
              )}
              {status === 'err' && (
                <p className="text-xs text-red-300">Please enter a valid email address.</p>
              )}
            </div>
          </div>
        </div>

        {/* Directory Columns covering all 18 required pages */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wider text-[#B9C0CA]">
              {t(language, 'footerShop')}
            </p>
            <ul className="space-y-2 text-[#F5F5F2]/80">
              <li>
                <button type="button" onClick={() => navigate('/store')} className="hover:text-white cursor-pointer">
                  {t(language, 'navStore')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/categories')} className="hover:text-white cursor-pointer">
                  {t(language, 'navCategories')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/store?offers=1')} className="hover:text-white cursor-pointer">
                  {t(language, 'navOffers')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/search')} className="hover:text-white cursor-pointer">
                  {t(language, 'searchAction')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/wishlist')} className="hover:text-white cursor-pointer">
                  {t(language, 'wishlistTitle')}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wider text-[#B9C0CA]">
              {t(language, 'footerCompany')}
            </p>
            <ul className="space-y-2 text-[#F5F5F2]/80">
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-white cursor-pointer">
                  {t(language, 'aboutTitle')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-white cursor-pointer">
                  {t(language, 'contactTitle')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/account')} className="hover:text-white cursor-pointer">
                  {t(language, 'accountTitle')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/orders')} className="hover:text-white cursor-pointer">
                  {t(language, 'myOrdersTitle')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/admin')} className="hover:text-white cursor-pointer">
                  {t(language, 'navAdmin')}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wider text-[#B9C0CA]">
              {t(language, 'footerHelp')}
            </p>
            <ul className="space-y-2 text-[#F5F5F2]/80">
              <li>
                <button type="button" onClick={() => navigate('/support')} className="hover:text-white cursor-pointer">
                  {t(language, 'supportTitle')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/faq')} className="hover:text-white cursor-pointer">
                  {t(language, 'faqTitle')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/delivery')} className="hover:text-white cursor-pointer">
                  {t(language, 'deliveryPageTitle')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/cart')} className="hover:text-white cursor-pointer">
                  {t(language, 'cartTitle')}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wider text-[#B9C0CA]">
              {t(language, 'footerLegal')}
            </p>
            <ul className="space-y-2 text-[#F5F5F2]/80">
              <li>
                <button type="button" onClick={() => navigate('/privacy')} className="hover:text-white cursor-pointer">
                  {t(language, 'privacyTitle')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/terms')} className="hover:text-white cursor-pointer">
                  {t(language, 'termsTitle')}
                </button>
              </li>
            </ul>

            {/* Language & Currency Switchers */}
            <div className="pt-4 space-y-2.5">
              <div className="flex items-center gap-1 p-1 bg-white/8 rounded-lg w-fit">
                {(['uz', 'ru', 'en'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md uppercase cursor-pointer transition-colors ${
                      language === lang
                        ? 'bg-[#F5F5F2] text-[#101114]'
                        : 'text-[#B9C0CA] hover:text-white'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 p-1 bg-white/8 rounded-lg w-fit">
                {(['UZS', 'USD', 'EUR'] as Currency[]).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setCurrency(curr)}
                    className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md cursor-pointer transition-colors ${
                      currency === curr
                        ? 'bg-[#F5F5F2] text-[#101114]'
                        : 'text-[#B9C0CA] hover:text-white'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Copyright & Payment Methods Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#B9C0CA]">
          <p>
            © {new Date().getFullYear()} NEXORA. {t(language, 'footerRights')}
          </p>
          <p className="font-mono tracking-wide text-[11px] text-[#B9C0CA]/80">
            UZCARD · HUMO · PAYME · CLICK · VISA · MASTERCARD
          </p>
        </div>
      </div>
    </footer>
  );
};
