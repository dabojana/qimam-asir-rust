import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Sparkles,
  Star,
  Home,
  Handshake,
  TrendingUp,
  ArrowLeft,
  ChevronDown,
} from 'lucide-react';
import {
  ASIR_CITIES,
  CityId,
  PROPERTIES,
  PROPERTY_TYPES,
  PropertyItem,
  PropertyType,
} from '../data/asirData';
import { formatShortPrice } from '../utils/spatialUtils';

export interface AsirHeroContentProps {
  selectedCity: CityId;
  onSelectCity: (city: CityId) => void;
  selectedType: PropertyType | 'all';
  onSelectType: (type: PropertyType | 'all') => void;
  filteredCount: number;
  onFocusProperty: (id: string) => void;
  onOpenProperty: (prop: PropertyItem) => void;
  onOpenAdvisor: (prefill?: string) => void;
  onJumpToMap: () => void;
  darkMode: boolean;
}

export const AsirHeroContent: React.FC<AsirHeroContentProps> = ({
  selectedCity,
  onSelectCity,
  selectedType,
  onSelectType,
  filteredCount,
  onFocusProperty,
  onOpenProperty,
  onOpenAdvisor,
  onJumpToMap,
  darkMode,
}) => {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [cityMenuOpen, setCityMenuOpen] = useState(false);

  const selectedCityLabel = useMemo(() => {
    if (selectedCity === 'all') return 'كل مدن عسير';
    return ASIR_CITIES.find((c) => c.id === selectedCity)?.name ?? 'كل مدن عسير';
  }, [selectedCity]);

  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) return { cities: ASIR_CITIES, properties: [] as PropertyItem[] };
    const cities = ASIR_CITIES.filter((c) => c.name.includes(q) || c.tagline.includes(q));
    const properties = PROPERTIES.filter(
      (p) =>
        p.title.includes(q) ||
        p.cityName.includes(q) ||
        p.district.includes(q) ||
        p.type.includes(q)
    ).slice(0, 4);
    return { cities, properties };
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      if (matches.cities.length > 0) {
        onSelectCity(matches.cities[0].id);
        const firstInCity = PROPERTIES.find((p) => p.cityId === matches.cities[0].id);
        if (firstInCity) onFocusProperty(firstInCity.id);
      } else if (matches.properties.length > 0) {
        onSelectCity(matches.properties[0].cityId);
        onFocusProperty(matches.properties[0].id);
      } else {
        // Question or complex natural-language query -> route directly to AI Advisor!
        setFocused(false);
        onOpenAdvisor(q);
        return;
      }
    }
    setFocused(false);
    onJumpToMap();
  };

  return (
    <div className="relative z-20 mx-auto max-w-[1040px] px-4 pt-[88px] sm:pt-[98px] pb-5 sm:pb-6 text-center">
      {/* Centered Luxury 2-Line Display Headline matching Gemini Mockup */}
      <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-black tracking-tight leading-[1.14] text-white drop-shadow-[0_6px_26px_rgba(6,28,19,0.58)]">
        <span className="block">اكتشف عقارك</span>
        <span className="block mt-0.5">
          <span className="text-white">و</span>
          <span className="asir-gold-text">استثمر في عسير</span>
        </span>
      </h1>

      <p className="mx-auto mt-2.5 max-w-2xl text-sm sm:text-base font-bold text-[#F3F7F4]/95 drop-shadow-[0_2px_12px_rgba(6,28,19,0.72)]">
        منصة التحليل المكاني الذكي ومؤشر الصفقات العقارية الواعدة
      </p>

      {/* Floating Frosted-Glass AI Command Search Capsule */}
      <div className="relative mx-auto mt-5 w-full max-w-[760px]">
        <form
          onSubmit={handleSubmit}
          className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-0 rounded-[28px] sm:rounded-full p-2 sm:p-1.5 transition-all ring-4 ring-emerald-300/20 ${
            darkMode
              ? 'border border-[#C8A262]/45 bg-[#09241A]/90 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.65)] backdrop-blur-2xl'
              : 'border border-[#DFC99B]/80 bg-[#FBF9F4]/92 shadow-[0_22px_50px_-14px_rgba(7,39,26,0.48)] backdrop-blur-2xl focus-within:border-[#0A8746]'
          }`}
        >
          {/* Right Input Area with Glowing Emerald 4-Point AI Sparkle */}
          <div className="flex flex-1 items-center gap-2.5 pr-3 pl-2">
            <button
              type="button"
              onClick={() => onOpenAdvisor(query.trim() || undefined)}
              title="اسأل المستشار الذكي مباشرة"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/12 text-[#0A8746] hover:bg-[#0A8746] hover:text-white transition-all cursor-pointer dark:text-emerald-300"
            >
              <Sparkles className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={query}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 180)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اسأل المستشار الذكي أو ابحث عن حي، فيلا، أرض..."
              className={`w-full bg-transparent py-2 text-xs sm:text-sm font-bold outline-none ${
                darkMode
                  ? 'text-white placeholder:text-emerald-200/60'
                  : 'text-[#0F241B] placeholder:text-[#5B7066]'
              }`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="rounded-full px-1.5 py-0.5 text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Subtle Vertical Divider + Custom Luxury City Selector Popover */}
          <div
            className={`relative flex items-center sm:border-r px-3 py-1 sm:py-0 ${
              darkMode ? 'border-emerald-800/80' : 'border-[#D5E2DA]'
            }`}
          >
            <button
              type="button"
              onClick={() => setCityMenuOpen((v) => !v)}
              onBlur={() => setTimeout(() => setCityMenuOpen(false), 160)}
              className={`flex w-full sm:w-auto items-center justify-between gap-2 py-1.5 px-1 text-xs sm:text-[13px] font-extrabold outline-none cursor-pointer transition-colors ${
                darkMode
                  ? 'text-emerald-100 hover:text-white'
                  : 'text-[#18382B] hover:text-[#0A7A49]'
              }`}
            >
              <span className="whitespace-nowrap">{selectedCityLabel}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#5B7066] transition-transform ${
                  cityMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {cityMenuOpen && (
              <div
                className={`absolute left-0 sm:right-0 top-full z-[980] mt-2.5 w-44 overflow-hidden rounded-2xl border p-1.5 text-right shadow-2xl backdrop-blur-2xl ${
                  darkMode
                    ? 'border-emerald-800 bg-[#082018]/98 text-emerald-50'
                    : 'border-[#D7E6DC] bg-white/98 text-[#0F241B]'
                }`}
              >
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelectCity('all');
                    setCityMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                    selectedCity === 'all'
                      ? 'bg-[#EBF7F0] text-[#0A7A49] dark:bg-emerald-900/70 dark:text-emerald-200'
                      : 'hover:bg-[#F4FAF7] dark:hover:bg-emerald-950/70'
                  }`}
                >
                  <span>كل مدن عسير</span>
                </button>
                {ASIR_CITIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectCity(c.id);
                      const firstInCity = PROPERTIES.find((p) => p.cityId === c.id);
                      if (firstInCity) onFocusProperty(firstInCity.id);
                      setCityMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                      selectedCity === c.id
                        ? 'bg-[#EBF7F0] text-[#0A7A49] dark:bg-emerald-900/70 dark:text-emerald-200'
                        : 'hover:bg-[#F4FAF7] dark:hover:bg-emerald-950/70'
                    }`}
                  >
                    <span>{c.name}</span>
                    <span className="text-[10px] font-bold text-[#5B7066] tabular-nums">
                      {c.elevationM}م
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Left Deep Emerald CTA Pill */}
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-[#0A5B39] via-[#0B7144] to-[#0A8746] px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-[0_10px_24px_-6px_rgba(10,91,57,0.65)] ring-1 ring-white/25 transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
          >
            <MapPin className="h-4 w-4 text-[#F3DCAB]" />
            <span>بحث في الخريطة</span>
          </button>
        </form>

        {/* Live Autocomplete Dropdown */}
        {focused && (query.trim().length > 0 || matches.cities.length > 0) && (
          <div
            className={`absolute right-0 left-0 top-full z-[950] mt-2.5 overflow-hidden rounded-2xl border p-3 text-right shadow-2xl backdrop-blur-2xl ${
              darkMode
                ? 'border-emerald-800 bg-[#082018]/98 text-emerald-50'
                : 'border-[#D7E6DC] bg-white/98 text-[#0F241B]'
            }`}
          >
            {matches.cities.length > 0 && (
              <div className="mb-2">
                <span className="mb-1.5 block text-[11px] font-extrabold text-slate-400">
                  مدن ومحافظات عسير
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {matches.cities.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setQuery(c.name);
                        onSelectCity(c.id);
                        const firstInCity = PROPERTIES.find((p) => p.cityId === c.id);
                        if (firstInCity) onFocusProperty(firstInCity.id);
                        setFocused(false);
                        onJumpToMap();
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#C6E8D5] bg-[#EBF7F0] px-3 py-1 text-xs font-extrabold text-[#0A7A49] hover:bg-[#0A7A49] hover:text-white transition-colors cursor-pointer dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    >
                      <MapPin className="h-3 w-3" />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {matches.properties.length > 0 && (
              <div className="border-t border-[#E5EFEA] pt-2 dark:border-emerald-900">
                <span className="mb-1.5 block text-[11px] font-extrabold text-slate-400">
                  عقارات مطابقة
                </span>
                <div className="space-y-1">
                  {matches.properties.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFocused(false);
                        onOpenProperty(p);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-right text-xs transition-colors hover:bg-[#EBF7F0] dark:hover:bg-emerald-950 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-display font-extrabold">{p.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {p.cityName} · {p.district}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 font-display font-black text-[#0A8746] dark:text-emerald-300 tabular-nums">
                        {formatShortPrice(p.price)}
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {query.trim().length > 1 && (
              <div className="mt-2 border-t border-[#E5EFEA] pt-2 dark:border-emerald-900">
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setFocused(false);
                    onOpenAdvisor(query.trim());
                  }}
                  className="flex w-full items-center justify-between rounded-xl bg-[#EBF7F0] px-3 py-2 text-xs font-extrabold text-[#0A6A42] hover:bg-[#0A7A49] hover:text-white transition-colors cursor-pointer dark:bg-emerald-950 dark:text-emerald-300"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>اسأل المستشار الذكي عن: «{query.trim()}»</span>
                  </span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Centered Translucent Category Filter Chips directly under Search Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onSelectType('all')}
          className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer backdrop-blur-md ${
            selectedType === 'all'
              ? 'bg-[#0A6E43] text-white border border-[#D9BD88]/70 shadow-[0_8px_20px_-6px_rgba(10,110,67,0.75)]'
              : 'bg-[#FBF9F4]/80 text-[#113526] border border-white/75 hover:bg-white shadow-sm'
          }`}
        >
          الكل ({filteredCount})
        </button>

        {PROPERTY_TYPES.map((typeName) => {
          const active = selectedType === typeName;
          return (
            <button
              key={typeName}
              type="button"
              onClick={() => onSelectType(typeName)}
              className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer backdrop-blur-md ${
                active
                  ? 'bg-[#0A6E43] text-white border border-[#D9BD88]/70 shadow-[0_8px_20px_-6px_rgba(10,110,67,0.75)]'
                  : 'bg-[#FBF9F4]/78 text-[#113526] border border-white/70 hover:bg-white/95 shadow-sm'
              }`}
            >
              {typeName}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/** 5 Executive Floating KPI Cards below the Bento Showcase */
export const AsirTrustStatsBar: React.FC<{ darkMode: boolean }> = ({ darkMode }) => {
  const stats = [
    {
      icon: Star,
      value: '98%',
      label: 'رضا المستخدمين',
      accent: 'text-[#9A7231] bg-[#F7EFE0] dark:bg-amber-950/50 dark:text-[#DFBC7B]',
    },
    {
      icon: Home,
      value: `${PROPERTIES.length} عقارات`,
      label: 'عقارات موثّقة (فال)',
      accent: 'text-[#0A7A49] bg-[#EBF7F0] dark:bg-emerald-950 dark:text-emerald-300',
    },
    {
      icon: MapPin,
      value: `${ASIR_CITIES.length} مدن`,
      label: 'نطاقات عسير الجبلية',
      accent: 'text-teal-700 bg-teal-50 dark:bg-teal-950 dark:text-teal-300',
    },
    {
      icon: Handshake,
      value: '+749',
      label: 'صفقة عدل شهرياً',
      accent: 'text-[#0A7A49] bg-[#EBF7F0] dark:bg-emerald-950 dark:text-emerald-300',
    },
    {
      icon: TrendingUp,
      value: '+13.4%',
      label: 'نمو الأسعار السنوي',
      accent: 'text-[#0A7A49] bg-[#EBF7F0] dark:bg-emerald-950 dark:text-emerald-300',
    },
  ];

  return (
    <section className="pb-8 pt-2">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className={`asir-card flex items-center gap-3.5 border px-4 py-4 transition-transform hover:-translate-y-0.5 ${
                  darkMode
                    ? 'border-emerald-900/70 bg-[#0B221B] text-emerald-50'
                    : 'border-[#DFEBE3] bg-white text-[#0F241B]'
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${s.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-xl font-black text-[#0A7A49] dark:text-emerald-300 tabular-nums">
                    {s.value}
                  </div>
                  <div
                    className={`truncate text-xs font-bold ${
                      darkMode ? 'text-emerald-100/70' : 'text-[#5B7066]'
                    }`}
                  >
                    {s.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
