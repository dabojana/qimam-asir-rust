import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CloudFog,
  ExternalLink,
  Mountain,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  Wind,
  Droplets,
  Sparkles,
  Leaf,
} from 'lucide-react';
import { ASIR_CITIES, CityId, PropertyItem } from '../data/asirData';
import {
  CityLiveWeatherBadge,
  LiveClimateIntel,
  WikiCityGuide,
  rustLiveCitiesWeather,
  rustLiveClimate,
  rustLiveWiki,
} from '../api/rustBackend';

function formatShortArabicDay(isoDate: string, idx: number): string {
  if (idx === 0) return 'اليوم';
  if (idx === 1) return 'غداً';
  try {
    const d = new Date(`${isoDate}T12:00:00Z`);
    return d.toLocaleDateString('ar-SA', { weekday: 'short' });
  } catch {
    return isoDate.slice(5);
  }
}

interface LiveAsirClimateAndWikiSectionProps {
  selectedCity: CityId;
  onSelectCity: (city: CityId) => void;
  focusedProperty?: PropertyItem;
  darkMode: boolean;
}

export const LiveAsirClimateAndWikiSection: React.FC<LiveAsirClimateAndWikiSectionProps> = ({
  selectedCity,
  onSelectCity,
  focusedProperty,
  darkMode,
}) => {
  const [citiesWeather, setCitiesWeather] = useState<CityLiveWeatherBadge[]>([]);
  const [loadingCities, setLoadingCities] = useState(true);
  const [activeClimate, setActiveClimate] = useState<LiveClimateIntel | null>(null);
  const [loadingClimate, setLoadingClimate] = useState(true);
  const [wikiGuide, setWikiGuide] = useState<WikiCityGuide | null>(null);
  const [loadingWiki, setLoadingWiki] = useState(true);

  const activeCityInfo =
    selectedCity !== 'all'
      ? ASIR_CITIES.find((c) => c.id === selectedCity)
      : focusedProperty
        ? ASIR_CITIES.find((c) => c.id === focusedProperty.cityId)
        : ASIR_CITIES.find((c) => c.id === 'namas') ?? ASIR_CITIES[0];

  const targetLat = focusedProperty?.lat ?? activeCityInfo?.lat ?? 19.1225;
  const targetLng = focusedProperty?.lng ?? activeCityInfo?.lng ?? 42.1292;
  const targetOrientation = focusedProperty?.orientation ?? '';
  const wikiCityId =
    selectedCity !== 'all' ? selectedCity : focusedProperty?.cityId ?? 'all';

  useEffect(() => {
    let cancelled = false;
    setLoadingCities(true);
    rustLiveCitiesWeather().then((res) => {
      if (!cancelled) {
        if (res) setCitiesWeather(res);
        setLoadingCities(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingClimate(true);
    rustLiveClimate(targetLat, targetLng, targetOrientation).then((res) => {
      if (!cancelled) {
        if (res) setActiveClimate(res);
        setLoadingClimate(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [targetLat, targetLng, targetOrientation]);

  useEffect(() => {
    let cancelled = false;
    setLoadingWiki(true);
    rustLiveWiki(wikiCityId).then((res) => {
      if (!cancelled) {
        if (res) setWikiGuide(res);
        setLoadingWiki(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [wikiCityId]);

  const cardSurface = darkMode
    ? 'border-emerald-900/70 bg-[#0B221B] text-emerald-50'
    : 'border-emerald-950/[0.07] bg-white ring-1 ring-inset ring-white text-[#0A1F18]';

  const subtleBox = darkMode
    ? 'border-emerald-900/70 bg-[#081A14]'
    : 'border-emerald-100 bg-[#F4FBF7]';

  return (
    <section className="pb-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-6">
        {/* 1. Live Open-Meteo Weather Strip across all 6 Asir Cities */}
        <div className={`asir-card border p-5 sm:p-6 ${cardSurface}`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                بيانات حية ومباشرة عبر خادم Rust · Open-Meteo + Sunrise-Sunset + ويكيبيديا العربية
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-black">
                رادار الطقس الحي والضباب ونقاء الهواء في مدن عسير الآن
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              محدث تلقائياً من الأقمار الصناعية
            </span>
          </div>

          {loadingCities ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-28 rounded-2xl border animate-pulse ${subtleBox}`}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {citiesWeather.map((cw) => {
                const isSelected = selectedCity === cw.cityId;
                return (
                  <button
                    key={cw.cityId}
                    type="button"
                    onClick={() => onSelectCity(cw.cityId as CityId)}
                    className={`rounded-2xl border p-3.5 text-right transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-400 bg-gradient-to-br from-emerald-400/20 to-green-300/10 ring-2 ring-emerald-400/40'
                        : `${subtleBox} hover:border-emerald-300 dark:hover:border-emerald-700`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-sm font-black">{cw.cityName}</span>
                      <span className="text-lg leading-none">{cw.weatherEmoji}</span>
                    </div>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="font-display text-2xl font-black tabular-nums text-emerald-600 dark:text-emerald-300">
                        {cw.temperatureC}°
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-emerald-200/60 truncate">
                        {cw.weatherLabel}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-emerald-200/65 tabular-nums">
                      <span>🌫️ ضباب {cw.fogIndexPct}%</span>
                      <span>🍃 AQI {cw.europeanAqi}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Two-Column Deep Live Intelligence: Alpine Solar Compass + Arabic Wikipedia City Guide */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Live Sunrise-Sunset Solar Compass & 5-Day Mountain Forecast */}
          <div className={`asir-card border p-6 lg:col-span-7 flex flex-col justify-between gap-5 ${cardSurface}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-3 py-1 text-[11px] font-extrabold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <Sun className="h-3.5 w-3.5" />
                  بوصلة الشمس والغروب الجبلي · Sunrise-Sunset & Open-Meteo
                </span>
                <h3 className="mt-2 font-display text-xl font-black">
                  أوقات الشمس والطقس الحي — {activeCityInfo?.name ?? 'مرتفعات عسير'}
                </h3>
              </div>
              {activeClimate && (
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 tabular-nums">
                    <Mountain className="h-3.5 w-3.5" />
                    ارتفاع فعلي {activeClimate.trueElevationM.toLocaleString('en-US')}م
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-3 py-1 text-teal-800 dark:bg-teal-950 dark:text-teal-300 tabular-nums">
                    <Leaf className="h-3.5 w-3.5" />
                    {activeClimate.aqiLabel}
                  </span>
                </div>
              )}
            </div>

            {loadingClimate || !activeClimate ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs font-bold text-slate-500">
                <RefreshCw className="h-4 w-4 animate-spin text-emerald-500" />
                <span>جاري جلب بيانات الشمس والطقس الحي من خادم Rust...</span>
              </div>
            ) : (
              <>
                {/* Sun Times Grid */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className={`rounded-2xl border p-3.5 ${subtleBox}`}>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                      <Sunrise className="h-4 w-4" />
                      <span>الشروق</span>
                    </div>
                    <div className="mt-1 font-display text-lg font-black tabular-nums">
                      {activeClimate.sun.sunrise}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-3.5 ${subtleBox}`}>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                      <Sun className="h-4 w-4" />
                      <span>ذروة الشمس</span>
                    </div>
                    <div className="mt-1 font-display text-lg font-black tabular-nums">
                      {activeClimate.sun.solarNoon}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-3.5 ${subtleBox}`}>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-orange-600 dark:text-orange-300">
                      <Sunset className="h-4 w-4" />
                      <span>الغروب</span>
                    </div>
                    <div className="mt-1 font-display text-lg font-black tabular-nums">
                      {activeClimate.sun.sunset}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-3.5 ${subtleBox}`}>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-600 dark:text-teal-300">
                      <CloudFog className="h-4 w-4" />
                      <span>مدة النهار</span>
                    </div>
                    <div className="mt-1 font-display text-lg font-black tabular-nums">
                      {activeClimate.sun.dayLengthLabel}
                    </div>
                  </div>
                </div>

                {/* Live Telemetry + Orientation Note */}
                <div
                  className={`rounded-2xl border p-4 text-xs leading-relaxed ${
                    darkMode
                      ? 'border-emerald-800/80 bg-emerald-950/50 text-emerald-100/85'
                      : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-950'
                  }`}
                >
                  <div className="mb-2 flex flex-wrap items-center gap-4 font-bold tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Droplets className="h-3.5 w-3.5 text-emerald-500" />
                      رطوبة: {activeClimate.humidityPct}%
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wind className="h-3.5 w-3.5 text-emerald-500" />
                      رياح: {activeClimate.windKmh} كم/س
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CloudFog className="h-3.5 w-3.5 text-teal-500" />
                      مؤشر الضباب: {activeClimate.fogIndexPct}% ({activeClimate.fogLabel})
                    </span>
                  </div>
                  <p className="font-semibold">{activeClimate.sun.orientationNote}</p>
                </div>

                {/* 5-Day Forecast Strip */}
                {activeClimate.forecast5d.length > 0 && (
                  <div className="grid grid-cols-5 gap-2">
                    {activeClimate.forecast5d.map((day, idx) => (
                      <div
                        key={day.date}
                        className={`rounded-2xl border p-2.5 text-center ${subtleBox}`}
                      >
                        <div className="text-[11px] font-extrabold text-slate-500 dark:text-emerald-200/70">
                          {formatShortArabicDay(day.date, idx)}
                        </div>
                        <div className="my-1 text-lg leading-none">{day.weatherEmoji}</div>
                        <div className="font-display text-xs font-black tabular-nums">
                          <span>{Math.round(day.tempMaxC)}°</span>
                          <span className="mx-0.5 text-slate-400">/</span>
                          <span className="text-slate-500 dark:text-emerald-200/60">
                            {Math.round(day.tempMinC)}°
                          </span>
                        </div>
                        {day.rainProbPct > 0 && (
                          <div className="mt-0.5 text-[10px] font-bold text-teal-600 dark:text-teal-300 tabular-nums">
                            💧 {day.rainProbPct}%
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right: Arabic Wikipedia Live City Encyclopedia Guide */}
          <div className={`asir-card border p-6 lg:col-span-5 flex flex-col justify-between gap-4 ${cardSurface}`}>
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-3 py-1 text-[11px] font-extrabold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                  <BookOpen className="h-3.5 w-3.5" />
                  دليل الموقع الموسوعي · ويكيبيديا العربية
                </span>
                {wikiGuide?.cached && (
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    ⚡ Rust Cache
                  </span>
                )}
              </div>

              {loadingWiki || !wikiGuide ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs font-bold text-slate-500">
                  <RefreshCw className="h-4 w-4 animate-spin text-emerald-500" />
                  <span>جاري جلب النبذة الموثقة من ويكيبيديا العربية...</span>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    {wikiGuide.thumbnailUrl && (
                      <img
                        src={wikiGuide.thumbnailUrl}
                        alt={wikiGuide.title}
                        className="h-24 w-24 shrink-0 rounded-2xl object-cover border border-emerald-200/70 shadow-sm dark:border-emerald-800"
                      />
                    )}
                    <div className="space-y-1">
                      <h3 className="font-display text-2xl font-black">{wikiGuide.title}</h3>
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {wikiGuide.description}
                      </p>
                    </div>
                  </div>

                  <p
                    className={`text-sm leading-relaxed ${
                      darkMode ? 'text-emerald-100/80' : 'text-slate-600'
                    }`}
                  >
                    {wikiGuide.extract}
                  </p>
                </div>
              )}
            </div>

            {wikiGuide && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-950/[0.06] pt-4 dark:border-emerald-900/70">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-emerald-200/55">
                  المصدر: {wikiGuide.source}
                </span>
                <a
                  href={wikiGuide.articleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#07261D] px-4 py-2 text-xs font-bold text-white hover:bg-[#0C3C2E] transition-colors"
                >
                  <span>اقرأ المقال الكامل</span>
                  <ExternalLink className="h-3.5 w-3.5 text-emerald-300" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

interface PropertyLiveIntelPanelProps {
  property: PropertyItem;
  darkMode: boolean;
}

export const PropertyLiveIntelPanel: React.FC<PropertyLiveIntelPanelProps> = ({
  property,
  darkMode,
}) => {
  const [climate, setClimate] = useState<LiveClimateIntel | null>(null);
  const [wiki, setWiki] = useState<WikiCityGuide | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      rustLiveClimate(property.lat, property.lng, property.orientation),
      rustLiveWiki(property.cityId),
    ]).then(([c, w]) => {
      if (!cancelled) {
        setClimate(c);
        setWiki(w);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [property.id, property.lat, property.lng, property.orientation, property.cityId]);

  const boxClass = darkMode
    ? 'border-emerald-900/70 bg-[#081A14]'
    : 'border-emerald-200/70 bg-[#F4FBF7]';

  return (
    <div
      className={`rounded-2xl border p-5 space-y-4 ${
        darkMode
          ? 'border-emerald-800/70 bg-gradient-to-br from-[#0A231B] to-[#081914]'
          : 'border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-white to-green-50/40'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-500" />
          <h3 className="font-display text-base font-extrabold">
            الطقس الحي، بوصلة الشمس والضباب، ونبذة {property.cityName}
          </h3>
        </div>
        <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300">
          Open-Meteo · Sunrise-Sunset · ويكيبيديا
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-xs font-bold text-slate-500">
          <RefreshCw className="h-4 w-4 animate-spin text-emerald-500" />
          <span>جاري تحليل مناخ وموقع العقار لحظياً عبر Rust...</span>
        </div>
      ) : (
        <>
          {climate && (
            <div className="space-y-3">
              {/* Live Weather + Fog + AQI + Sun Times */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className={`rounded-xl border p-3 ${boxClass}`}>
                  <span className="text-[10px] font-bold text-slate-500 block">الطقس الآن</span>
                  <div className="mt-1 flex items-center gap-1.5 font-display text-base font-black tabular-nums">
                    <span>{climate.weatherEmoji}</span>
                    <span>{climate.temperatureC}°م</span>
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {climate.weatherLabel}
                  </span>
                </div>

                <div className={`rounded-xl border p-3 ${boxClass}`}>
                  <span className="text-[10px] font-bold text-slate-500 block">مؤشر الضباب</span>
                  <div className="mt-1 font-display text-base font-black tabular-nums text-teal-600 dark:text-teal-300">
                    {climate.fogIndexPct}%
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500">
                    رطوبة {climate.humidityPct}% · رياح {climate.windKmh} كم/س
                  </span>
                </div>

                <div className={`rounded-xl border p-3 ${boxClass}`}>
                  <span className="text-[10px] font-bold text-slate-500 block">نقاء الهواء (AQI)</span>
                  <div className="mt-1 font-display text-base font-black tabular-nums text-emerald-600 dark:text-emerald-300">
                    {climate.europeanAqi}
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500">
                    {climate.aqiLabel}
                  </span>
                </div>

                <div className={`rounded-xl border p-3 ${boxClass}`}>
                  <span className="text-[10px] font-bold text-slate-500 block">الشروق / الغروب</span>
                  <div className="mt-1 font-display text-xs font-black tabular-nums">
                    ☀️ {climate.sun.sunrise} · 🌇 {climate.sun.sunset}
                  </div>
                  <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-300">
                    النهار: {climate.sun.dayLengthLabel}
                  </span>
                </div>
              </div>

              {/* Alpine Solar Orientation Note */}
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold leading-relaxed ${
                  darkMode
                    ? 'border-amber-900/60 bg-amber-950/30 text-amber-200'
                    : 'border-amber-200/80 bg-amber-50/70 text-amber-950'
                }`}
              >
                🧭 <strong>تحليل شمس الواجهة:</strong> {climate.sun.orientationNote}
              </div>

              {/* 5-day mini forecast */}
              {climate.forecast5d.length > 0 && (
                <div className="grid grid-cols-5 gap-2">
                  {climate.forecast5d.map((d, i) => (
                    <div key={d.date} className={`rounded-xl border p-2 text-center ${boxClass}`}>
                      <div className="text-[10px] font-bold text-slate-500">
                        {formatShortArabicDay(d.date, i)}
                      </div>
                      <div className="text-base my-0.5">{d.weatherEmoji}</div>
                      <div className="text-[11px] font-extrabold tabular-nums">
                        {Math.round(d.tempMaxC)}° / {Math.round(d.tempMinC)}°
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Arabic Wikipedia Snippet */}
          {wiki && (
            <div className={`rounded-xl border p-3.5 ${boxClass}`}>
              <div className="flex items-start gap-3">
                {wiki.thumbnailUrl && (
                  <img
                    src={wiki.thumbnailUrl}
                    alt={wiki.title}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover border border-emerald-200/60"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-black inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-emerald-500" />
                      عن {wiki.title} (ويكيبيديا العربية)
                    </span>
                    <a
                      href={wiki.articleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      <span>المقال</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p
                    className={`text-[11px] leading-relaxed line-clamp-3 ${
                      darkMode ? 'text-emerald-100/75' : 'text-slate-600'
                    }`}
                  >
                    {wiki.extract}
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
