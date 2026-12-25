import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { t } from '../shared/i18n.ts';

type ShowcaseTab = 'featured' | 'new' | 'best' | 'offers' | 'recommended';

const HERO_IMAGE = '/src/assets/images/hero_nexora_flagship_1798205708390.jpg';

export const HomePage: React.FC = () => {
  const {
    categories,
    products,
    brands,
    language,
    setLanguage,
    currency,
    setCurrency,
    navigate,
    setSearchOpen,
  } = useStore();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('featured');

  const showcasedProducts = useMemo(() => {
    switch (activeTab) {
      case 'new':
        return products.filter((p) => p.isNewArrival).slice(0, 6);
      case 'best':
        return products.filter((p) => p.isBestSeller).slice(0, 6);
      case 'offers':
        return products.filter((p) => p.isSpecialOffer || p.discountPercent > 0).slice(0, 6);
      case 'recommended':
        return products.filter((p) => p.recommended).slice(0, 6);
      case 'featured':
      default:
        return products.filter((p) => p.featured).slice(0, 6);
    }
  }, [activeTab, products]);

  const tabs: { id: ShowcaseTab; label: string }[] = [
    { id: 'featured', label: t(language, 'tabFeatured') },
    { id: 'new', label: t(language, 'tabNew') },
    { id: 'best', label: t(language, 'tabBest') },
    { id: 'offers', label: t(language, 'tabOffers') },
    { id: 'recommended', label: t(language, 'tabRecommended') },
  ];

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* 1. Flagship Hero Showcase */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-6">
        <div className="relative rounded-3xl overflow-hidden bg-[#101114] text-[#F5F5F2] border border-[#101114]/15">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[520px] lg:min-h-[580px]">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-between gap-10 relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-mono tracking-[0.14em] text-[#B9C0CA]">
                  {t(language, 'slogan')}
                </p>
                {/* Quick Language & Currency bar tucked subtly inside hero utility row */}
                <div className="flex items-center gap-2 text-xs">
                  <div className="flex items-center gap-0.5 bg-white/8 p-0.5 rounded-md">
                    {(['uz', 'ru', 'en'] as const).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setLanguage(l)}
                        className={`px-2 py-0.5 rounded text-[11px] uppercase cursor-pointer transition-colors ${
                          language === l
                            ? 'bg-[#F5F5F2] text-[#101114] font-semibold'
                            : 'text-[#B9C0CA] hover:text-white'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-0.5 bg-white/8 p-0.5 rounded-md">
                    {(['UZS', 'USD', 'EUR'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCurrency(c)}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer transition-colors ${
                          currency === c
                            ? 'bg-[#F5F5F2] text-[#101114] font-semibold'
                            : 'text-[#B9C0CA] hover:text-white'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-5 max-w-xl">
                <h1 className="font-display text-[clamp(2.2rem,4vw,3.6rem)] font-bold leading-[1.08] tracking-[-0.025em] text-[#F5F5F2]">
                  {t(language, 'heroTitle')}
                </h1>
                <p className="text-sm sm:text-base text-[#B9C0CA] leading-relaxed max-w-lg">
                  {t(language, 'heroSubtitle')}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/store')}
                    className="h-12 px-7 rounded-xl bg-[#F5F5F2] text-[#101114] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#B9C0CA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t(language, 'heroCtaPrimary')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/categories')}
                    className="h-12 px-6 rounded-xl border border-white/20 text-[#F5F5F2] text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t(language, 'heroCtaSecondary')}
                  </button>
                </div>

                {/* Inline Uzum-grade convenience search trigger */}
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="w-full max-w-md h-11 px-4 rounded-xl bg-white/8 border border-white/12 text-left text-xs text-[#B9C0CA] flex items-center justify-between hover:border-white/25 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Search className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t(language, 'searchPlaceholder')}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#B9C0CA]/70 shrink-0 ml-2">
                    ⌘K
                  </span>
                </button>
              </div>
            </div>

            {/* Right Studio Photography Column */}
            <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-full bg-[#101114]">
              <img
                src={HERO_IMAGE}
                alt="NEXORA flagship titanium smartphone and pro laptop"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#101114] via-[#101114]/25 to-transparent" />
            </div>
          </div>
        </div>

        {/* 4-Column Storefront Proof Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
          {[
            {
              num: '01',
              title: t(language, 'trustWarrantyTitle'),
              desc: t(language, 'trustWarrantyDesc'),
            },
            {
              num: '02',
              title: t(language, 'trustDeliveryTitle'),
              desc: t(language, 'trustDeliveryDesc'),
            },
            {
              num: '03',
              title: t(language, 'trustAuthTitle'),
              desc: t(language, 'trustAuthDesc'),
            },
            {
              num: '04',
              title: t(language, 'trustSupportTitle'),
              desc: t(language, 'trustSupportDesc'),
            },
          ].map((item) => (
            <div
              key={item.num}
              className="p-6 bg-white rounded-2xl border border-[#101114]/8 space-y-2"
            >
              <p className="font-mono text-xs text-[#555961]">{item.num}</p>
              <h2 className="font-display text-sm font-semibold text-[#101114]">
                {item.title}
              </h2>
              <p className="text-xs text-[#555961] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Unified Curated Collections (Featured / New / Best / Special Offers / Recommended) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#101114]">
              {tabs.find((tab) => tab.id === activeTab)?.label}
            </h2>
            <p className="text-sm text-[#555961]">
              {t(language, 'brandShowcaseSub')}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#E9E9E4] rounded-xl overflow-x-auto max-w-full">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-[#101114] shadow-xs font-semibold'
                    : 'text-[#555961] hover:text-[#101114]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {showcasedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => navigate('/store')}
            className="h-11 px-7 rounded-xl border border-[#101114]/20 text-sm font-medium text-[#101114] hover:bg-[#101114] hover:text-[#F5F5F2] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{t(language, 'viewAll')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 3. Popular Categories (All 11 Hardware Categories) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#101114]">
              {t(language, 'popularCategories')}
            </h2>
            <p className="text-sm text-[#555961]">
              11 {t(language, 'navCategories').toLowerCase()}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-sm font-medium text-[#101114] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>{t(language, 'allCategories')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const catProducts = products.filter((p) => p.categorySlug === cat.slug);
            const coverImage = catProducts.find((p) => p.images[0])?.images[0];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="group bg-white rounded-2xl border border-[#101114]/8 overflow-hidden text-left flex flex-col hover:border-[#101114]/25 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <ProductVisual
                    src={coverImage}
                    alt={cat.name[language]}
                    visualType={cat.visualType}
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-semibold text-[#101114] truncate">
                      {cat.name[language]}
                    </h3>
                    <p className="text-xs font-mono text-[#555961] tabular-nums mt-0.5">
                      {catProducts.length} {t(language, 'productsCount')}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#555961] group-hover:text-[#101114] group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Brand Showcase & NEXORA Single-Vendor Standard */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="bg-white rounded-3xl border border-[#101114]/8 p-8 sm:p-12 lg:p-16 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="font-mono text-xs text-[#555961] tracking-[0.12em]">
                {t(language, 'standardTitle')}
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#101114]">
                {t(language, 'brandShowcaseTitle')}
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm text-[#555961] leading-relaxed">
              {t(language, 'standardDesc')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {brands.map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => navigate(`/search?brand=${encodeURIComponent(brand)}`)}
                className="h-16 px-4 rounded-xl bg-[#F5F5F2] border border-[#101114]/6 font-display text-base font-semibold tracking-wide text-[#101114] hover:bg-[#101114] hover:text-[#F5F5F2] transition-colors cursor-pointer"
              >
                {brand}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
