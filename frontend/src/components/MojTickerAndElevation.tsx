import React from 'react';
import { TrendingUp, Mountain, CloudFog, Activity, Flame } from 'lucide-react';
import { ASIR_CITIES, CityId } from '../data/asirData';

interface MojTickerAndElevationProps {
  selectedCity: CityId;
  onSelectCity: (city: CityId) => void;
  darkMode: boolean;
}

export const MojTickerAndElevation: React.FC<MojTickerAndElevationProps> = ({
  selectedCity,
  onSelectCity,
  darkMode,
}) => {
  const ordered = [...ASIR_CITIES].sort((a, b) => a.corridorOrder - b.corridorOrder);

  return (
    <div className="space-y-6 py-5">
      {/* Live MOJ Ticker Strip */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div
          className={`asir-card grid grid-cols-1 gap-4 border p-5 sm:grid-cols-2 lg:grid-cols-4 ${
            darkMode
              ? 'border-emerald-900/70 bg-[#0B221B] text-emerald-50'
              : 'border-emerald-950/[0.07] bg-white ring-1 ring-inset ring-white text-[#0F172A]'
          }`}
        >
          <div className="flex items-center justify-between gap-3 sm:border-l sm:border-emerald-100 sm:pl-4 dark:sm:border-emerald-900/70">
            <div>
              <span className="text-xs font-semibold text-slate-500 block">
                متوسط العدل — النماص
              </span>
              <span className="font-display text-xl font-black tabular-nums">
                4,250 ر.س/م²
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/90 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 tabular-nums">
              <TrendingUp className="h-3.5 w-3.5" />
              +15.2%
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 lg:border-l lg:border-emerald-100 lg:pl-4 dark:lg:border-emerald-900/70">
            <div>
              <span className="text-xs font-semibold text-slate-500 block">
                متوسط العدل — أبها
              </span>
              <span className="font-display text-xl font-black tabular-nums">
                4,480 ر.س/م²
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-green-100/90 px-3 py-1 text-xs font-extrabold text-green-800 dark:bg-green-950 dark:text-green-300 tabular-nums">
              <TrendingUp className="h-3.5 w-3.5" />
              +10.6%
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 sm:border-l sm:border-emerald-100 sm:pl-4 dark:sm:border-emerald-900/70">
            <div>
              <span className="text-xs font-semibold text-slate-500 block">
                صفقات عسير اليومية
              </span>
              <span className="font-display text-xl font-black tabular-nums">
                154 صفقة موثقة
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/70 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 tabular-nums">
              <Activity className="h-3.5 w-3.5 text-emerald-500" />
              86.8 م ر.س
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-slate-500 block">
                أعلى زخم نمو ربعي
              </span>
              <span className="font-display text-xl font-black">
                رجال ألمع والنماص
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/70 px-3 py-1 text-xs font-extrabold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              ذروة سياحية
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Sarawat Mountain Elevation & Summer Climate Ribbon */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div
          className={`asir-card border p-6 ${
            darkMode
              ? 'border-emerald-900/70 bg-[#0B221B] text-emerald-50'
              : 'border-emerald-950/[0.07] bg-white ring-1 ring-inset ring-white text-[#0F172A]'
          }`}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-1 text-[11px] font-extrabold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                البروفايل الطبوغرافي والمناخي لمحور السروات
              </span>
              <h2 className="mt-2 font-display text-xl font-black">
                مقارنة الارتفاع الجبلي، اعتدال الصيف، وأيام الضباب عبر مدن عسير الست
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              انقر على أي مدينة لتصفية الخريطة والعقارات فوراً
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {ordered.map((city) => {
              const isSelected = selectedCity === city.id;
              const heightPct = Math.round(((city.elevationM - 1300) / 1400) * 100);
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onSelectCity(isSelected ? 'all' : city.id)}
                  className={`group relative flex flex-col justify-between rounded-[22px] border p-4 text-right transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? 'border-emerald-400 bg-gradient-to-b from-emerald-50 to-green-50/70 ring-2 ring-emerald-400/35 shadow-md dark:from-emerald-950 dark:to-emerald-900/40'
                      : darkMode
                        ? 'border-emerald-900/60 bg-[#081A14] hover:border-emerald-700 hover:-translate-y-0.5'
                        : 'border-emerald-950/[0.07] bg-[#F8FCFA] hover:bg-white hover:border-emerald-300 hover:shadow-lg hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-black">
                      {city.name}
                    </span>
                    <span className="rounded-full bg-emerald-100/90 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 tabular-nums">
                      {city.summerTempC}°م
                    </span>
                  </div>

                  {/* Altitude Bar Visual */}
                  <div className="my-3.5 flex items-end gap-2.5">
                    <div className="h-14 w-3 overflow-hidden rounded-full bg-emerald-100/90 dark:bg-emerald-950 flex items-end">
                      <div
                        className="w-full rounded-full bg-gradient-to-t from-emerald-500 via-green-400 to-emerald-300 transition-all duration-500"
                        style={{ height: `${Math.max(25, Math.min(100, heightPct))}%` }}
                      />
                    </div>
                    <div>
                      <div className="inline-flex items-center gap-1 text-xs font-extrabold tabular-nums">
                        <Mountain className="h-3.5 w-3.5 text-emerald-500" />
                        {city.elevationM.toLocaleString('en-US')} م
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                        <CloudFog className="h-3 w-3 text-teal-500" />
                        {city.fogDaysPerYear} يوم ضباب
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-emerald-100/90 pt-2.5 text-[11px] dark:border-emerald-900/60">
                    <span className="text-slate-500">متوسط المتر</span>
                    <span className="font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {city.avgPricePerSqm.toLocaleString('en-US')} ر.س
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
