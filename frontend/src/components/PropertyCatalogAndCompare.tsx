import React, { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  Check,
  Plus,
  Sparkles,
  Trash2,
  X,
  Compass,
  MapPin,
  Search,
  Award,
  SlidersHorizontal,
  ArrowLeft,
} from 'lucide-react';
import {
  ASIR_CITIES,
  CityId,
  PROPERTY_TYPES,
  PropertyItem,
  PropertyType,
} from '../data/asirData';
import { formatSAR, getMojDeltaPct, getPropertySeasonRanges } from '../utils/spatialUtils';
import { ComparisonGoal, generateComparisonVerdict } from '../utils/aiEngine';
import { CityLiveWeatherBadge, rustCompareVerdict } from '../api/rustBackend';

type SortOption = 'newest' | 'price-asc' | 'roi-desc' | 'elevation-desc';

const SurveyPlanCardVisual: React.FC<{ prop: PropertyItem }> = ({ prop }) => (
  <div className="relative h-64 w-full overflow-hidden bg-gradient-to-br from-[#062019] via-[#0D382B] to-[#071D17] p-5 text-white flex flex-col justify-between">
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id={`grid-${prop.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#4ADE80" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#grid-${prop.id})`} />
    </svg>

    <div className="relative z-10 flex items-center justify-between">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200 backdrop-blur-sm">
        <Compass className="h-3.5 w-3.5 text-emerald-300" />
        مخطط مساحي معتمد
      </span>
      <span className="font-mono text-xs font-bold text-emerald-300 tracking-wider">
        {prop.surveyCode}
      </span>
    </div>

    <div className="relative z-10 my-auto flex items-center justify-center">
      <div className="relative flex h-28 w-56 items-center justify-center rounded-2xl border-2 border-dashed border-emerald-300/85 bg-emerald-400/15 backdrop-blur-sm shadow-[0_0_30px_rgba(74,222,128,0.18)]">
        <div className="text-center">
          <div className="font-display text-xl font-black text-white tabular-nums">
            {prop.areaSqm.toLocaleString('en-US')} م²
          </div>
          <div className="text-xs font-semibold text-emerald-200 tabular-nums">
            الأبعاد التقريبية: {prop.surveyDimensions ?? '30م × 22م'}
          </div>
        </div>
        <span className="absolute -top-2.5 right-3 rounded-full bg-[#062019] border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
          شارع 20م
        </span>
        <span className="absolute -bottom-2.5 left-3 rounded-full bg-[#062019] border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-200 tabular-nums">
          {prop.lat.toFixed(4)}°N, {prop.lng.toFixed(4)}°E
        </span>
      </div>
    </div>

    <div className="relative z-10 flex items-center justify-between text-[11px] text-emerald-100/80">
      <span>{prop.orientation}</span>
      <span className="font-extrabold text-emerald-300">ارتفاع {prop.elevationM}م</span>
    </div>
  </div>
);

interface PropertyCatalogSectionProps {
  properties: PropertyItem[];
  allProperties: PropertyItem[];
  selectedCity: CityId;
  onSelectCity: (city: CityId) => void;
  selectedType: PropertyType | 'all';
  onSelectType: (type: PropertyType | 'all') => void;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  showFavoritesOnly: boolean;
  onToggleFavoritesFilter: () => void;
  onOpenDetail: (property: PropertyItem) => void;
  onLocateOnMap: (property: PropertyItem) => void;
  weatherByCity?: Record<string, CityLiveWeatherBadge>;
  darkMode: boolean;
}

