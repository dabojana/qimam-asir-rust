import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Search,
  Star,
  Home,
  Handshake,
  TrendingUp,
  ArrowLeft,
} from 'lucide-react';
import { ASIR_CITIES, CityId, PROPERTIES, PropertyItem } from '../data/asirData';
import { formatShortPrice } from '../utils/spatialUtils';

interface AsirHeroBannerProps {
  onSelectCity: (city: CityId) => void;
  onFocusProperty: (id: string) => void;
  onOpenProperty: (prop: PropertyItem) => void;
  onJumpToMap: () => void;
  darkMode: boolean;
}

export const AsirHeroBanner: React.FC<AsirHeroBannerProps> = ({
  onSelectCity,
  onFocusProperty,
  onOpenProperty,
  onJumpToMap,
  darkMode,
}) => {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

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
      }
    }
    setFocused(false);
    onJumpToMap();
  };

  return (
    <section className="relative -mt-[76px] overflow-visible">
      {/* Seamless Full-Bleed Panoramic Asir Highlands & Heritage Stone Village Backdrop extending right behind Navbar */}
      <div className="relative min-h-[290px] sm:min-h-[320px] lg:min-h-[345px] w-full overflow-hidden">
        <img
          src="/images/hero_asir_panorama.jpg"
          alt="مرتفعات منطقة عسير والقرى الحجرية التراثية"
          className="absolute inset-0 h-full w-full object-cover object-[center_45%]"
        />

        {/* Soft Seamless Misty Overlays — White Sky Fade Under Navbar + Crisp Open Mist on Left */}
        {darkMode ? (
          <>
            <div className="absolute inset-0 bg-gradient-to-b from-[#071813]/90 via-[#071813]/40 to-[#061510]/90" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#071813]/82 via-[#071813]/35 to-transparent" />
          </>
        ) : (
          <>
            {/* Seamless bright top fog directly beneath the transparent Navbar */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/95 via-white/35 via-38% to-transparent" />
            {/* Gentle bottom blend */}
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#F7FAF8]/90 to-transparent" />
            {/* Left-side bright morning mist so headline pops effortlessly */}
            <div className="absolute inset-0 bg-gradient-to-r from-white/85 via-[#F4FAF7]/50 to-transparent" />
          </>
        )}

        {/* Hero Foreground Content */}
        <div className="relative z-10 mx-auto flex min-h-[290px] sm:min-h-[320px] lg:min-h-[345px] max-w-[1440px] flex-col justify-between px-4 pt-[92px] pb-6 sm:px-6 lg:px-8">
          {/* Headline positioned cleanly on the LEFT misty expanse — exact match to reference */}
          <div className="flex w-full justify-end pt-2 sm:pt-4">
            <div className="max-w-xl text-center sm:text-center lg:pl-8">
              <h1
                className={`font-display text-3xl sm:text-4xl lg:text-[48px] font-black tracking-tight leading-[1.15] drop-shadow-[0_2px_10px_rgba(255,255,255,0.9)] ${
                  darkMode ? 'text-white' : 'text-[#0B5D32]'
                }`}
              >
                اكتشف عقارك في عسير
              </h1>
              <p
                className={`mt-2 text-sm sm:text-base lg:text-[17px] font-extrabold drop-shadow-[0_1px_6px_rgba(255,255,255,0.85)] ${
                  darkMode ? 'text-emerald-200/90' : 'text-[#1F4A35]'
                }`}
              >
                خريطة ذكية .. تحليلات دقيقة .. فرص استثمارية واعدة
              </p>
            </div>
          </div>

          {/* Bottom Centered Search Pill (White input on right + Saudi Green 'بحث في الخريطة' on left) */}
          <div className="relative mx-auto mt-6 w-full max-w-[740px]">
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
            >
              {/* Wide Pure White Pill Input (Placeholder on right, Search Icon on left inner edge) */}
              <div
                className={`relative flex flex-1 items-center rounded-full border-2 px-5 py-1.5 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.18)] backdrop-blur-xl transition-all ${
                  darkMode
                    ? 'border-emerald-700/80 bg-[#0B221B]/95 text-white'
                    : 'border-white bg-white/98 text-[#0F172A] focus-within:border-[#0A8746]'
                }`}
              >
                <input
                  type="text"
                  value={query}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setTimeout(() => setFocused(false), 180)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث عن عقار، حي، مدينة ..."
                  className="w-full bg-transparent py-2 text-sm font-bold outline-none placeholder:text-slate-400"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="ml-1 rounded-full px-2 py-0.5 text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
                <Search className="h-5 w-5 shrink-0 text-[#0A8746] dark:text-emerald-400" />
              </div>

              {/* Luminous Saudi Green CTA Pill with crisp white outer border matching reference */}
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-2 border-white/90 bg-gradient-to-l from-[#0A8746] to-[#137A45] px-7 py-3 text-sm font-extrabold text-white shadow-[0_12px_28px_-8px_rgba(10,135,70,0.55)] transition-all hover:brightness-105 active:scale-[0.98] cursor-pointer"
              >
                <MapPin className="h-4 w-4 text-emerald-100" />
                <span>بحث في الخريطة</span>
              </button>
            </form>

            {/* Smart Live Autocomplete Dropdown */}
            {focused && (query.trim().length > 0 || matches.cities.length > 0) && (
              <div
                className={`absolute right-0 left-0 top-full z-[950] mt-2 overflow-hidden rounded-2xl border p-3 shadow-2xl backdrop-blur-xl ${
                  darkMode
                    ? 'border-emerald-800 bg-[#0B221B]/98 text-emerald-50'
                    : 'border-[#D7E9DF] bg-white/98 text-[#0F172A]'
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
                          className="inline-flex items-center gap-1 rounded-full border border-[#C6E8D5] bg-[#EBF7F0] px-3 py-1 text-xs font-extrabold text-[#0A8746] hover:bg-[#0A8746] hover:text-white transition-colors cursor-pointer dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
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
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

/** 5 Executive Floating KPI Cards below the Map matching reference bottom bar */
export const AsirTrustStatsBar: React.FC<{ darkMode: boolean }> = ({ darkMode }) => {
  const stats = [
    {
      icon: Star,
      value: '98%',
      label: 'رضا المستخدمين',
      accent: 'text-[#0A8746] bg-[#EBF7F0] dark:bg-emerald-950 dark:text-emerald-300',
    },
    {
      icon: Home,
      value: `${PROPERTIES.length} عقارات`,
      label: 'محفظة عسير الموثّقة (فال)',
      accent: 'text-[#0A8746] bg-[#EBF7F0] dark:bg-emerald-950 dark:text-emerald-300',
    },
    {
      icon: MapPin,
      value: `${ASIR_CITIES.length} مدن`,
      label: 'أبها · النماص · تنومة · رجال ألمع',
      accent: 'text-teal-700 bg-teal-50 dark:bg-teal-950 dark:text-teal-300',
    },
    {
      icon: Handshake,
      value: '+749',
      label: 'صفقة عدل موثّقة شهرياً',
      accent: 'text-[#0A8746] bg-[#EBF7F0] dark:bg-emerald-950 dark:text-emerald-300',
    },
    {
      icon: TrendingUp,
      value: '+13.4%',
      label: 'متوسط نمو الأسعار السنوي',
      accent: 'text-[#0A8746] bg-[#EBF7F0] dark:bg-emerald-950 dark:text-emerald-300',
    },
  ];

  return (
    <section className="pb-8">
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
                    : 'border-[#E5EFEA] bg-white text-[#0F172A]'
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${s.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-xl font-black text-[#0A8746] dark:text-emerald-300 tabular-nums">
                    {s.value}
                  </div>
                  <div
                    className={`truncate text-xs font-bold ${
                      darkMode ? 'text-emerald-100/70' : 'text-slate-500'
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
