import React, { useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  Download,
  Activity,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import {
  ASIR_CITIES,
  CityId,
  DISTRICT_ZONES,
  INITIAL_MOJ_DEALS,
  MOJ_MONTHLY_TRENDS,
  MojDealRecord,
} from '../data/asirData';
import { formatSAR } from '../utils/spatialUtils';
import { rustSimulateMojDeal } from '../api/rustBackend';

interface MojLiveDashboardProps {
  darkMode: boolean;
}

export const MojLiveDashboard: React.FC<MojLiveDashboardProps> = ({ darkMode }) => {
  const [deals, setDeals] = useState<MojDealRecord[]>(INITIAL_MOJ_DEALS);
  const [filterCity, setFilterCity] = useState<CityId>('all');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>(() =>
    new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  const simulateFreshDeal = async () => {
    setIsRefreshing(true);
    const rustDeal = await rustSimulateMojDeal();
    const zone = DISTRICT_ZONES[Math.floor(Math.random() * DISTRICT_ZONES.length)];
    const area = Math.round((480 + Math.random() * 820) / 10) * 10;
    const variance = 0.93 + Math.random() * 0.12;
    const pricePerSqm = Math.round((zone.avgPricePerSqm * variance) / 10) * 10;
    const categories: MojDealRecord['category'][] = ['سكني', 'تجاري', 'سياحي', 'سكني'];
    const newDeal: MojDealRecord = rustDeal ?? {
      id: `MOJ-ASR-${Math.floor(94825 + Math.random() * 900)}`,
      cityId: zone.cityId,
      cityName: zone.cityName,
      district: zone.name.split('—')[1]?.trim() ?? zone.name,
      category: categories[Math.floor(Math.random() * categories.length)],
      areaSqm: area,
      pricePerSqm,
      totalValue: area * pricePerSqm,
      districtAvgPerSqm: zone.avgPricePerSqm,
      timestampLabel: 'الآن (محدث لحظياً)',
      isNew: true,
    };

    setDeals((prev) => [
      newDeal,
      ...prev.map((d) => ({ ...d, isNew: false })).slice(0, 11),
    ]);
    setLastUpdated(
      new Date().toLocaleTimeString('ar-SA', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    setIsRefreshing(false);
  };

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(simulateFreshDeal, 30_000);
    return () => clearInterval(timer);
  }, [autoRefresh]);

  const filteredDeals = useMemo(
    () => (filterCity === 'all' ? deals : deals.filter((d) => d.cityId === filterCity)),
    [deals, filterCity]
  );

  const districtBarData = useMemo(
    () =>
      DISTRICT_ZONES.map((z) => ({
        name: z.name.replace(' — ', ' (').slice(0, 16) + ')',
        deals: z.deals30d,
      })),
    []
  );

  const handleExportCsv = () => {
    const header = [
      'مرجع الصفقة',
      'المدينة',
      'الحي',
      'التصنيف',
      'المساحة (م²)',
      'سعر المتر',
      'قيمة الصفقة',
      'التوقيت',
    ];
    const rows = filteredDeals.map((d) => [
      d.id,
      d.cityName,
      d.district,
      d.category,
      d.areaSqm,
      d.pricePerSqm,
      d.totalValue,
      d.timestampLabel,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qimam-asir-moj-deals.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cardClass = darkMode
    ? 'border-emerald-900/70 bg-[#0B221B] text-emerald-50'
    : 'border-emerald-950/[0.07] bg-white ring-1 ring-inset ring-white text-[#0A1F18]';

  return (
    <section
      id="moj-indicator"
      className={`py-14 border-t transition-colors ${
        darkMode ? 'border-emerald-950 bg-[#061510]' : 'border-emerald-950/[0.06] bg-[#F5FAF7]'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <Activity className="h-3.5 w-3.5" />
              <span>مؤشر الصفقات العقارية — وزارة العدل (البورصة العقارية)</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-black sm:text-3xl">
              لوحة مؤشر العدل والسيولة العقارية الحية
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold tabular-nums ${
                darkMode
                  ? 'border-emerald-900 bg-[#0B221B] text-emerald-200'
                  : 'border-emerald-950/[0.08] bg-white text-slate-600'
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-emerald-500" />
              توقيت الرياض: {lastUpdated}
            </span>

            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                autoRefresh
                  ? 'border-emerald-300 bg-emerald-100/80 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : darkMode
                    ? 'border-emerald-900 bg-[#0B221B] text-slate-400'
                    : 'border-emerald-950/[0.08] bg-white text-slate-500'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>تحديث تلقائي كل 30 ث</span>
            </button>

            <button
              type="button"
              onClick={simulateFreshDeal}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-l from-emerald-400 to-green-400 px-4 py-2 text-xs font-extrabold text-emerald-950 shadow-sm shadow-emerald-400/35 hover:brightness-105 transition-all cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>تحديث لحظي</span>
            </button>
          </div>
        </div>

        {/* Chart 1: 2026 Monthly Price Trends */}
        <div className={`asir-card border p-6 ${cardClass}`}>
          <div className="mb-4">
            <h3 className="font-display text-lg font-extrabold">
              مسار متوسط سعر المتر الموثق في عسير خلال 2026 (ر.س/م²)
            </h3>
            <p className="text-xs text-slate-500">
              تطور شهري مقارن للمدن الست عبر محور السروات
            </p>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={MOJ_MONTHLY_TRENDS} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#12362a' : '#e6f4ec'} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: darkMode ? '#a7f3d0' : '#475569' }} />
                <YAxis
                  domain={[2800, 4700]}
                  tick={{ fontSize: 12, fill: darkMode ? '#a7f3d0' : '#475569' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '16px',
                    border: '1px solid #a7f3d0',
                    backgroundColor: darkMode ? '#071813' : '#ffffff',
                    color: darkMode ? '#ecfdf5' : '#0a1f18',
                    direction: 'rtl',
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="abha" name="أبها" stroke="#22C55E" strokeWidth={2.8} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="namas" name="النماص" stroke="#10B981" strokeWidth={2.8} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="rijal" name="رجال ألمع" stroke="#14B8A6" strokeWidth={2.4} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="balasmar" name="بلسمر" stroke="#65A30D" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="tanomah" name="تنومة" stroke="#F59E0B" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="balahmar" name="بلحمر" stroke="#84CC16" strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: 30-Day Verified Transaction Volume */}
        <div className={`asir-card border p-6 ${cardClass}`}>
          <div className="mb-4">
            <h3 className="font-display text-lg font-extrabold">
              حجم الصفقات الموثقة حسب النطاق (آخر 30 يوماً)
            </h3>
            <p className="text-xs text-slate-500">
              يعكس السيولة العقارية وسرعة إعادة البيع في أحياء عسير الرئيسية
            </p>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtBarData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <defs>
                  <linearGradient id="asirMintBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4ADE80" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#12362a' : '#e6f4ec'} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: darkMode ? '#a7f3d0' : '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis tick={{ fontSize: 12, fill: darkMode ? '#a7f3d0' : '#475569' }} />
                <Tooltip
                  formatter={(v) => [`${v ?? 0} صفقة`, 'الصفقات']}
                  contentStyle={{
                    borderRadius: '16px',
                    border: '1px solid #a7f3d0',
                    backgroundColor: darkMode ? '#071813' : '#ffffff',
                  }}
                />
                <Bar dataKey="deals" fill="url(#asirMintBar)" radius={[14, 14, 4, 4]} maxBarSize={58} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Transactions Table */}
        <div className={`asir-card overflow-hidden border ${cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 p-5 dark:border-emerald-900/60">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterCity('all')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  filterCity === 'all'
                    ? 'bg-gradient-to-l from-emerald-400 to-green-400 text-emerald-950 shadow-xs'
                    : darkMode
                      ? 'bg-emerald-950 text-emerald-200 hover:bg-emerald-900'
                      : 'bg-emerald-50/70 text-slate-600 hover:bg-emerald-100/70'
                }`}
              >
                جميع المدن
              </button>
              {ASIR_CITIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilterCity(c.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                    filterCity === c.id
                      ? 'bg-gradient-to-l from-emerald-400 to-green-400 text-emerald-950 shadow-xs'
                      : darkMode
                        ? 'bg-emerald-950 text-emerald-200 hover:bg-emerald-900'
                        : 'bg-emerald-50/70 text-slate-600 hover:bg-emerald-100/70'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                darkMode
                  ? 'border-emerald-800 bg-emerald-950 text-emerald-200 hover:bg-emerald-900'
                  : 'border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50'
              }`}
            >
              <Download className="h-3.5 w-3.5 text-emerald-600" />
              <span>تصدير CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-right text-xs">
              <thead>
                <tr
                  className={`border-b text-slate-500 ${
                    darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100 bg-[#F4FBF7]'
                  }`}
                >
                  <th className="p-4 font-extrabold">مرجع الصفقة</th>
                  <th className="p-4 font-extrabold">المدينة والحي</th>
                  <th className="p-4 font-extrabold">التصنيف</th>
                  <th className="p-4 font-extrabold">المساحة (م²)</th>
                  <th className="p-4 font-extrabold">سعر المتر</th>
                  <th className="p-4 font-extrabold">قيمة الصفقة</th>
                  <th className="p-4 font-extrabold">مقارنة بمتوسط الحي</th>
                  <th className="p-4 font-extrabold">التوقيت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-100/60 dark:divide-emerald-900/50">
                {filteredDeals.map((deal) => {
                  const delta = Math.round(
                    ((deal.pricePerSqm - deal.districtAvgPerSqm) / deal.districtAvgPerSqm) * 100
                  );
                  return (
                    <tr
                      key={deal.id}
                      className={`transition-colors ${
                        deal.isNew
                          ? 'bg-emerald-50/90 dark:bg-emerald-950/60'
                          : 'hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30'
                      }`}
                    >
                      <td className="p-4 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        {deal.id}
                      </td>
                      <td className="p-4 font-bold">
                        {deal.cityName} — <span className="font-normal text-slate-500">{deal.district}</span>
                      </td>
                      <td className="p-4">
                        <span className="rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                          {deal.category}
                        </span>
                      </td>
                      <td className="p-4 font-semibold tabular-nums">
                        {deal.areaSqm.toLocaleString('en-US')} م²
                      </td>
                      <td className="p-4 font-extrabold tabular-nums">
                        {deal.pricePerSqm.toLocaleString('en-US')} ر.س
                      </td>
                      <td className="p-4 font-extrabold tabular-nums">
                        {formatSAR(deal.totalValue)}
                      </td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-extrabold tabular-nums ${
                            delta <= 0
                              ? 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {delta <= 0 ? `${delta}% أقل` : `+${delta}% أعلى`}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500">{deal.timestampLabel}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