export const PropertyCatalogSection: React.FC<PropertyCatalogSectionProps> = ({
  properties,
  allProperties,
  selectedCity,
  onSelectCity,
  selectedType,
  onSelectType,
  compareIds,
  onToggleCompare,
  favoriteIds,
  onToggleFavorite,
  showFavoritesOnly,
  onToggleFavoritesFilter,
  onOpenDetail,
  onLocateOnMap,
  weatherByCity = {},
  darkMode,
}) => {
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 4;

  const displayedProperties = useMemo(() => {
    let list = [...properties];

    if (showFavoritesOnly) {
      list = list.filter((p) => favoriteIds.includes(p.id));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.cityName.toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.falLicense.toLowerCase().includes(q)
      );
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'roi-desc') {
      list.sort((a, b) => b.expectedRoiPct - a.expectedRoiPct);
    } else if (sortBy === 'elevation-desc') {
      list.sort((a, b) => b.elevationM - a.elevationM);
    } else {
      list.sort((a, b) => a.addedDaysAgo - b.addedDaysAgo);
    }

    return list;
  }, [properties, sortBy, searchQuery, showFavoritesOnly, favoriteIds]);

  const totalPages = Math.max(1, Math.ceil(displayedProperties.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProperties = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return displayedProperties.slice(start, start + pageSize);
  }, [displayedProperties, safePage]);

  return (
    <section
      id="properties"
      className={`py-12 transition-colors ${
        darkMode ? 'bg-[#061510]' : 'bg-[#F7FAF8]'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Header & Sort/Search */}
        <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              محفظة عقارية موثقة برخصة فال وصكوك إلكترونية
            </span>
            <h2 className="mt-2 font-display text-2xl font-black sm:text-3xl">
              نخبة عقارات أبها ورجال ألمع وبلحمر وبلسمر والنماص وتنومة
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالحي، المدينة، أو رخصة فال..."
                className={`w-64 rounded-full border py-2.5 pr-10 pl-4 text-xs font-semibold outline-none transition-all ${
                  darkMode
                    ? 'border-emerald-900 bg-[#0B221B] text-emerald-50 placeholder:text-emerald-200/40 focus:border-emerald-400'
                    : 'border-emerald-950/[0.08] bg-white text-[#0F172A] placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20'
                }`}
              />
            </div>

            <div className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-4 w-4 text-emerald-600" />
              <select
                aria-label="ترتيب العقارات"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className={`rounded-full border px-4 py-2.5 text-xs font-bold outline-none cursor-pointer ${
                  darkMode
                    ? 'border-emerald-900 bg-[#0B221B] text-emerald-50'
                    : 'border-emerald-950/[0.08] bg-white text-slate-700'
                }`}
              >
                <option value="newest">الأحدث إضافة</option>
                <option value="price-asc">الأقل سعراً</option>
                <option value="roi-desc">الأعلى عائداً استثمارياً</option>
                <option value="elevation-desc">الأعلى ارتفاعاً (مناخ أبرد)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Filter Pills Row (Cities + Property Types) */}
        <div className="mb-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectCity('all')}
              className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                selectedCity === 'all'
                  ? 'bg-[#07261D] text-white shadow-sm dark:bg-emerald-400 dark:text-white'
                  : darkMode
                    ? 'bg-[#0B221B] text-emerald-100/80 border border-emerald-900 hover:bg-emerald-950'
                    : 'bg-white text-slate-600 border border-emerald-950/[0.08] hover:border-emerald-300 hover:bg-emerald-50/60'
              }`}
            >
              الكل ({allProperties.length})
            </button>
            {ASIR_CITIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCity(c.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  selectedCity === c.id
                    ? 'bg-[#0A8746] hover:bg-[#08703A] text-white shadow-sm shadow-[#0A8746]/30'
                    : darkMode
                      ? 'bg-[#0B221B] text-emerald-100/80 border border-emerald-900 hover:bg-emerald-950'
                      : 'bg-white text-slate-600 border border-emerald-950/[0.08] hover:border-emerald-300 hover:bg-emerald-50/60'
                }`}
              >
                {c.name}
              </button>
            ))}

            {showFavoritesOnly && (
              <button
                type="button"
                onClick={onToggleFavoritesFilter}
                className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <span>المفضلة فقط</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectType('all')}
              className={`rounded-full px-3.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                selectedType === 'all'
                  ? 'bg-emerald-100/90 text-emerald-900 ring-1 ring-emerald-300/80 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'text-slate-500 hover:bg-emerald-100/60 dark:hover:bg-emerald-950/60'
              }`}
            >
              جميع الأنواع
            </button>
            {PROPERTY_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => onSelectType(type)}
                className={`rounded-full px-3.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  selectedType === type
                    ? 'bg-emerald-100/90 text-emerald-900 ring-1 ring-emerald-300/80 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'text-slate-500 hover:bg-emerald-100/60 dark:hover:bg-emerald-950/60'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* 2-Column Property Card Grid */}
        {displayedProperties.length === 0 ? (
          <div
            className={`asir-card border p-12 text-center ${
              darkMode ? 'border-emerald-900 bg-[#0B221B]' : 'border-emerald-950/[0.07] bg-white'
            }`}
          >
            <p className="font-display text-lg font-bold">
              لا توجد عقارات مطابقة لمعايير البحث الحالية
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCity('all');
                onSelectType('all');
                setSearchQuery('');
                if (showFavoritesOnly) onToggleFavoritesFilter();
              }}
              className="mt-4 rounded-full bg-[#0A8746] hover:bg-[#08703A] px-6 py-2.5 text-sm font-extrabold text-white hover:brightness-105 cursor-pointer"
            >
              عرض جميع العقارات
            </button>
          </div>
        ) : (
          <>
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
            {paginatedProperties.map((prop) => {
              const mojDelta = getMojDeltaPct(prop);
              const isCompared = compareIds.includes(prop.id);
              const isFav = favoriteIds.includes(prop.id);

              return (
                <article
                  key={prop.id}
                  className={`asir-card asir-card-hover group overflow-hidden border ${
                    darkMode
                      ? 'border-emerald-900/70 bg-[#0B221B] hover:border-emerald-500/50'
                      : 'border-emerald-950/[0.07] bg-white ring-1 ring-inset ring-white hover:border-emerald-300'
                  }`}
                >
                  <div className="relative overflow-hidden p-2.5 pb-0">
                    <div className="relative overflow-hidden rounded-[22px]">
                      {prop.isLandPlot ? (
                        <SurveyPlanCardVisual prop={prop} />
                      ) : (
                        <div className="relative h-64 w-full overflow-hidden bg-[#071A14]">
                          <img
                            src={prop.image}
                            alt={prop.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#061A14]/65 via-transparent to-transparent" />
                        </div>
                      )}

                      <div className="absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          {prop.badge && (
                            <span className="rounded-full border border-white/25 bg-[#07261D]/80 px-3.5 py-1 text-[11px] font-extrabold text-emerald-200 backdrop-blur-md">
                              {prop.badge}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLocateOnMap(prop)}
                            title="عرض على الخريطة"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-[#07261D] shadow-md backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
                          >
                            <MapPin className="h-4 w-4 text-emerald-600" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(prop.id)}
                            title="حفظ في المفضلة"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-[#07261D] shadow-md backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
                          >
                            <Heart
                              className={`h-4 w-4 ${
                                isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {weatherByCity[prop.cityId] && (
                        <div
                          title={`الطقس الحي والضباب ونقاء الهواء الآن في ${prop.cityName}`}
                          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-300/45 bg-[#062E23]/85 px-3 py-1 text-[11px] font-extrabold text-emerald-50 shadow-lg backdrop-blur-md tabular-nums"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>
                            {weatherByCity[prop.cityId].weatherEmoji}{' '}
                            {weatherByCity[prop.cityId].temperatureC}°م
                          </span>
                          <span className="text-emerald-300/50">·</span>
                          <span>🌫️ ضباب {weatherByCity[prop.cityId].fogIndexPct}%</span>
                          <span className="text-emerald-300/50">·</span>
                          <span>🍃 AQI {weatherByCity[prop.cityId].europeanAqi}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-6 pt-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        {prop.cityName}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500">{prop.type}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500 tabular-nums">
                        ارتفاع {prop.elevationM.toLocaleString('en-US')}م
                      </span>
                    </div>

                    <h3 className="mt-2.5 font-display text-xl font-black leading-snug">
                      {prop.title}
                    </h3>

                    {(() => {
                      const s = getPropertySeasonRanges(prop);
                      return (
                        <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] font-extrabold tabular-nums">
                          <span className="flex items-center justify-between rounded-xl border border-[#D7E9DF] bg-[#EBF7F0] px-2.5 py-1 text-[#0A8746] dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300">
                            <span>☀️ الصيف</span>
                            <span dir="ltr">{s.summerRange}</span>
                          </span>
                          <span className="flex items-center justify-between rounded-xl border border-blue-200/80 bg-[#EFF6FF] px-2.5 py-1 text-[#1D4ED8] dark:border-sky-900/70 dark:bg-sky-950/40 dark:text-sky-300">
                            <span>❄️ الشتاء</span>
                            <span dir="ltr">{s.winterRange}</span>
                          </span>
                        </div>
                      );
                    })()}

                    <p
                      className={`mt-2 line-clamp-2 text-sm leading-relaxed ${
                        darkMode ? 'text-emerald-100/65' : 'text-slate-600'
                      }`}
                    >
                      {prop.description}
                    </p>

                    <div
                      className={`mt-4 grid grid-cols-3 gap-2 rounded-2xl border p-3.5 text-center ${
                        darkMode
                          ? 'border-emerald-900/60 bg-emerald-950/40'
                          : 'border-emerald-100/90 bg-[#F4FBF7]'
                      }`}
                    >
                      <div>
                        <span className="text-[11px] text-slate-500 block">المساحة</span>
                        <span className="font-display text-sm font-black tabular-nums">
                          {prop.areaSqm.toLocaleString('en-US')} م²
                        </span>
                      </div>
                      <div className="border-x border-emerald-200/60 dark:border-emerald-900">
                        <span className="text-[11px] text-slate-500 block">العائد المتوقع</span>
                        <span className="font-display text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {prop.expectedRoiPct}% سنوياً
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">صيفاً</span>
                        <span className="font-display text-sm font-black tabular-nums">
                          {prop.summerTempC}° م
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
                      <div className="font-display text-2xl font-black tabular-nums">
                        {prop.price.toLocaleString('en-US')}{' '}
                        <span className="text-sm font-bold text-slate-500">ر.س</span>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                          mojDelta <= 0
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {mojDelta <= 0
                          ? `أقل من مؤشر العدل بـ ${Math.abs(mojDelta)}%`
                          : `أعلى من مؤشر العدل بـ ${mojDelta}%`}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(prop)}
                        className="flex-1 rounded-full bg-[#07261D] py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#0C3C2E] active:scale-[0.99] cursor-pointer dark:bg-gradient-to-l dark:from-emerald-400 dark:to-green-400 dark:text-white dark:font-extrabold"
                      >
                        تفاصيل وحاسبة التمويل
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleCompare(prop.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-5 py-3 text-sm font-extrabold transition-all cursor-pointer ${
                          isCompared
                            ? 'border-emerald-400 bg-gradient-to-l from-emerald-200/80 to-green-200/80 text-white dark:bg-emerald-900 dark:text-emerald-100'
                            : darkMode
                              ? 'border-emerald-900 bg-emerald-950/60 text-emerald-100 hover:bg-emerald-900/60'
                              : 'border-emerald-950/[0.1] bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60'
                        }`}
                      >
                        {isCompared ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>في المقارنة</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4" />
                            <span>قارن</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-9 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-emerald-950/[0.07] bg-white px-5 py-3.5 shadow-sm dark:border-emerald-900/70 dark:bg-[#0B221B]">
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                عرض {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, displayedProperties.length)} من أصل{' '}
                {displayedProperties.length} عقار (صفحة {safePage} من {totalPages})
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-full border border-emerald-200/80 px-4 py-1.5 text-xs font-extrabold text-slate-700 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-950"
                >
                  السابق
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      setCurrentPage(pageNum);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`h-9 w-9 rounded-full text-xs font-black tabular-nums transition-all cursor-pointer ${
                      pageNum === safePage
                        ? 'bg-[#0A8746] hover:bg-[#08703A] text-white shadow-sm'
                        : 'border border-emerald-950/[0.08] bg-white text-slate-600 hover:bg-emerald-50 dark:border-emerald-900 dark:bg-[#071813] dark:text-emerald-200'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-full border border-emerald-200/80 px-4 py-1.5 text-xs font-extrabold text-slate-700 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-950"
                >
                  التالي
                </button>
              </div>
            </div>
          )}
          </>
        )}
      </div>
    </section>
  );
};

interface PropertyCompareSectionProps {
  allProperties: PropertyItem[];
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onBrowseProperties: () => void;
  darkMode: boolean;
}

export const PropertyCompareSection: React.FC<PropertyCompareSectionProps> = ({
  allProperties,
  compareIds,
  onToggleCompare,
  onClearCompare,
  onBrowseProperties,
  darkMode,
}) => {
  const [compareGoal, setCompareGoal] = useState<ComparisonGoal>('investment');
  const [showAiVerdict, setShowAiVerdict] = useState(false);

  const comparedItems = useMemo(
    () =>
      compareIds
        .map((id) => allProperties.find((p) => p.id === id))
        .filter((p): p is PropertyItem => Boolean(p)),
    [compareIds, allProperties]
  );

  const localVerdict = useMemo(() => {
    if (comparedItems.length < 2) return null;
    return generateComparisonVerdict(comparedItems, compareGoal);
  }, [comparedItems, compareGoal]);

  const [rustVerdict, setRustVerdict] = useState<typeof localVerdict>(null);

  useEffect(() => {
    if (comparedItems.length < 2) {
      setRustVerdict(null);
      return;
    }
    let cancelled = false;
    rustCompareVerdict(
      comparedItems.map((p) => p.id),
      compareGoal
    ).then((res) => {
      if (!cancelled && res) setRustVerdict(res);
    });
    return () => {
      cancelled = true;
    };
  }, [comparedItems, compareGoal]);

  const aiVerdict = rustVerdict ?? localVerdict;

  const bestPricePerSqm =
    comparedItems.length > 0
      ? Math.min(...comparedItems.map((p) => Math.round(p.price / p.areaSqm)))
      : 0;
  const coolestSummer =
    comparedItems.length > 0
      ? Math.min(...comparedItems.map((p) => p.summerTempC))
      : 0;
  const highestRoi =
    comparedItems.length > 0
      ? Math.max(...comparedItems.map((p) => p.expectedRoiPct))
      : 0;

  return (
    <section
      id="compare"
      className={`py-14 border-t transition-colors ${
        darkMode
          ? 'border-emerald-950 bg-[#081A14]'
          : 'border-emerald-950/[0.06] bg-white'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              مقارنة فنية ومناخية واستثمارية (حتى 4 عقارات)
            </span>
            <h2 className="mt-2 font-display text-2xl font-black sm:text-3xl">
              مصفوفة المقارنة الذكية
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBrowseProperties}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/80 bg-emerald-50 px-4 py-2 text-xs font-extrabold text-emerald-900 hover:bg-emerald-100 cursor-pointer dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
            >
              <span>إضافة عقارات من القائمة</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>

            {comparedItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearCompare();
                  setShowAiVerdict(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-emerald-50 cursor-pointer dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-950"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>تفريغ قائمة المقارنة</span>
              </button>
            )}
          </div>
        </div>

        {comparedItems.length === 0 ? (
          <div
            className={`rounded-[28px] border border-dashed p-10 text-center ${
              darkMode ? 'border-emerald-800 bg-[#0B221B]' : 'border-emerald-300 bg-emerald-50/40'
            }`}
          >
            <p className="font-display text-base font-bold">
              لم تقم بإضافة عقارات للمقارنة بعد
            </p>
            <p className="mt-1 text-xs text-slate-500">
              انتقل إلى صفحة العقارات والخرائط واضغط «+ قارن» على العقارات التي ترغب بمقارنتها.
            </p>
            <button
              type="button"
              onClick={onBrowseProperties}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0A8746] hover:bg-[#08703A] px-5 py-2.5 text-xs font-extrabold text-white cursor-pointer"
            >
              <span>استعراض العقارات والخرائط</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div
              className={`asir-card overflow-x-auto border ${
                darkMode ? 'border-emerald-900/70 bg-[#0B221B]' : 'border-emerald-950/[0.07] bg-white'
              }`}
            >
              <table className="w-full min-w-[680px] text-right text-sm">
                <thead>
                  <tr
                    className={`border-b ${
                      darkMode ? 'border-emerald-900/70 bg-emerald-950/50' : 'border-emerald-100 bg-[#F4FBF7]'
                    }`}
                  >
                    <th className="w-48 p-4 text-xs font-extrabold text-slate-500">
                      المعيار العقاري والمناخي
                    </th>
                    {comparedItems.map((item) => (
                      <th key={item.id} className="p-4 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block">
                              {item.cityName} · {item.type}
                            </span>
                            <span className="font-display text-sm font-extrabold">
                              {item.title}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleCompare(item.id)}
                            title="إزالة"
                            className="rounded-full p-1 text-slate-400 hover:bg-emerald-100 hover:text-emerald-800 cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-100/70 dark:divide-emerald-900/60">
                  <tr>
                    <td className="p-4 text-xs font-bold text-slate-500">السعر الإجمالي</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-4 font-display font-black tabular-nums">
                        {formatSAR(item.price)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 text-xs font-bold text-slate-500">
                      سعر المتر مقابل العدل
                    </td>
                    {comparedItems.map((item) => {
                      const pps = Math.round(item.price / item.areaSqm);
                      const isBest = pps === bestPricePerSqm && comparedItems.length > 1;
                      return (
                        <td key={item.id} className="p-4 tabular-nums">
                          <div className="font-bold">{pps.toLocaleString('en-US')} ر.س/م²</div>
                          {isBest && (
                            <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              أفضل سعر متر
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="p-4 text-xs font-bold text-slate-500">المساحة / البناء</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-4 font-semibold tabular-nums">
                        {item.areaSqm.toLocaleString('en-US')} م²
                        {item.builtAreaSqm ? ` (بناء ${item.builtAreaSqm} م²)` : ' (أرض خام)'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 text-xs font-bold text-slate-500">
                      الارتفاع والمناخ الصيفي
                    </td>
                    {comparedItems.map((item) => {
                      const isCoolest =
                        item.summerTempC === coolestSummer && comparedItems.length > 1;
                      return (
                        <td key={item.id} className="p-4 tabular-nums">
                          <div className="font-bold">
                            {item.elevationM.toLocaleString('en-US')}م · {item.summerTempC}°م
                          </div>
                          {isCoolest && (
                            <span className="mt-1 inline-block rounded-full bg-teal-100/90 px-2.5 py-0.5 text-[10px] font-extrabold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                              الأبرد مناخياً صيفاً
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="p-4 text-xs font-bold text-slate-500">أيام الضباب سنوياً</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-4 font-semibold tabular-nums">
                        {item.fogDaysPerYear} يوماً
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 text-xs font-bold text-slate-500">
                      العائد الاستثماري المتوقع
                    </td>
                    {comparedItems.map((item) => {
                      const isTop =
                        item.expectedRoiPct === highestRoi && comparedItems.length > 1;
                      return (
                        <td key={item.id} className="p-4 tabular-nums">
                          <div className="font-display font-extrabold text-emerald-600 dark:text-emerald-400">
                            {item.expectedRoiPct}% سنوياً
                          </div>
                          {isTop && (
                            <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              الأعلى عائداً
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="p-4 text-xs font-bold text-slate-500">
                      المسافة لمطار أبها الدولي
                    </td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-4 font-semibold tabular-nums">
                        {item.airportDistanceKm} كم
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 text-xs font-bold text-slate-500">اتجاه الإطلالة</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-4 text-xs text-slate-600 dark:text-emerald-100/70">
                        {item.orientation}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* AI Comparison Verdict Box */}
            <div
              className={`rounded-[28px] border p-6 ${
                darkMode
                  ? 'border-emerald-800/70 bg-gradient-to-l from-[#0B221B] to-emerald-950/60'
                  : 'border-emerald-200/80 bg-gradient-to-l from-emerald-50/90 via-white to-green-50/60 shadow-sm'
              }`}
            >
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="h-4 w-4" />
                    <span>حكم المستشار الذكي للمقارنة</span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-extrabold">
                    حدد هدفك الشرائي ليصدر الذكاء الاصطناعي توصيته التنفيذية
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'family', label: 'سكن عائلي' },
                      { id: 'investment', label: 'استثمار وعائد' },
                      { id: 'summer', label: 'مصيف وإطلالة' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setCompareGoal(g.id);
                        setShowAiVerdict(true);
                      }}
                      className={`rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                        compareGoal === g.id
                          ? 'bg-[#0A8746] hover:bg-[#08703A] text-white shadow-sm'
                          : darkMode
                            ? 'bg-emerald-950 text-emerald-100 border border-emerald-900 hover:bg-emerald-900'
                            : 'bg-white text-slate-700 border border-emerald-200/80 hover:bg-emerald-50'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={comparedItems.length < 2}
                    onClick={() => setShowAiVerdict(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#07261D] px-5 py-2 text-xs font-bold text-white transition-all hover:bg-[#0C3C2E] disabled:opacity-40 cursor-pointer dark:bg-emerald-400 dark:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-emerald-300 dark:text-white" />
                    <span>تحليل المقارنة بالذكاء الاصطناعي</span>
                  </button>
                </div>
              </div>

              {showAiVerdict && aiVerdict && (
                <div
                  className={`mt-5 rounded-2xl border p-5 space-y-3 ${
                    darkMode ? 'border-emerald-900 bg-[#071813]' : 'border-emerald-200/80 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-display text-base font-black">
                    <Award className="h-5 w-5 shrink-0" />
                    <span>{aiVerdict.headline}</span>
                  </div>
                  <p
                    className={`text-sm leading-relaxed ${
                      darkMode ? 'text-emerald-100/80' : 'text-slate-700'
                    }`}
                  >
                    {aiVerdict.summary}
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-500 dark:text-emerald-200/70">
                    {aiVerdict.bullets.map((b, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
