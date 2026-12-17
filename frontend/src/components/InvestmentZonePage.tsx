import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  Compass,
  Landmark,
  MapPin,
  Mountain,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PROPERTIES, PropertyItem } from '../data/asirData';
import { formatSAR, formatShortPrice } from '../utils/spatialUtils';
import {
  CityLiveWeatherBadge,
  InvestmentSimResult,
  InvestmentZoneGuide,
  rustInvestmentZones,
  rustSimulateInvestment,
} from '../api/rustBackend';

interface InvestmentZonePageProps {
  onGoHome: () => void;
  onOpenProperty: (prop: PropertyItem) => void;
  onLocateOnMap: (prop: PropertyItem) => void;
  onOpenAdvisor: (prefill?: string) => void;
  weatherByCity: Record<string, CityLiveWeatherBadge>;
  darkMode: boolean;
}

export const InvestmentZonePage: React.FC<InvestmentZonePageProps> = ({
  onGoHome,
  onOpenProperty,
  onLocateOnMap,
  onOpenAdvisor,
  weatherByCity,
  darkMode,
}) => {
  const [zones, setZones] = useState<InvestmentZoneGuide[]>([]);
  const [activeZoneId, setActiveZoneId] = useState<string>('zone-namas-tanomah-585');
  const [loadingZones, setLoadingZones] = useState(true);

  // Interactive Rust Investment Simulator state
  const [budgetSar, setBudgetSar] = useState<number>(1_800_000);
  const [strategy, setStrategy] = useState<'land' | 'chalet' | 'villa' | 'commercial'>('chalet');
  const [horizonYears, setHorizonYears] = useState<number>(5);
  const [simResult, setSimResult] = useState<InvestmentSimResult | null>(null);
  const [simLoading, setSimLoading] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingZones(true);
    rustInvestmentZones().then((res) => {
      if (!cancelled) {
        if (res && res.length > 0) {
          setZones(res);
          setActiveZoneId(res[0].id);
        }
        setLoadingZones(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeZone = useMemo(
    () => zones.find((z) => z.id === activeZoneId) ?? zones[0] ?? null,
    [zones, activeZoneId]
  );

  const zoneProperties = useMemo(() => {
    if (!activeZone) return [];
    return PROPERTIES.filter((p) => activeZone.cityIds.includes(p.cityId));
  }, [activeZone]);

  // Run Rust Investment Simulator whenever inputs change
  useEffect(() => {
    if (!activeZone) return;
    let cancelled = false;
    setSimLoading(true);
    rustSimulateInvestment({
      zoneId: activeZone.id,
      budgetSar,
      strategy,
      horizonYears,
    }).then((res) => {
      if (!cancelled) {
        if (res) setSimResult(res);
        setSimLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeZone, budgetSar, strategy, horizonYears]);

  // Initialize Leaflet Zone Boundary Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [19.035, 42.148],
      zoom: 10,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenTopoMap &copy; OpenStreetMap',
      maxZoom: 17,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [loadingZones]);

  // Render active zone boundary polygon & property markers on the map
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !activeZone) return;

    group.clearLayers();

    const poly = L.polygon(activeZone.polygon, {
      color: '#0A8746',
      weight: 3,
      fillColor: '#16A34A',
      fillOpacity: 0.16,
      dashArray: '8 6',
    })
      .bindTooltip(`${activeZone.name} (${activeZone.areaSqKm} كم²) — ${activeZone.code}`, {
        direction: 'center',
      })
      .addTo(group);

    zoneProperties.forEach((prop) => {
      const icon = L.divIcon({
        className: 'custom-asir-marker',
        html: `<div class="asir-price-pill">
          <span class="tier-dot" style="background:#0A8746"></span>
          <span class="tabular-nums">${formatShortPrice(prop.price)}</span>
        </div>`,
        iconSize: [110, 32],
        iconAnchor: [55, 16],
      });
      const marker = L.marker([prop.lat, prop.lng], { icon }).addTo(group);
      marker.on('click', () => onOpenProperty(prop));
    });

    map.fitBounds(poly.getBounds(), { padding: [26, 26], maxZoom: 11 });
  }, [activeZone, zoneProperties, onOpenProperty]);

  const cardSurface = darkMode
    ? 'border-emerald-900/70 bg-[#0B221B] text-emerald-50'
    : 'border-[#E5EFEA] bg-white text-[#0F172A]';

  const subtleBox = darkMode
    ? 'border-emerald-900/70 bg-[#081A14]'
    : 'border-[#E5EFEA] bg-[#F7FAF8]';

  if (loadingZones || !activeZone) {
    return (
      <section className="asir-hero-mesh min-h-[70vh] flex items-center justify-center py-20">
        <div className="inline-flex items-center gap-3 rounded-full border border-[#C6E8D5] bg-white px-6 py-3 text-sm font-extrabold text-[#0A8746] shadow-sm">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>جاري تحميل دليل النطاقات الاستثمارية من خادم Rust...</span>
        </div>
      </section>
    );
  }

  return (
    <div
      className={`min-h-screen transition-colors ${
        darkMode ? 'bg-[#061510] text-emerald-50' : 'bg-[#F7FAF8] text-[#0F172A]'
      }`}
    >
      {/* 1. Zone Guide Header & Breadcrumb (Bayut Zone Guide Inspired) */}
      <section className="asir-hero-mesh border-b border-[#E5EFEA] dark:border-emerald-950 pt-7 pb-8">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-5">
          {/* Breadcrumb + Zone Selector Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex items-center gap-1 rounded-full border border-[#D7E9DF] bg-white px-3.5 py-1.5 text-[#0F172A] hover:border-[#0A8746] hover:text-[#0A8746] transition-colors cursor-pointer dark:border-emerald-800 dark:bg-[#0B221B] dark:text-emerald-200"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                <span>الرئيسية</span>
              </button>
              <span className="text-slate-400">/</span>
              <span className="text-[#0A8746] dark:text-emerald-400">
                دليل الاستثمار والنطاقات العقارية
              </span>
              <span className="text-slate-400">/</span>
              <span className="rounded-full bg-[#EBF7F0] px-2.5 py-0.5 text-[#0A8746] font-extrabold dark:bg-emerald-950 dark:text-emerald-300">
                {activeZone.code}
              </span>
            </div>

            {/* 4 Asir Investment Zone Switcher Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {zones.map((z) => {
                const isActive = z.id === activeZone.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setActiveZoneId(z.id)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                      isActive
                        ? 'border-[#0A8746] bg-[#0A8746] text-white shadow-sm'
                        : darkMode
                          ? 'border-emerald-900 bg-[#0B221B] text-emerald-100/80 hover:border-emerald-600'
                          : 'border-[#DCEAE2] bg-white text-slate-700 hover:border-[#0A8746] hover:text-[#0A8746]'
                    }`}
                  >
                    {z.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Zone Title + Climate Badges + Advisor CTA */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6E8D5] bg-[#EBF7F0] px-3 py-1 text-xs font-extrabold text-[#0A8746] dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <Landmark className="h-3.5 w-3.5" />
                  {activeZone.zoneTier}
                </span>
                <span className="rounded-full border border-[#D7E9DF] bg-white px-3 py-1 text-xs font-extrabold text-[#0A8746] tabular-nums dark:border-emerald-800 dark:bg-[#0B221B] dark:text-emerald-300">
                  ☀️ الصيف <span dir="ltr">{activeZone.summerRangeC}</span>
                </span>
                <span className="rounded-full border border-blue-200/80 bg-[#EFF6FF] px-3 py-1 text-xs font-extrabold text-[#1D4ED8] tabular-nums dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-300">
                  ❄️ الشتاء <span dir="ltr">{activeZone.winterRangeC}</span>
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight">
                دليل الاستثمار العقاري —{' '}
                <span className="text-[#0A8746] dark:text-emerald-400">{activeZone.name}</span>
              </h1>
              <p
                className={`text-sm sm:text-base font-medium leading-relaxed ${
                  darkMode ? 'text-emerald-100/75' : 'text-slate-600'
                }`}
              >
                {activeZone.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenAdvisor(
                    `أعطني تحليل جدوى استثمارية شامل في ${activeZone.name} (${activeZone.code}) بمتوسط متر أراضي ${activeZone.avgLandPerSqm} ر.س ونمو ${activeZone.annualGrowthPct}%.`
                  )
                }
                className="inline-flex items-center gap-2 rounded-full bg-[#0A8746] hover:bg-[#08703A] px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-[#0A8746]/30 transition-all cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>استشارة استثمارية حول هذا النطاق</span>
              </button>
            </div>
          </div>

          {/* 2. 6 Executive Zone KPI Cards (Bayut Zone Snapshot Style) */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6 pt-2">
            <div className={`asir-card border p-4 ${cardSurface}`}>
              <span className="text-[11px] font-bold text-slate-500 block">المساحة الإجمالية</span>
              <div className="mt-1 font-display text-2xl font-black text-[#0A8746] dark:text-emerald-300 tabular-nums">
                {activeZone.areaSqKm} كم²
              </div>
              <span className="text-[10px] font-bold text-slate-400">
                {activeZone.distanceFromAbhaKm === 0
                  ? 'قلب العاصمة أبها'
                  : `يبعد ${activeZone.distanceFromAbhaKm} كم عن أبها`}
              </span>
            </div>

            <div className={`asir-card border p-4 ${cardSurface}`}>
              <span className="text-[11px] font-bold text-slate-500 block">متوسط متر الأراضي</span>
              <div className="mt-1 font-display text-2xl font-black tabular-nums">
                {activeZone.avgLandPerSqm.toLocaleString('en-US')}
              </div>
              <span className="text-[10px] font-bold text-[#0A8746] dark:text-emerald-400">
                ر.س / م² (مؤشر تنافسي)
              </span>
            </div>

            <div className={`asir-card border p-4 ${cardSurface}`}>
              <span className="text-[11px] font-bold text-slate-500 block">متوسط متر المطوّر</span>
              <div className="mt-1 font-display text-2xl font-black tabular-nums">
                {activeZone.avgBuiltPerSqm.toLocaleString('en-US')}
              </div>
              <span className="text-[10px] font-bold text-slate-400">ر.س / م² (فلل ومنتجعات)</span>
            </div>

            <div className={`asir-card border p-4 ${cardSurface}`}>
              <span className="text-[11px] font-bold text-slate-500 block">النمو السنوي</span>
              <div className="mt-1 font-display text-2xl font-black text-[#0A8746] dark:text-emerald-300 tabular-nums">
                +{activeZone.annualGrowthPct}%
              </div>
              <span className="text-[10px] font-bold text-[#0A8746] dark:text-emerald-400">
                ↗ زخم رؤية 2030
              </span>
            </div>

            <div className={`asir-card border p-4 ${cardSurface}`}>
              <span className="text-[11px] font-bold text-slate-500 block">العائد التأجيري</span>
              <div className="mt-1 font-display text-2xl font-black text-[#0A8746] dark:text-emerald-300 tabular-nums">
                {activeZone.avgRoiPct}%
              </div>
              <span className="text-[10px] font-bold text-slate-400">
                النطاق: {activeZone.tourismRoiRange}
              </span>
            </div>

            <div className={`asir-card border p-4 ${cardSurface}`}>
              <span className="text-[11px] font-bold text-slate-500 block">إشغال الذروة / الاسترداد</span>
              <div className="mt-1 font-display text-2xl font-black tabular-nums">
                {activeZone.summerOccupancyPct}%
              </div>
              <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                استرداد ~{activeZone.paybackYears} سنوات
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Page Sections */}
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {/* 3. Interactive Zone Boundary Map + Executive Overview & Vision 2030 Drivers */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Zone Polygon Map */}
          <div className={`asir-card border p-4 lg:col-span-6 flex flex-col gap-3 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#0A8746]" />
                <h2 className="font-display text-lg font-black">
                  خريطة حدود النطاق ({activeZone.areaSqKm} كم²)
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF7F0] px-3 py-1 text-[11px] font-extrabold text-[#0A8746] dark:bg-emerald-950 dark:text-emerald-300 tabular-nums">
                <Mountain className="h-3.5 w-3.5" />
                الارتفاع: {activeZone.elevationRangeM}
              </span>
            </div>
            <div
              ref={mapContainerRef}
              className="h-[370px] w-full overflow-hidden rounded-2xl border border-[#DCEAE2] dark:border-emerald-900"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold text-slate-500">
              <span>انقر على أي فقاعة سعر داخل النطاق لفتح صفحة العقار مباشرة.</span>
              <span className="text-[#0A8746] dark:text-emerald-400 tabular-nums">
                {zoneProperties.length} فرص موثقة داخل النطاق حالياً
              </span>
            </div>
          </div>

          {/* Executive Overview + Vision 2030 + Highlights & Risks */}
          <div className={`asir-card border p-6 lg:col-span-6 flex flex-col justify-between gap-5 ${cardSurface}`}>
            <div className="space-y-4">
              <div>
                <span className="text-xs font-extrabold text-[#0A8746] dark:text-emerald-400">
                  نبذة المنطقة والموقع الاستراتيجي
                </span>
                <h2 className="mt-1 font-display text-2xl font-black">
                  لماذا الاستثمار في {activeZone.name}؟
                </h2>
                <p
                  className={`mt-2.5 text-sm leading-relaxed ${
                    darkMode ? 'text-emerald-100/80' : 'text-slate-600'
                  }`}
                >
                  {activeZone.overview}
                </p>
              </div>

              {/* Vision 2030 Drivers */}
              <div className={`rounded-2xl border p-4 space-y-2 ${subtleBox}`}>
                <h3 className="font-display text-sm font-black text-[#0A8746] dark:text-emerald-300">
                  🚀 محفزات رؤية السعودية 2030 في هذا النطاق
                </h3>
                <ul className="space-y-1.5 text-xs font-semibold leading-relaxed">
                  {activeZone.vision2030Drivers.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0A8746] mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Strengths vs Due Diligence */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#D7E9DF] bg-[#EBF7F0]/70 p-3.5 dark:border-emerald-800/70 dark:bg-emerald-950/40">
                  <div className="mb-1.5 text-xs font-black text-[#0A8746] dark:text-emerald-300">
                    ✅ أبرز نقاط القوة الاستثمارية
                  </div>
                  <ul className="space-y-1 text-[11px] font-semibold leading-relaxed text-slate-700 dark:text-emerald-100/80">
                    {activeZone.investorHighlights.slice(0, 3).map((h, i) => (
                      <li key={i}>• {h}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/30">
                  <div className="mb-1.5 flex items-center gap-1 text-xs font-black text-amber-800 dark:text-amber-300">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>توصيات العناية الواجبة</span>
                  </div>
                  <ul className="space-y-1 text-[11px] font-semibold leading-relaxed text-amber-950/85 dark:text-amber-200/80">
                    {activeZone.riskNotes.map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Historical & 2030 Price Forecast Chart + Price Breakdown Table (Bayut Core Feature) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Recharts AreaChart 2022–2030 */}
          <div className={`asir-card border p-6 lg:col-span-6 space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-black">
                  مسار أسعار المتر التاريخي وتوقعات 2030
                </h2>
                <p className="text-xs font-semibold text-slate-500">
                  مقارنة تطور سعر المتر للأراضي الخام مقابل العقار المطوّر (ر.س/م²)
                </p>
              </div>
              <span className="rounded-full bg-[#EBF7F0] px-3 py-1 text-[11px] font-extrabold text-[#0A8746] dark:bg-emerald-950 dark:text-emerald-300">
                * توقعات نموذج Rust
              </span>
            </div>

            <div className="h-[290px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activeZone.yearlyTrends}>
                  <defs>
                    <linearGradient id="builtGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0A8746" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0A8746" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="landGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#134e4a' : '#e5efea'} />
                  <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="builtPerSqm"
                    name="العقار المطوّر (ر.س/م²)"
                    stroke="#0A8746"
                    strokeWidth={2.5}
                    fill="url(#builtGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="landPerSqm"
                    name="الأراضي الخام (ر.س/م²)"
                    stroke="#0EA5E9"
                    strokeWidth={2.5}
                    fill="url(#landGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Property Type Price Breakdown Table */}
          <div className={`asir-card border p-6 lg:col-span-6 space-y-4 overflow-x-auto ${cardSurface}`}>
            <div>
              <h2 className="font-display text-lg font-black">
                متوسط الأسعار والعوائد حسب نوع العقار
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                مؤشرات العرض والصفقات الموثقة داخل {activeZone.name} لعام 2026
              </p>
            </div>

            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E5EFEA] dark:border-emerald-900 text-slate-500">
                  <th className="py-3 font-extrabold">نوع العقار</th>
                  <th className="py-3 font-extrabold">متوسط المساحة</th>
                  <th className="py-3 font-extrabold">سعر المتر</th>
                  <th className="py-3 font-extrabold">متوسط السعر</th>
                  <th className="py-3 font-extrabold">العائد</th>
                  <th className="py-3 font-extrabold">حالة الطلب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EFEA] dark:divide-emerald-900/60 tabular-nums">
                {activeZone.priceBreakdown.map((row) => (
                  <tr key={row.propertyType} className="hover:bg-[#F7FAF8] dark:hover:bg-emerald-950/40">
                    <td className="py-3.5 font-display font-extrabold">{row.propertyType}</td>
                    <td className="py-3.5 text-slate-600 dark:text-emerald-200/80">
                      {row.avgAreaSqm.toLocaleString('en-US')} م²
                    </td>
                    <td className="py-3.5 font-extrabold text-[#0A8746] dark:text-emerald-300">
                      {row.avgPricePerSqm.toLocaleString('en-US')} ر.س
                    </td>
                    <td className="py-3.5 font-bold">{formatShortPrice(row.avgTotalPrice)}</td>
                    <td className="py-3.5 font-black text-[#0A8746] dark:text-emerald-300">
                      {row.expectedRoiPct}%
                    </td>
                    <td className="py-3.5">
                      <span className="rounded-full bg-[#EBF7F0] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0A8746] dark:bg-emerald-950 dark:text-emerald-300">
                        {row.demandLevel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5. Amenities & Infrastructure Scorecards (Bayut Google Places Style) */}
        <div className={`asir-card border p-6 space-y-4 ${cardSurface}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-black">
                البنية التحتية والمرافق الحيوية في {activeZone.name}
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                تغطية المنتزهات، التعليم والجامعات، المستشفيات، المطاعم والمقاهي، ومحاور الطرق
              </p>
            </div>
            <span className="rounded-full bg-[#EBF7F0] px-3 py-1 text-xs font-extrabold text-[#0A8746] dark:bg-emerald-950 dark:text-emerald-300">
              مؤشر جودة الحياة والمرافق
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeZone.amenities.map((am) => (
              <div key={am.id} className={`rounded-2xl border p-4 space-y-2.5 ${subtleBox}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{am.emoji}</span>
                    <span className="font-display text-sm font-black">{am.label}</span>
                  </div>
                  <span className="rounded-full bg-white border border-[#D7E9DF] px-2.5 py-0.5 text-xs font-black text-[#0A8746] tabular-nums dark:border-emerald-800 dark:bg-[#0B221B] dark:text-emerald-300">
                    {am.count} موقع
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCEAE2] dark:bg-emerald-950">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#0A8746] to-[#16A34A]"
                    style={{ width: `${am.scorePct}%` }}
                  />
                </div>
                <p className="text-xs font-medium text-slate-600 dark:text-emerald-100/75 leading-relaxed">
                  {am.highlights}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 6. Interactive Rust Investment Feasibility Simulator */}
        <div className={`asir-card border p-6 space-y-5 ${cardSurface}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EBF7F0] text-[#0A8746] dark:bg-emerald-950 dark:text-emerald-300">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-black">
                  محاكي الجدوى الاستثمارية في {activeZone.name}
                </h2>
                <p className="text-xs font-semibold text-slate-500">
                  احسب العائد الإيجاري والنمو الرأسمالي المتوقع عبر محرك Rust (`POST /api/investment/simulate`)
                </p>
              </div>
            </div>
            {simLoading && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A8746]">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                جاري الحساب...
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Simulator Controls */}
            <div className={`rounded-2xl border p-5 lg:col-span-5 space-y-4 ${subtleBox}`}>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
                  <span>ميزانية الاستثمار</span>
                  <span className="font-display text-base font-black text-[#0A8746] dark:text-emerald-300 tabular-nums">
                    {formatSAR(budgetSar)}
                  </span>
                </div>
                <input
                  type="range"
                  min={500_000}
                  max={5_000_000}
                  step={100_000}
                  value={budgetSar}
                  onChange={(e) => setBudgetSar(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
                <div className="mt-1 flex justify-between text-[10px] font-bold text-slate-400 tabular-nums">
                  <span>500 ألف</span>
                  <span>2.5 مليون</span>
                  <span>5 مليون ر.س</span>
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-extrabold">استراتيجية الاستثمار</span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'chalet', label: '🏕️ شاليه / نُزل سياحي' },
                      { id: 'land', label: '📐 أرض خام (نمو رأسمالي)' },
                      { id: 'villa', label: '🏡 فيلا جبلية' },
                      { id: 'commercial', label: '🏢 تجاري / مقاهي' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStrategy(st.id)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold text-right transition-all cursor-pointer ${
                        strategy === st.id
                          ? 'border-[#0A8746] bg-[#0A8746] text-white shadow-sm'
                          : darkMode
                            ? 'border-emerald-900 bg-[#0B221B] text-emerald-100'
                            : 'border-[#DCEAE2] bg-white text-slate-700 hover:border-[#0A8746]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-extrabold">أفق الاستثمار (المدة)</span>
                <div className="grid grid-cols-3 gap-2">
                  {[3, 5, 10].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setHorizonYears(yr)}
                      className={`rounded-xl border py-2 text-xs font-extrabold transition-all cursor-pointer tabular-nums ${
                        horizonYears === yr
                          ? 'border-[#0A8746] bg-[#0A8746] text-white shadow-sm'
                          : darkMode
                            ? 'border-emerald-900 bg-[#0B221B] text-emerald-100'
                            : 'border-[#DCEAE2] bg-white text-slate-700 hover:border-[#0A8746]'
                      }`}
                    >
                      {yr} سنوات
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Simulator Results */}
            <div className="lg:col-span-7 space-y-4">
              {simResult && (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl bg-[#0A8746] p-4 text-white shadow-sm">
                      <span className="text-[11px] text-emerald-100 block">إجمالي الربح الصافي</span>
                      <div className="mt-1 font-display text-lg font-black tabular-nums">
                        {formatShortPrice(simResult.totalNetProfit)}
                      </div>
                      <span className="text-[10px] font-bold text-emerald-100 tabular-nums">
                        عائد كلي +{simResult.totalRoiPct}%
                      </span>
                    </div>

                    <div className={`rounded-2xl border p-4 ${subtleBox}`}>
                      <span className="text-[11px] text-slate-500 block">الدخل السنوي الصافي</span>
                      <div className="mt-1 font-display text-lg font-black text-[#0A8746] dark:text-emerald-300 tabular-nums">
                        {simResult.annualNetIncome > 0
                          ? formatShortPrice(simResult.annualNetIncome)
                          : 'نمو رأسمالي'}
                      </div>
                      <span className="text-[10px] font-bold text-slate-400">
                        {simResult.annualizedReturnPct}% سنوياً مركب
                      </span>
                    </div>

                    <div className={`rounded-2xl border p-4 ${subtleBox}`}>
                      <span className="text-[11px] text-slate-500 block">
                        القيمة بعد {simResult.horizonYears} سنوات
                      </span>
                      <div className="mt-1 font-display text-lg font-black tabular-nums">
                        {formatShortPrice(simResult.projectedAssetValue)}
                      </div>
                      <span className="text-[10px] font-bold text-[#0A8746] dark:text-emerald-400 tabular-nums">
                        +{formatShortPrice(simResult.capitalGain)} نمو أصل
                      </span>
                    </div>

                    <div className={`rounded-2xl border p-4 ${subtleBox}`}>
                      <span className="text-[11px] text-slate-500 block">المساحة التقديرية</span>
                      <div className="mt-1 font-display text-lg font-black tabular-nums">
                        {simResult.estimatedAreaSqm.toLocaleString('en-US')} م²
                      </div>
                      <span className="text-[10px] font-bold text-slate-400">وفق متوسط النطاق</span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#D7E9DF] bg-[#EBF7F0] p-4 text-xs font-bold leading-relaxed text-[#0F172A] dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100">
                    <TrendingUp className="inline-block h-4 w-4 text-[#0A8746] ml-1.5" />
                    {simResult.recommendation}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 7. Verified Available Properties in This Investment Zone */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-black">
                فرص عقارية موثّقة متاحة الآن في {activeZone.name} ({zoneProperties.length})
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                اضغط على أي فرصة للانتقال إلى صفحتها المستقلة مع حاسبة التمويل والطقس الحي
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {zoneProperties.map((prop) => {
              const cw = weatherByCity[prop.cityId];
              return (
                <div
                  key={prop.id}
                  className={`asir-card asir-card-hover overflow-hidden border flex flex-col justify-between ${cardSurface}`}
                >
                  <div>
                    <div
                      onClick={() => onOpenProperty(prop)}
                      className="relative h-48 w-full overflow-hidden bg-[#0E3B2E] cursor-pointer"
                    >
                      {prop.image ? (
                        <img
                          src={prop.image}
                          alt={prop.title}
                          className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0A8746] to-[#0F5132] text-white p-4 text-center">
                          <span className="text-xs font-bold tracking-widest text-emerald-100">
                            {prop.surveyCode}
                          </span>
                          <span className="mt-1 font-display text-lg font-black">
                            أرض استثمارية · {prop.areaSqm.toLocaleString('en-US')} م²
                          </span>
                        </div>
                      )}
                      {cw && (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-[#C6E8D5] bg-white/95 px-3 py-1 text-[10px] font-extrabold text-[#0A8746] shadow-sm tabular-nums">
                          <span>
                            {cw.weatherEmoji} {cw.temperatureC}°م
                          </span>
                          <span>·</span>
                          <span>🌫️ {cw.fogIndexPct}%</span>
                        </span>
                      )}
                      <span className="absolute bottom-3 right-3 rounded-full bg-[#0A8746] px-3 py-1 text-xs font-black text-white shadow tabular-nums">
                        عائد {prop.expectedRoiPct}%
                      </span>
                    </div>

                    <div className="p-5 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A8746] dark:text-emerald-400">
                        <Building2 className="h-3.5 w-3.5" />
                        <span>
                          {prop.cityName} · {prop.type}
                        </span>
                      </div>
                      <h3
                        onClick={() => onOpenProperty(prop)}
                        className="font-display text-lg font-black leading-snug cursor-pointer hover:text-[#0A8746] transition-colors"
                      >
                        {prop.title}
                      </h3>
                      <p className="text-xs text-slate-500">{prop.district}</p>
                      <div className="flex items-baseline justify-between border-t border-[#E5EFEA] pt-3 dark:border-emerald-900">
                        <span className="font-display text-xl font-black text-[#0A8746] dark:text-emerald-300 tabular-nums">
                          {formatSAR(prop.price)}
                        </span>
                        <span className="text-xs font-bold text-slate-500 tabular-nums">
                          {prop.areaSqm.toLocaleString('en-US')} م²
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 px-5 pb-5">
                    <button
                      type="button"
                      onClick={() => onOpenProperty(prop)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0A8746] hover:bg-[#08703A] py-2.5 text-xs font-extrabold text-white transition-colors cursor-pointer"
                    >
                      <span>عرض صفحة العقار</span>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onLocateOnMap(prop)}
                      title="عرض على الخريطة"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCEAE2] bg-white text-[#0A8746] hover:bg-[#EBF7F0] transition-colors cursor-pointer dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    >
                      <MapPin className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
