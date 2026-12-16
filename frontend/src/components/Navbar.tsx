import React, { useState } from 'react';
import {
  Sparkles,
  Heart,
  Menu,
  X,
  Home,
  Building2,
  BarChart3,
  Sun,
  Moon,
  Map,
} from 'lucide-react';

export type AppPage = 'home' | 'properties' | 'analytics' | 'property';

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

/** Custom Geometric Asir Mountain Peaks SVG Logo — Luminous Saudi Green (Zero Black) */
export const QimamAsirLogoMark: React.FC<{ className?: string }> = ({
  className = 'h-10 w-12',
}) => (
  <svg
    viewBox="0 0 64 46"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M8 38L23 15L32 28L41 11L56 38"
      stroke="#0A8746"
      strokeWidth="3.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M17 38L32 18L47 38"
      stroke="#16A34A"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.88"
    />
    <path
      d="M14 40C24 35.5 40 35.5 50 40"
      stroke="#0A8746"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <circle cx="32" cy="30.5" r="2.3" fill="#0A8746" />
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

  return (
    <header
      className={`sticky top-0 z-[1100] border-b backdrop-blur-xl transition-colors ${
        darkMode
          ? 'border-emerald-950/80 bg-[#071813]/92 text-emerald-50'
          : 'border-[#E5EFEA]/90 bg-white/92 text-[#0F172A] shadow-[0_2px_18px_-10px_rgba(10,135,70,0.12)]'
      }`}
    >
      <div className="mx-auto flex h-[74px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand — Geometric Asir Peaks Logo + Typography matching reference */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 group shrink-0 text-right cursor-pointer"
        >
          <QimamAsirLogoMark className="h-10 w-12 shrink-0 transition-transform duration-300 group-hover:scale-105" />
          <div className="leading-tight">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-xl font-black tracking-tight text-[#0A8746] dark:text-emerald-400">
                قمم عسير
              </span>
              <span
                className={`font-display text-xs font-extrabold ${
                  darkMode ? 'text-emerald-200/80' : 'text-[#0F5132]'
                }`}
              >
                العقارية
              </span>
            </div>
            <span
              className={`text-[10px] font-bold block ${
                darkMode ? 'text-emerald-300/75' : 'text-slate-500'
              }`}
            >
              منصة التحليل المكاني ومؤشر العدل
            </span>
          </div>
        </button>

        {/* Center: Clean Airy Navigation Rail matching reference */}
        <nav className="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold transition-all cursor-pointer ${
              activePage === 'home'
                ? darkMode
                  ? 'bg-emerald-900/60 text-emerald-300 border-b-2 border-emerald-400'
                  : 'bg-[#EBF7F0] text-[#0A8746] border-b-2 border-[#0A8746]'
                : darkMode
                  ? 'text-emerald-100/75 hover:text-white hover:bg-emerald-950/60'
                  : 'text-slate-600 hover:text-[#0A8746] hover:bg-[#F4FAF7]'
            }`}
          >
            <Home className="h-4 w-4" />
            <span>الرئيسية</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('home', 'spatial-map')}
            className={`whitespace-nowrap inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold transition-all cursor-pointer ${
              darkMode
                ? 'text-emerald-100/75 hover:text-white hover:bg-emerald-950/60'
                : 'text-slate-600 hover:text-[#0A8746] hover:bg-[#F4FAF7]'
            }`}
          >
            <Map className="h-4 w-4" />
            <span>الخرائط</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('properties')}
            className={`whitespace-nowrap inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold transition-all cursor-pointer ${
              activePage === 'properties' || activePage === 'property'
                ? darkMode
                  ? 'bg-emerald-900/60 text-emerald-300 border-b-2 border-emerald-400'
                  : 'bg-[#EBF7F0] text-[#0A8746] border-b-2 border-[#0A8746]'
                : darkMode
                  ? 'text-emerald-100/75 hover:text-white hover:bg-emerald-950/60'
                  : 'text-slate-600 hover:text-[#0A8746] hover:bg-[#F4FAF7]'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>العقارات</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className={`whitespace-nowrap inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold transition-all cursor-pointer ${
              activePage === 'analytics'
                ? darkMode
                  ? 'bg-emerald-900/60 text-emerald-300 border-b-2 border-emerald-400'
                  : 'bg-[#EBF7F0] text-[#0A8746] border-b-2 border-[#0A8746]'
                : darkMode
                  ? 'text-emerald-100/75 hover:text-white hover:bg-emerald-950/60'
                  : 'text-slate-600 hover:text-[#0A8746] hover:bg-[#F4FAF7]'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>التحليلات والأسعار</span>
            {compareCount > 0 && (
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                  activePage === 'analytics'
                    ? 'bg-[#0A8746] text-white'
                    : 'bg-[#EBF7F0] text-[#0A8746] dark:bg-emerald-900 dark:text-emerald-200'
                }`}
              >
                {compareCount}
              </span>
            )}
          </button>
        </nav>

        {/* Actions — Crisp light pills + Saudi Green CTA + Sun/Moon Pill Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Favorites quick filter */}
          <button
            type="button"
            onClick={() => {
              onToggleFavoritesFilter();
              onNavigate('properties');
            }}
            title="المفضلة المحفوظة"
            className={`relative inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer shadow-2xs ${
              showFavoritesOnly
                ? 'border-rose-400 bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                : darkMode
                  ? 'border-emerald-900/80 bg-emerald-950/60 text-emerald-100 hover:border-emerald-700'
                  : 'border-[#DCEAE2] bg-white text-slate-700 hover:border-[#0A8746] hover:bg-[#EBF7F0]/70'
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

          {/* Primary Saudi-Green AI Advisor CTA */}
          <button
            type="button"
            onClick={onOpenAdvisor}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-gradient-to-l from-[#0A8746] to-[#159A55] px-4 sm:px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-[0_6px_18px_-6px_rgba(10,135,70,0.55)] transition-all hover:brightness-105 active:scale-[0.98] cursor-pointer"
          >
            <Sparkles className="h-4 w-4 stroke-[2.2]" />
            <span>المستشار الذكي</span>
          </button>

          {/* Sleek Sun/Moon Pill Toggle matching reference (Soft emerald-mint, zero black!) */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
            className={`relative inline-flex h-9 w-16 items-center justify-between rounded-full border p-1 transition-all cursor-pointer ${
              darkMode
                ? 'border-emerald-700 bg-emerald-900/80'
                : 'border-[#C6E8D5] bg-[#EBF7F0]'
            }`}
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all ${
                !darkMode
                  ? 'bg-gradient-to-br from-amber-300 to-amber-400 text-amber-950 shadow-sm'
                  : 'text-emerald-300/60'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
            </span>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all ${
                darkMode
                  ? 'bg-[#0A8746] text-white shadow-sm'
                  : 'text-[#0A8746]/70'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
            </span>
          </button>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`inline-flex md:hidden h-9 w-9 items-center justify-center rounded-full border ${
              darkMode
                ? 'border-emerald-900 bg-emerald-950 text-emerald-100'
                : 'border-[#DCEAE2] bg-white text-slate-700'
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
                ? 'bg-[#EBF7F0] text-[#0A8746] dark:bg-emerald-900 dark:text-emerald-100'
                : 'text-slate-700 dark:text-emerald-100'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Home className="h-4 w-4" />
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
              activePage === 'properties' || activePage === 'property'
                ? 'bg-[#EBF7F0] text-[#0A8746] dark:bg-emerald-900 dark:text-emerald-100'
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
                ? 'bg-[#EBF7F0] text-[#0A8746] dark:bg-emerald-900 dark:text-emerald-100'
                : 'text-slate-700 dark:text-emerald-100'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              التحليلات والأسعار
            </span>
            {compareCount > 0 && (
              <span className="rounded-full bg-[#0A8746] px-2 py-0.5 text-xs font-black text-white">
                {compareCount}
              </span>
            )}
          </button>
        </div>
      )}
    </header>
  );
};
