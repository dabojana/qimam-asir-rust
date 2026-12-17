import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Heart,
  Menu,
  X,
  Home,
  Sun,
  Moon,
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

/** Custom Geometric Asir Mountain Peaks SVG Logo — Rich Saudi Green (Zero Black) */
export const QimamAsirLogoMark: React.FC<{ className?: string }> = ({
  className = 'h-11 w-14',
}) => (
  <svg
    viewBox="0 0 68 46"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Outer twin peaks */}
    <path
      d="M7 37L23 14L33 27L43 9L61 37"
      stroke="#0A8746"
      strokeWidth="3.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Inner layered peak */}
    <path
      d="M17 37L34 17L51 37"
      stroke="#15803D"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Curved mountain base hill */}
    <path
      d="M11 39.5C23 34 45 34 57 39.5"
      stroke="#0A8746"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    {/* Accent peak star/dot */}
    <circle cx="34" cy="29.5" r="2.4" fill="#16A34A" />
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
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isOverlayHome = activePage === 'home' && !scrolled && !mobileOpen;

  return (
    <header
      className={`sticky top-0 z-[1100] transition-all duration-300 ${
        isOverlayHome
          ? 'bg-transparent border-b border-transparent'
          : darkMode
            ? 'border-b border-emerald-950/80 bg-[#071813]/92 text-emerald-50 backdrop-blur-xl shadow-sm'
            : 'border-b border-[#E5EFEA]/90 bg-white/94 text-[#0F172A] backdrop-blur-xl shadow-[0_4px_20px_-10px_rgba(10,135,70,0.12)]'
      }`}
    >
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Right: Exact Brand Lockup matching reference image */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 group shrink-0 text-right cursor-pointer"
        >
          <QimamAsirLogoMark className="h-11 w-14 shrink-0 transition-transform duration-300 group-hover:scale-105" />
          <div className="leading-tight">
            <div className="flex flex-col items-start">
              <span
                className={`font-display text-xl font-black tracking-tight leading-none ${
                  darkMode ? 'text-white' : 'text-[#0B5D32]'
                }`}
              >
                قمم عسير
              </span>
              <span
                className={`font-display text-sm font-extrabold leading-tight mt-0.5 ${
                  darkMode ? 'text-emerald-300' : 'text-[#0A8746]'
                }`}
              >
                العقارية
              </span>
            </div>
            <span
              className={`text-[10px] font-bold block mt-0.5 ${
                darkMode ? 'text-emerald-200/75' : 'text-[#335C47]'
              }`}
            >
              منصة التحليل المكاني ومؤشر العدل
            </span>
          </div>
        </button>

        {/* Center: Clean Airy Minimal Text Links matching reference image */}
        <nav className="hidden lg:flex items-center gap-6 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap inline-flex items-center gap-1.5 pb-1.5 pt-1 text-sm font-extrabold transition-all cursor-pointer ${
              activePage === 'home'
                ? darkMode
                  ? 'text-emerald-300 border-b-[2.5px] border-emerald-400'
                  : 'text-[#0B5D32] border-b-[2.5px] border-[#0A8746]'
                : darkMode
                  ? 'text-emerald-100/80 hover:text-white'
                  : 'text-[#1E3A2B] hover:text-[#0A8746]'
            }`}
          >
            <Home className="h-4 w-4 text-[#0A8746] dark:text-emerald-400" />
            <span>الرئيسية</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('properties')}
            className={`whitespace-nowrap pb-1.5 pt-1 text-sm font-extrabold transition-all cursor-pointer ${
              activePage === 'properties' || activePage === 'property'
                ? darkMode
                  ? 'text-emerald-300 border-b-[2.5px] border-emerald-400'
                  : 'text-[#0B5D32] border-b-[2.5px] border-[#0A8746]'
                : darkMode
                  ? 'text-emerald-100/80 hover:text-white'
                  : 'text-[#1E3A2B] hover:text-[#0A8746]'
            }`}
          >
            العقارات
          </button>

          <button
            type="button"
            onClick={() => onNavigate('home', 'spatial-map')}
            className={`whitespace-nowrap pb-1.5 pt-1 text-sm font-extrabold transition-all cursor-pointer ${
              darkMode
                ? 'text-emerald-100/80 hover:text-white'
                : 'text-[#1E3A2B] hover:text-[#0A8746]'
            }`}
          >
            الخرائط
          </button>

          <button
            type="button"
            onClick={() => onNavigate('invest')}
            className={`whitespace-nowrap pb-1.5 pt-1 text-sm font-extrabold transition-all cursor-pointer ${
              activePage === 'invest'
                ? darkMode
                  ? 'text-emerald-300 border-b-[2.5px] border-emerald-400'
                  : 'text-[#0B5D32] border-b-[2.5px] border-[#0A8746]'
                : darkMode
                  ? 'text-emerald-100/80 hover:text-white'
                  : 'text-[#1E3A2B] hover:text-[#0A8746]'
            }`}
          >
            الاستثمار والنطاقات
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analytics', 'moj-indicator')}
            className={`whitespace-nowrap inline-flex items-center gap-1.5 pb-1.5 pt-1 text-sm font-extrabold transition-all cursor-pointer ${
              activePage === 'analytics'
                ? darkMode
                  ? 'text-emerald-300 border-b-[2.5px] border-emerald-400'
                  : 'text-[#0B5D32] border-b-[2.5px] border-[#0A8746]'
                : darkMode
                  ? 'text-emerald-100/80 hover:text-white'
                  : 'text-[#1E3A2B] hover:text-[#0A8746]'
            }`}
          >
            <span>التحليلات</span>
            {compareCount > 0 && (
              <span className="tabular-nums rounded-full bg-[#0A8746] px-1.5 py-0.5 text-[10px] font-black leading-none text-white">
                {compareCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analytics', 'smart-tools')}
            className={`whitespace-nowrap pb-1.5 pt-1 text-sm font-extrabold transition-all cursor-pointer ${
              darkMode
                ? 'text-emerald-100/80 hover:text-white'
                : 'text-[#1E3A2B] hover:text-[#0A8746]'
            }`}
          >
            الأسعار والحاسبات
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analytics', 'compare')}
            className={`whitespace-nowrap pb-1.5 pt-1 text-sm font-extrabold transition-all cursor-pointer ${
              darkMode
                ? 'text-emerald-100/80 hover:text-white'
                : 'text-[#1E3A2B] hover:text-[#0A8746]'
            }`}
          >
            المقارنة الذكية
          </button>
        </nav>

        {/* Left: Crisp Frosted White Pill Actions + Sun/Moon Toggle matching reference */}
        <div className="flex items-center gap-2 shrink-0">
          {/* AI Advisor Frosted White Pill */}
          <button
            type="button"
            onClick={onOpenAdvisor}
            className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              darkMode
                ? 'border-emerald-700/80 bg-[#0B221B]/90 text-emerald-200 hover:bg-[#0A8746] hover:text-white'
                : 'border-white/90 bg-white/92 text-[#0B5D32] shadow-[0_4px_14px_-4px_rgba(15,23,42,0.12)] backdrop-blur-md hover:border-[#0A8746] hover:bg-[#0A8746] hover:text-white'
            }`}
          >
            <Sparkles className="h-4 w-4 text-[#0A8746] group-hover:text-white" />
            <span>المستشار الذكي</span>
          </button>

          {/* Favorites Frosted White Pill */}
          <button
            type="button"
            onClick={() => {
              onToggleFavoritesFilter();
              onNavigate('properties');
            }}
            title="المفضلة المحفوظة"
            className={`relative inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              showFavoritesOnly
                ? 'border-rose-400 bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                : darkMode
                  ? 'border-emerald-800 bg-[#0B221B]/90 text-emerald-100 hover:border-emerald-600'
                  : 'border-white/90 bg-white/92 text-[#1E3A2B] shadow-[0_4px_14px_-4px_rgba(15,23,42,0.12)] backdrop-blur-md hover:border-[#0A8746]'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${
                showFavoritesOnly || favoritesCount > 0 ? 'fill-rose-500 text-rose-500' : 'text-[#0A8746]'
              }`}
            />
            <span className="hidden sm:inline whitespace-nowrap">المفضلة</span>
            {favoritesCount > 0 && (
              <span className="tabular-nums rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none text-white">
                {favoritesCount}
              </span>
            )}
          </button>

          {/* Sleek Sun/Moon Pill Toggle (Rich Emerald-Green, ZERO black!) */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
            className={`relative inline-flex h-9 w-[62px] items-center justify-between rounded-full border p-1 transition-all cursor-pointer shadow-sm ${
              darkMode
                ? 'border-emerald-600 bg-emerald-800/90'
                : 'border-[#BFE4CF] bg-[#0F7A43]/90'
            }`}
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all ${
                !darkMode
                  ? 'bg-gradient-to-br from-amber-300 to-amber-400 text-amber-950 shadow'
                  : 'text-emerald-200/70'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
            </span>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all ${
                darkMode
                  ? 'bg-white text-[#0A8746] shadow'
                  : 'text-emerald-100/85'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
            </span>
          </button>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-full border ${
              darkMode
                ? 'border-emerald-800 bg-[#0B221B] text-emerald-100'
                : 'border-white/90 bg-white/92 text-[#0B5D32] shadow-sm'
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
          className={`lg:hidden border-t px-4 py-3 space-y-2 ${
            darkMode ? 'border-emerald-900 bg-[#071813]' : 'border-emerald-100 bg-white/98 backdrop-blur-xl'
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
            <span>الرئيسية والخرائط</span>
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
            <span>العقارات الموثقة</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('invest');
            }}
            className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-extrabold ${
              activePage === 'invest'
                ? 'bg-[#EBF7F0] text-[#0A8746] dark:bg-emerald-900 dark:text-emerald-100'
                : 'text-slate-700 dark:text-emerald-100'
            }`}
          >
            <span>الاستثمار ودليل النطاقات (#585)</span>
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
            <span>التحليلات والأسعار</span>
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
