import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Heart,
  Menu,
  X,
  Sun,
  Moon,
  Bell,
  UserCheck,
} from 'lucide-react';

export type AppPage = 'home' | 'properties' | 'analytics' | 'property' | 'invest';

interface NavbarProps {
  activePage: AppPage;
  onNavigate: (page: AppPage, sectionId?: string) => void;
  compareCount: number;
  favoritesCount: number;
  onOpenAdvisor: () => void;
  showFavoritesOnly: boolean;
  onToggleFavoritesFilter: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

/** Custom Brushed Champagne-Gold & Asir Emerald Double-Peak Crest (Zero Black) */
export const QimamAsirLogoMark: React.FC<{ className?: string }> = ({
  className = 'h-9 w-11',
}) => (
  <svg
    viewBox="0 0 64 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="asirGoldCrest" x1="8" y1="8" x2="56" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#DFBC7B" />
        <stop offset="52%" stopColor="#C1974F" />
        <stop offset="100%" stopColor="#9A7231" />
      </linearGradient>
    </defs>
    {/* Twin Mountain Peaks */}
    <path
      d="M7 35L22 13L31.5 25.5L42 9L57 35"
      stroke="url(#asirGoldCrest)"
      strokeWidth="3.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Inner Architectural Ridge */}
    <path
      d="M17 35L32 17L47 35"
      stroke="#0D7A49"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Subtle Crest Spark */}
    <circle cx="32" cy="28.5" r="2.2" fill="#C89F58" />
    {/* Graceful Horizon Arc */}
    <path
      d="M11 38.5C22.5 33.8 41.5 33.8 53 38.5"
      stroke="url(#asirGoldCrest)"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigate,
  compareCount,
  favoritesCount,
  onOpenAdvisor,
  showFavoritesOnly,
  onToggleFavoritesFilter,
  darkMode,
  onToggleDarkMode,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: Array<{
    id: string;
    label: string;
    isActive: boolean;
    badge?: number;
    onClick: () => void;
  }> = [
    {
      id: 'home',
      label: 'الرئيسية',
      isActive: activePage === 'home',
      onClick: () => onNavigate('home'),
    },
    {
      id: 'properties',
      label: 'العقارات',
      isActive: activePage === 'properties' || activePage === 'property',
      onClick: () => onNavigate('properties'),
    },
    {
      id: 'map',
      label: 'الخريطة',
      isActive: false,
      onClick: () => onNavigate('home', 'spatial-map'),
    },
    {
      id: 'invest',
      label: 'الاستثمار والنطاقات',
      isActive: activePage === 'invest',
      onClick: () => onNavigate('invest'),
    },
    {
      id: 'analytics',
      label: 'التحليلات',
      isActive: activePage === 'analytics',
      badge: compareCount > 0 ? compareCount : undefined,
      onClick: () => onNavigate('analytics', 'moj-indicator'),
    },
    {
      id: 'advisor',
      label: 'المستشار الذكي',
      isActive: false,
      onClick: onOpenAdvisor,
    },
  ];

