import React, { useState } from 'react';
import {
  Sparkles,
  Heart,
  Menu,
  X,
  Mountain,
  Map,
  Building2,
  BarChart3,
  Sun,
  Moon,
} from 'lucide-react';

export type AppPage = 'home' | 'properties' | 'analytics';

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

  return (
    <header
      className={`sticky top-0 z-[1100] border-b backdrop-blur-2xl transition-colors ${
        darkMode
          ? 'border-emerald-950/80 bg-[#071813]/90 text-emerald-50'
          : 'border-emerald-950/[0.07] bg-white/88 text-[#0A1F18] shadow-[0_4px_24px_-12px_rgba(6,78,59,0.08)]'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-3 group shrink-0 text-right cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 via-emerald-400 to-green-500 text-emerald-950 shadow-md shadow-emerald-400/30 ring-1 ring-inset ring-white/50 transition-transform duration-300 group-hover:scale-105">
            <Mountain className="h-5 w-5 stroke-[2.4]" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-black tracking-tight block">
              قمم عسير
            </span>
            <span
              className={`text-[10px] font-bold block ${
                darkMode ? 'text-emerald-300/75' : 'text-emerald-700/80'
              }`}
            >
              منصة الذكاء العقاري المكاني
            </span>
          </div>
        </button>

        {/* Center: 3-Page Dedicated Navigation Rail */}
        <nav className="hidden md:flex items-center gap-2 shrink-0">
          <div
            className={`flex items-center gap-1 rounded-full border p-1 ${
              darkMode
                ? 'border-emerald-900/70 bg-emerald-950/60'
                : 'border-emerald-200/80 bg-emerald-50/70'
            }`}
          >
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-extrabold transition-all cursor-pointer ${
                activePage === 'home'
                  ? 'bg-gradient-to-l from-emerald-400 to-green-400 text-emerald-950 shadow-sm shadow-emerald-400/35'
                  : darkMode
                    ? 'text-emerald-100/75 hover:text-white'
                    : 'text-slate-600 hover:text-emerald-900'
              }`}
            >
              <Map className="h-4 w-4" />
              <span>الرئيسية والخريطة</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('properties')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-extrabold transition-all cursor-pointer ${
                activePage === 'properties'
                  ? 'bg-gradient-to-l from-emerald-400 to-green-400 text-emerald-950 shadow-sm shadow-emerald-400/35'
                  : darkMode
                    ? 'text-emerald-100/75 hover:text-white'
                    : 'text-slate-600 hover:text-emerald-900'
              }`}
            >
              <Building2 className="h-4 w-4" />
              <span>العقارات</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-extrabold transition-all cursor-pointer ${
                activePage === 'analytics'
                  ? 'bg-gradient-to-l from-emerald-400 to-green-400 text-emerald-950 shadow-sm shadow-emerald-400/35'
                  : darkMode
                    ? 'text-emerald-100/75 hover:text-white'
                    : 'text-slate-600 hover:text-emerald-900'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>التحليل والصفقات</span>
              {compareCount > 0 && (
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                    activePage === 'analytics'
                      ? 'bg-[#07261D] text-emerald-300'
                      : 'bg-emerald-200/90 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-200'
                  }`}
                >
                  {compareCount}
                </span>
              )}
            </button>
          </div>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Favorites quick filter */}
          <button
            type="button"
            onClick={() => {
              onToggleFavoritesFilter();
              onNavigate('properties');
            }}
            title="المفضلة المحفوظة"
            className={`relative inline-flex items-center gap-1.5 rounded-full border px-3 sm:px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
              showFavoritesOnly
                ? 'border-rose-400 bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                : darkMode
                  ? 'border-emerald-900/80 bg-emerald-950/60 text-emerald-100 hover:border-emerald-700'
                  : 'border-emerald-950/[0.08] bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${
                showFavoritesOnly || favoritesCount > 0 ? 'fill-rose-500 text-rose-500' : ''
              }`}
            />
            <span className="hidden sm:inline whitespace-nowrap">المفضلة</span>
            {favoritesCount > 0 && (
              <span className="tabular-nums rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none text-white">
                {favoritesCount}
              </span>
            )}
          </button>

          {/* Dark/Light toggle */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all cursor-pointer ${
              darkMode
                ? 'border-emerald-900/80 bg-emerald-950/60 text-amber-300 hover:border-emerald-700'
                : 'border-emerald-950/[0.08] bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/60'
            }`}
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Primary Light-Green AI Advisor CTA */}
          <button
            type="button"
            onClick={onOpenAdvisor}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-gradient-to-l from-emerald-400 via-green-400 to-emerald-300 px-3 sm:px-5 py-2 text-xs sm:text-sm font-extrabold text-emerald-950 shadow-[0_8px_22px_-6px_rgba(52,211,153,0.65)] ring-1 ring-inset ring-white/50 transition-all hover:brightness-105 hover:shadow-[0_12px_28px_-6px_rgba(52,211,153,0.8)] active:scale-[0.98] cursor-pointer"
          >
            <Sparkles className="h-4 w-4 stroke-[2.3]" />
            <span>المستشار الذكي</span>
          </button>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`inline-flex md:hidden h-9 w-9 items-center justify-center rounded-full border ${
              darkMode
                ? 'border-emerald-900 bg-emerald-950 text-emerald-100'
                : 'border-emerald-950/10 bg-white text-slate-700'
            }`}
            aria-label="القائمة"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className={`md:hidden border-t px-4 py-3 space-y-2 ${
            darkMode ? 'border-emerald-900 bg-[#071813]' : 'border-emerald-100 bg-white'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('home');
            }}
            className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-extrabold ${
              activePage === 'home'
                ? 'bg-emerald-100 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100'
                : 'text-slate-700 dark:text-emerald-100'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Map className="h-4 w-4" />
              الرئيسية والخريطة
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('properties');
            }}
            className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-extrabold ${
              activePage === 'properties'
                ? 'bg-emerald-100 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100'
                : 'text-slate-700 dark:text-emerald-100'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              صفحة العقارات
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('analytics');
            }}
            className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-extrabold ${
              activePage === 'analytics'
                ? 'bg-emerald-100 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100'
                : 'text-slate-700 dark:text-emerald-100'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              صفحة التحليل والصفقات
            </span>
            {compareCount > 0 && (
              <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-xs font-black text-emerald-950">
                {compareCount}
              </span>
            )}
          </button>
        </div>
      )}
    </header>
  );
};
