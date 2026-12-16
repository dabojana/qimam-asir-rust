import React from 'react';
import {
  BarChart3,
  Map,
  Activity,
  GitCompareArrows,
  Calculator,
  Mountain,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface AnalyticsPageHeaderProps {
  compareCount: number;
  onGoHome: () => void;
  onJumpTo: (sectionId: string) => void;
  onOpenAdvisor: () => void;
  darkMode: boolean;
}

export const AnalyticsPageHeader: React.FC<AnalyticsPageHeaderProps> = ({
  compareCount,
  onGoHome,
  onJumpTo,
  onOpenAdvisor,
  darkMode,
}) => {
  return (
    <section
      className={`asir-hero-mesh pt-8 pb-6 border-b transition-colors ${
        darkMode
          ? 'border-emerald-950 bg-[#061510]'
          : 'border-emerald-950/[0.06] bg-[#F5FAF7]'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onGoHome}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                  darkMode
                    ? 'border-emerald-800 bg-[#0B221B] text-emerald-200 hover:bg-emerald-950'
                    : 'border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'
                }`}
              >
                <ArrowRight className="h-3.5 w-3.5" />
                <span>العودة إلى العقارات والخرائط</span>
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/80 bg-emerald-100/80 px-3.5 py-1 text-xs font-extrabold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>صفحة مستقلة · مركز التحليل والصفقات</span>
              </span>
            </div>

            <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl lg:leading-[1.2]">
              مركز التحليل العقاري، الصفقات الحية
              <br />
              <span className="bg-gradient-to-l from-emerald-600 via-emerald-500 to-green-500 bg-clip-text text-transparent dark:from-emerald-300 dark:to-green-300">
                ومصفوفة المقارنة والأدوات الذكية
              </span>
            </h1>
            <p
              className={`mt-2.5 text-sm sm:text-base leading-relaxed ${
                darkMode ? 'text-emerald-100/70' : 'text-slate-600'
              }`}
            >
              تابع لحظياً صفقات البورصة العقارية لوزارة العدل في مدن عسير الست، قارن حتى 4 عقارات بمساعدة الذكاء الاصطناعي، واحسب العائد السياحي والقدرة التمويلية بدقة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2 rounded-full bg-[#07261D] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#0C3C2E] transition-colors cursor-pointer"
            >
              <Map className="h-4 w-4 text-emerald-300" />
              <span>تصفح الخرائط والعقارات</span>
            </button>
            <button
              type="button"
              onClick={onOpenAdvisor}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-emerald-400 to-green-400 px-5 py-2.5 text-sm font-extrabold text-emerald-950 shadow-md shadow-emerald-400/30 hover:brightness-105 transition-all cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>تحليل مخصص بالذكاء الاصطناعي</span>
            </button>
          </div>
        </div>

        {/* Quick Section Jump Pills inside Analytics Page */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onJumpTo('elevation-profile')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              darkMode
                ? 'border-emerald-900 bg-[#0B221B] text-emerald-100 hover:border-emerald-500'
                : 'border-emerald-950/[0.08] bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50'
            }`}
          >
            <Mountain className="h-3.5 w-3.5 text-emerald-500" />
            <span>البروفايل الطبوغرافي والمناخي</span>
          </button>

          <button
            type="button"
            onClick={() => onJumpTo('moj-indicator')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              darkMode
                ? 'border-emerald-900 bg-[#0B221B] text-emerald-100 hover:border-emerald-500'
                : 'border-emerald-950/[0.08] bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50'
            }`}
          >
            <Activity className="h-3.5 w-3.5 text-emerald-500" />
            <span>مؤشر العدل والصفقات الحية</span>
          </button>

          <button
            type="button"
            onClick={() => onJumpTo('compare')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              darkMode
                ? 'border-emerald-900 bg-[#0B221B] text-emerald-100 hover:border-emerald-500'
                : 'border-emerald-950/[0.08] bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5 text-emerald-500" />
            <span>مصفوفة المقارنة ({compareCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onJumpTo('smart-tools')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              darkMode
                ? 'border-emerald-900 bg-[#0B221B] text-emerald-100 hover:border-emerald-500'
                : 'border-emerald-950/[0.08] bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50'
            }`}
          >
            <Calculator className="h-3.5 w-3.5 text-emerald-500" />
            <span>الأدوات والحاسبات الذكية</span>
          </button>
        </div>
      </div>
    </section>
  );
};