  return (
    <header className="sticky top-0 z-[1100] px-3 pt-3 sm:px-6 pointer-events-none">
      <div
        className={`pointer-events-auto mx-auto flex h-[62px] max-w-[1220px] items-center justify-between gap-3 rounded-full px-4 sm:px-6 transition-all duration-300 asir-glass-capsule ${
          scrolled
            ? darkMode
              ? 'shadow-[0_18px_44px_-12px_rgba(0,0,0,0.65)] ring-1 ring-[#C8A262]/35'
              : 'bg-white/95 shadow-[0_18px_44px_-12px_rgba(10,59,40,0.24)] ring-1 ring-[#D4B886]/55'
            : ''
        }`}
      >
        {/* Right: Brushed Gold Mountain Crest + Brand Title */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 group shrink-0 text-right cursor-pointer"
        >
          <QimamAsirLogoMark className="h-9 w-11 shrink-0 transition-transform duration-300 group-hover:scale-105" />
          <div className="leading-tight">
            <span
              className={`font-display text-[15px] sm:text-base font-black tracking-tight block leading-none ${
                darkMode ? 'text-white' : 'text-[#0A4D33]'
              }`}
            >
              قمم عسير العقارية
            </span>
            <span
              className={`text-[10px] font-bold block mt-1 ${
                darkMode ? 'text-[#DFC48F]/85' : 'text-[#4E695C]'
              }`}
            >
              منصة التحليل المكاني ومؤشر العدل
            </span>
          </div>
        </button>

        {/* Center: Clean Airy RTL Navigation Links with Active Glowing Dot */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-6 shrink-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`relative whitespace-nowrap inline-flex items-center gap-1.5 py-1.5 text-[13.5px] transition-all cursor-pointer ${
                item.isActive
                  ? darkMode
                    ? 'font-black text-[#F0D59E]'
                    : 'font-black text-[#0A5B39]'
                  : darkMode
                    ? 'font-bold text-emerald-100/80 hover:text-white'
                    : 'font-bold text-[#2D473B] hover:text-[#0A7A49]'
              }`}
            >
              {item.id === 'advisor' && (
                <Sparkles className="h-3.5 w-3.5 text-[#0A8746] dark:text-[#DFBC7B]" />
              )}
              <span>{item.label}</span>
              {item.badge && (
                <span className="tabular-nums rounded-full bg-[#0A7A49] px-1.5 py-0.5 text-[10px] font-black leading-none text-white">
                  {item.badge}
                </span>
              )}
              {item.isActive && (
                <span
                  className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#C8A262] shadow-[0_0_8px_rgba(200,162,98,0.9)]"
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Left: Compact Utility Controls (Theme Switch, Live MOJ Bell, Favorites/Account Glass Pill) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Sleek Frosted Sun/Moon Toggle Pill (Zero Black!) */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
            className={`relative inline-flex h-8 w-[54px] items-center justify-between rounded-full border p-0.5 transition-all cursor-pointer ${
              darkMode
                ? 'border-[#C8A262]/45 bg-[#0D3526]'
                : 'border-[#D9C7A3]/80 bg-white/80 shadow-xs'
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full transition-all ${
                !darkMode
                  ? 'bg-gradient-to-br from-[#F3D28B] to-[#C89B4D] text-white shadow-xs'
                  : 'text-emerald-200/60'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
            </span>
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full transition-all ${
                darkMode
                  ? 'bg-[#0A8746] text-white shadow-xs'
                  : 'text-[#5C7267]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
            </span>
          </button>

          {/* Live MOJ Deals Notification Bell */}
          <button
            type="button"
            onClick={() => onNavigate('analytics', 'moj-indicator')}
            title="تنبيهات صفقات وزارة العدل الحية"
            className={`relative hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full border transition-all cursor-pointer ${
              darkMode
                ? 'border-emerald-800/80 bg-[#0B281E]/90 text-emerald-100 hover:border-[#C8A262]'
                : 'border-[#E0D3B8]/80 bg-white/85 text-[#2D473B] hover:border-[#0A8746] hover:text-[#0A8746]'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#0B281E]" />
          </button>

          {/* Frosted Glass Favorites / Portfolio Pill matching Left Pill Silhouette */}
          <button
            type="button"
            onClick={() => {
              if (favoritesCount > 0) {
                onToggleFavoritesFilter();
                onNavigate('properties');
              } else {
                onOpenAdvisor();
              }
            }}
            title={favoritesCount > 0 ? 'عرض العقارات المحفوظة في المفضلة' : 'بدء الاستشارة الذكية'}
            className={`inline-flex items-center gap-2 rounded-full border py-1 pr-3 pl-1.5 text-xs font-extrabold transition-all cursor-pointer ${
              showFavoritesOnly
                ? 'border-rose-400 bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                : darkMode
                  ? 'border-[#C8A262]/45 bg-[#0D3324]/90 text-emerald-50 hover:bg-[#0A7A49]'
                  : 'border-[#DFCBA2]/90 bg-white/92 text-[#0A4D33] shadow-xs hover:border-[#0A8746] hover:bg-[#EBF7F0]'
            }`}
          >
            <span className="whitespace-nowrap">
              {favoritesCount > 0 ? `المفضلة (${favoritesCount})` : 'استشارة'}
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#0A8746] to-[#0D5D3B] text-white shadow-xs">
              {favoritesCount > 0 ? (
                <Heart className="h-3.5 w-3.5 fill-white text-white" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-full border cursor-pointer ${
              darkMode
                ? 'border-emerald-800 bg-[#0B221B] text-emerald-100'
                : 'border-[#DFCBA2] bg-white/95 text-[#0A4D33]'
            }`}
            aria-label="القائمة"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Card */}
      {mobileOpen && (
        <div
          className={`pointer-events-auto lg:hidden mx-auto mt-2 max-w-[1220px] rounded-3xl border p-3 space-y-1.5 shadow-2xl backdrop-blur-2xl ${
            darkMode
              ? 'border-emerald-900 bg-[#071D15]/96 text-emerald-50'
              : 'border-[#DFCBA2]/70 bg-white/96 text-[#0F241B]'
          }`}
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                item.onClick();
              }}
              className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-extrabold transition-colors cursor-pointer ${
                item.isActive
                  ? 'bg-[#EBF7F0] text-[#0A7A49] dark:bg-emerald-900/70 dark:text-[#F0D59E]'
                  : 'hover:bg-[#F4FAF7] dark:hover:bg-emerald-950/60'
              }`}
            >
              <span>{item.label}</span>
              {item.badge && (
                <span className="rounded-full bg-[#0A8746] px-2 py-0.5 text-xs font-black text-white">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
