import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Calculator,
  Scale,
  Wallet,
  Copy,
  Check,
  ArrowLeft,
} from 'lucide-react';
import {
  ASIR_CITIES,
  DISTRICT_ZONES,
  PROPERTIES,
  PropertyItem,
} from '../data/asirData';
import {
  calculateSaudiRett,
  formatSAR,
  formatShortPrice,
} from '../utils/spatialUtils';
import { generateValuationMemo } from '../utils/aiEngine';
import {
  rustAffordability,
  rustTourismYield,
  rustValuationMemo,
} from '../api/rustBackend';

interface InnovativeToolsSectionProps {
  onOpenDetail: (property: PropertyItem) => void;
  darkMode: boolean;
}

export const InnovativeToolsSection: React.FC<InnovativeToolsSectionProps> = ({
  onOpenDetail,
  darkMode,
}) => {
  // TOOL 01: Mountain Tourism Yield Simulator
  const [simCityId, setSimCityId] = useState(ASIR_CITIES[5].id);
  const [simPropertyValue, setSimPropertyValue] = useState(2_800_000);
  const [simPeakRate, setSimPeakRate] = useState(2_400);
  const [simPeakNights, setSimPeakNights] = useState(95);
  const [simOffPeakNights, setSimOffPeakNights] = useState(85);

  const simCity = ASIR_CITIES.find((c) => c.id === simCityId) ?? ASIR_CITIES[0];

  const localSimResult = useMemo(() => {
    const offPeakRate = Math.round(simPeakRate * 0.58);
    const grossAnnual = simPeakRate * simPeakNights + offPeakRate * simOffPeakNights;
    const netAnnual = Math.round(grossAnnual * 0.82);
    const netYieldPct = Number(((netAnnual / Math.max(1, simPropertyValue)) * 100).toFixed(1));
    const paybackYears = Number((simPropertyValue / Math.max(1, netAnnual)).toFixed(1));
    const annualAppreciation = Math.min(0.095, (simCity.qoqGrowthPct / 100) * 0.55);
    const valueIn5Years = Math.round(simPropertyValue * Math.pow(1 + annualAppreciation, 5));
    return { netAnnual, netYieldPct, paybackYears, valueIn5Years };
  }, [simPropertyValue, simPeakRate, simPeakNights, simOffPeakNights, simCity]);

  const [rustSimResult, setRustSimResult] = useState<typeof localSimResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    rustTourismYield({
      cityId: simCityId,
      propertyValue: simPropertyValue,
      peakRate: simPeakRate,
      peakNights: simPeakNights,
      offPeakNights: simOffPeakNights,
    }).then((res) => {
      if (!cancelled && res) setRustSimResult(res);
    });
    return () => {
      cancelled = true;
    };
  }, [simCityId, simPropertyValue, simPeakRate, simPeakNights, simOffPeakNights]);

  const simResult = rustSimResult ?? localSimResult;

  // TOOL 02: Fair Price Checker & RETT Calculator
  const [checkDistrictId, setCheckDistrictId] = useState(DISTRICT_ZONES[0].id);
  const [checkArea, setCheckArea] = useState(650);
  const [checkAskingPrice, setCheckAskingPrice] = useState(2_750_000);
  const [isFirstHome, setIsFirstHome] = useState(true);
  const [showMemo, setShowMemo] = useState(false);
  const [copiedMemo, setCopiedMemo] = useState(false);

  const localValuation = useMemo(
    () =>
      generateValuationMemo({
        districtId: checkDistrictId,
        areaSqm: checkArea,
        askingPrice: checkAskingPrice,
        isFirstHome,
      }),
    [checkDistrictId, checkArea, checkAskingPrice, isFirstHome]
  );

  const [rustVal, setRustVal] = useState<typeof localValuation | null>(null);

  useEffect(() => {
    let cancelled = false;
    rustValuationMemo({
      districtId: checkDistrictId,
      areaSqm: checkArea,
      askingPrice: checkAskingPrice,
      isFirstHome,
    }).then((res) => {
      if (!cancelled && res) setRustVal(res);
    });
    return () => {
      cancelled = true;
    };
  }, [checkDistrictId, checkArea, checkAskingPrice, isFirstHome]);

  const valuation = rustVal ?? localValuation;

  // TOOL 03: Saudi Affordability & Asir Property Matcher
  const [monthlySalary, setMonthlySalary] = useState(28_000);
  const [monthlyObligations, setMonthlyObligations] = useState(3_000);
  const [availableDownPayment, setAvailableDownPayment] = useState(450_000);
  const [loanYears, setLoanYears] = useState(20);

  const localAffordability = useMemo(() => {
    const maxMonthlyInstallment = Math.max(0, Math.round(monthlySalary * 0.65 - monthlyObligations));
    const monthlyRate = 0.045 / 12;
    const months = loanYears * 12;
    const pvFactor = (1 - Math.pow(1 + monthlyRate, -months)) / monthlyRate;
    const maxLoan = Math.round(maxMonthlyInstallment * pvFactor);
    const maxPropertyBudget = maxLoan + availableDownPayment;
    const estimatedRett = calculateSaudiRett(maxPropertyBudget, true);

    const matchingProperties = PROPERTIES.filter((p) => p.price <= maxPropertyBudget * 1.05)
      .sort((a, b) => b.expectedRoiPct - a.expectedRoiPct)
      .slice(0, 3);

    return {
      maxMonthlyInstallment,
      maxLoan,
      maxPropertyBudget,
      estimatedRett,
      matchingProperties,
    };
  }, [monthlySalary, monthlyObligations, availableDownPayment, loanYears]);

  const [rustAff, setRustAff] = useState<typeof localAffordability | null>(null);

  useEffect(() => {
    let cancelled = false;
    rustAffordability({
      monthlySalary,
      monthlyObligations,
      availableDownPayment,
      loanYears,
    }).then((res) => {
      if (!cancelled && res) setRustAff(res);
    });
    return () => {
      cancelled = true;
    };
  }, [monthlySalary, monthlyObligations, availableDownPayment, loanYears]);

  const affordability = rustAff ?? localAffordability;

  const cardClass = darkMode
    ? 'border-emerald-900/70 bg-[#0B221B] text-emerald-50'
    : 'border-emerald-950/[0.07] bg-white ring-1 ring-inset ring-white text-[#0A1F18]';

  const handleCopyMemo = () => {
    navigator.clipboard?.writeText(
      `${valuation.summaryText}\n\nتوصيات التفاوض:\n- ${valuation.negotiationTips.join('\n- ')}`
    );
    setCopiedMemo(true);
    setTimeout(() => setCopiedMemo(false), 2000);
  };

  return (
    <section
      id="smart-tools"
      className={`py-16 border-t transition-colors ${
        darkMode ? 'border-emerald-950 bg-[#081A14]' : 'border-emerald-950/[0.06] bg-white'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            حاسبات مالية وعقارية مصممة خصيصاً لسوق المملكة ومرتفعات عسير
          </span>
          <h2 className="mt-2 font-display text-2xl font-black sm:text-3xl">
            الأدوات الذكية للتحليل والتثمين والاستثمار
          </h2>
        </div>

        {/* Row 1: Tool 01 & Tool 02 */}
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
          {/* 01. Mountain Tourism Yield Simulator */}
          <div className={`asir-card border p-7 flex flex-col justify-between ${cardClass}`}>
            <div className="space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-3.5 py-1 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <Calculator className="h-3.5 w-3.5" />
                  01 · محاكي الاستثمار السياحي
                </span>
                <h3 className="mt-2.5 font-display text-xl font-black">
                  محاكي العائد السياحي ومرتفعات عسير
                </h3>
              </div>

              {/* Target City Pills */}
              <div className="flex flex-wrap gap-1.5">
                {ASIR_CITIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSimCityId(c.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                      simCityId === c.id
                        ? 'bg-gradient-to-l from-emerald-400 to-green-400 text-emerald-950 shadow-sm'
                        : darkMode
                          ? 'bg-emerald-950 text-emerald-200 hover:bg-emerald-900'
                          : 'bg-emerald-50/70 text-slate-600 hover:bg-emerald-100/70'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              {/* 4 Sliders */}
              <div className="space-y-4">
                <div>
                  <div className="mb-1 flex justify-between text-xs font-bold">
                    <span>قيمة العقار الاستثماري</span>
                    <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatSAR(simPropertyValue)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={800_000}
                    max={6_000_000}
                    step={50_000}
                    value={simPropertyValue}
                    onChange={(e) => setSimPropertyValue(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs font-bold">
                    <span>سعر الليلة في ذروة الصيف ({simCity.name})</span>
                    <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatSAR(simPeakRate)} / ليلة
                    </span>
                  </div>
                  <input
                    type="range"
                    min={600}
                    max={5_500}
                    step={100}
                    value={simPeakRate}
                    onChange={(e) => setSimPeakRate(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-bold">
                      <span>ليالي الصيف المشغولة</span>
                      <span className="text-teal-600 dark:text-teal-400 tabular-nums">
                        {simPeakNights} ليلة
                      </span>
                    </div>
                    <input
                      type="range"
                      min={30}
                      max={120}
                      step={5}
                      value={simPeakNights}
                      onChange={(e) => setSimPeakNights(Number(e.target.value))}
                      className="w-full cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-bold">
                      <span>ليالي بقية العام</span>
                      <span className="text-teal-600 dark:text-teal-400 tabular-nums">
                        {simOffPeakNights} ليلة
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={180}
                      step={5}
                      value={simOffPeakNights}
                      onChange={(e) => setSimOffPeakNights(Number(e.target.value))}
                      className="w-full cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Output Grid */}
            <div className="mt-6 grid grid-cols-2 gap-3 pt-5 border-t border-emerald-100 dark:border-emerald-900/60">
              <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/80 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/50">
                <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 block">
                  صافي الدخل السنوي (بعد 18% تشغيل)
                </span>
                <span className="font-display text-lg font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {formatSAR(simResult.netAnnual)}
                </span>
              </div>
              <div className="rounded-2xl border border-green-200/70 bg-green-50/80 p-4 dark:border-green-800/60 dark:bg-green-950/40">
                <span className="text-[11px] font-semibold text-green-800 dark:text-green-300 block">
                  العائد التشغيلي الصافي
                </span>
                <span className="font-display text-lg font-black text-green-700 dark:text-green-300 tabular-nums">
                  {simResult.netYieldPct}% سنوياً
                </span>
              </div>
              <div
                className={`rounded-2xl border p-4 ${
                  darkMode ? 'border-emerald-900/60 bg-emerald-950/30' : 'border-emerald-100 bg-[#F4FBF7]'
                }`}
              >
                <span className="text-[11px] text-slate-500 block">فترة استرداد رأس المال</span>
                <span className="font-display text-lg font-black tabular-nums">
                  {simResult.paybackYears} سنة
                </span>
              </div>
              <div
                className={`rounded-2xl border p-4 ${
                  darkMode ? 'border-emerald-900/60 bg-emerald-950/30' : 'border-emerald-100 bg-[#F4FBF7]'
                }`}
              >
                <span className="text-[11px] text-slate-500 block">
                  القيمة التقديرية بعد 5 سنوات
                </span>
                <span className="font-display text-lg font-black tabular-nums">
                  {formatSAR(simResult.valueIn5Years)}
                </span>
              </div>
            </div>
          </div>

          {/* 02. Fair Price Checker & RETT Calculator */}
          <div className={`asir-card border p-7 flex flex-col justify-between ${cardClass}`}>
            <div className="space-y-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1 text-[11px] font-extrabold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  <Scale className="h-3.5 w-3.5" />
                  02 · التثمين الفوري وضريبة التصرفات
                </span>
                <h3 className="mt-2.5 font-display text-xl font-black">
                  فاحص السعر العادل وحاسبة ضريبة التصرفات (5%)
                </h3>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    اختر المدينة والنطاق المرجعي (مؤشر العدل)
                  </label>
                  <select
                    value={checkDistrictId}
                    onChange={(e) => setCheckDistrictId(e.target.value)}
                    className={`w-full rounded-2xl border px-4 py-2.5 text-sm font-bold outline-none ${
                      darkMode
                        ? 'border-emerald-900 bg-[#071813] text-emerald-50'
                        : 'border-emerald-200/80 bg-[#F4FBF7] text-[#0A1F18]'
                    }`}
                  >
                    {DISTRICT_ZONES.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} (متوسط {z.avgPricePerSqm.toLocaleString('en-US')} ر.س/م²)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-500">
                      المساحة (م²)
                    </label>
                    <input
                      type="number"
                      min={100}
                      max={10000}
                      value={checkArea}
                      onChange={(e) => setCheckArea(Math.max(50, Number(e.target.value)))}
                      className={`w-full rounded-2xl border px-4 py-2.5 text-sm font-bold tabular-nums outline-none ${
                        darkMode
                          ? 'border-emerald-900 bg-[#071813] text-emerald-50'
                          : 'border-emerald-200/80 bg-[#F4FBF7] text-[#0A1F18]'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-500">
                      السعر المطلوب (ر.س)
                    </label>
                    <input
                      type="number"
                      min={200000}
                      step={50000}
                      value={checkAskingPrice}
                      onChange={(e) => setCheckAskingPrice(Math.max(100000, Number(e.target.value)))}
                      className={`w-full rounded-2xl border px-4 py-2.5 text-sm font-bold tabular-nums outline-none ${
                        darkMode
                          ? 'border-emerald-900 bg-[#071813] text-emerald-50'
                          : 'border-emerald-200/80 bg-[#F4FBF7] text-[#0A1F18]'
                      }`}
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-xs font-bold text-emerald-950 cursor-pointer dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={isFirstHome}
                    onChange={(e) => setIsFirstHome(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-emerald-500"
                  />
                  <span>
                    تطبيق إعفاء المسكن الأول للمواطن — تتحمل الدولة ضريبة التصرفات حتى 1,000,000 ر.س
                  </span>
                </label>
              </div>

              {/* Instant Valuation Result */}
              <div
                className={`rounded-2xl border p-4 space-y-2.5 ${
                  darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100 bg-[#F4FBF7]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold">التقييم السعري الفوري</span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                      valuation.verdictTone === 'great'
                        ? 'bg-emerald-200/80 text-emerald-950'
                        : valuation.verdictTone === 'high'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {valuation.verdictTitle}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div>
                    <span className="text-[11px] text-slate-500 block">سعر المتر المطلوب</span>
                    <span className="font-display text-sm font-black tabular-nums">
                      {valuation.askingPerSqm.toLocaleString('en-US')} ر.س
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">متوسط العدل</span>
                    <span className="font-display text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {valuation.mojPerSqm.toLocaleString('en-US')} ر.س
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">ضريبة التصرفات (5%)</span>
                    <span className="font-display text-sm font-black text-green-600 dark:text-green-400 tabular-nums">
                      {formatSAR(valuation.rettAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={() => setShowMemo(true)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#07261D] py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#0C3C2E] cursor-pointer dark:bg-gradient-to-l dark:from-emerald-400 dark:to-green-400 dark:text-emerald-950 dark:font-extrabold"
              >
                <Sparkles className="h-4 w-4 text-emerald-300 dark:text-emerald-950" />
                <span>إصدار مذكرة تثمين ونصيحة تفاوض بالذكاء الاصطناعي</span>
              </button>

              {showMemo && (
                <div
                  className={`rounded-2xl border p-4 text-xs space-y-2.5 ${
                    darkMode ? 'border-emerald-800 bg-emerald-950/50' : 'border-emerald-200 bg-emerald-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-extrabold text-emerald-800 dark:text-emerald-300">
                      مذكرة التثمين التفاوضية
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyMemo}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-700 shadow-sm cursor-pointer dark:bg-[#071813] dark:text-emerald-200"
                    >
                      {copiedMemo ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          تم النسخ
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          نسخ المذكرة
                        </>
                      )}
                    </button>
                  </div>
                  <p className="leading-relaxed font-semibold">{valuation.summaryText}</p>
                  <ul className="space-y-1 text-slate-600 dark:text-emerald-100/75">
                    {valuation.negotiationTips.map((tip, i) => (
                      <li key={i}>• {tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: 03. Saudi Affordability & Asir Property Matcher */}
        <div
          className={`asir-card border p-7 ${
            darkMode
              ? 'border-emerald-900/70 bg-gradient-to-l from-[#0B221B] to-[#081A14]'
              : 'border-emerald-200/70 bg-gradient-to-l from-[#F1FBF5] via-white to-emerald-50/60 ring-1 ring-inset ring-white'
          }`}
        >
          <div className="mb-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-3.5 py-1 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <Wallet className="h-3.5 w-3.5" />
              03 · أداة مطورة ومبتكرة · حاسبة القدرة الشرائية والترشيح الذكي
            </span>
            <h3 className="mt-2.5 font-display text-xl font-black">
              احسب قدرتك التمويلية (وفق ضوابط ساما) واكتشف العقارات المناسبة لك في عسير
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Inputs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  الراتب الشهري الصافي (ر.س)
                </label>
                <input
                  type="number"
                  step={1000}
                  value={monthlySalary}
                  onChange={(e) => setMonthlySalary(Math.max(5000, Number(e.target.value)))}
                  className={`w-full rounded-2xl border px-4 py-2.5 text-sm font-bold tabular-nums outline-none ${
                    darkMode
                      ? 'border-emerald-900 bg-[#071813] text-emerald-50'
                      : 'border-emerald-200/80 bg-white text-[#0A1F18]'
                  }`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  الالتزامات الشهرية الحالية (ر.س)
                </label>
                <input
                  type="number"
                  step={500}
                  value={monthlyObligations}
                  onChange={(e) => setMonthlyObligations(Math.max(0, Number(e.target.value)))}
                  className={`w-full rounded-2xl border px-4 py-2.5 text-sm font-bold tabular-nums outline-none ${
                    darkMode
                      ? 'border-emerald-900 bg-[#071813] text-emerald-50'
                      : 'border-emerald-200/80 bg-white text-[#0A1F18]'
                  }`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  الدفعة الأولى المتوفرة (ر.س)
                </label>
                <input
                  type="number"
                  step={50000}
                  value={availableDownPayment}
                  onChange={(e) => setAvailableDownPayment(Math.max(0, Number(e.target.value)))}
                  className={`w-full rounded-2xl border px-4 py-2.5 text-sm font-bold tabular-nums outline-none ${
                    darkMode
                      ? 'border-emerald-900 bg-[#071813] text-emerald-50'
                      : 'border-emerald-200/80 bg-white text-[#0A1F18]'
                  }`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  مدة التمويل (سنوات)
                </label>
                <select
                  value={loanYears}
                  onChange={(e) => setLoanYears(Number(e.target.value))}
                  className={`w-full rounded-2xl border px-4 py-2.5 text-sm font-bold outline-none ${
                    darkMode
                      ? 'border-emerald-900 bg-[#071813] text-emerald-50'
                      : 'border-emerald-200/80 bg-white text-[#0A1F18]'
                  }`}
                >
                  {[10, 15, 20, 25, 30].map((y) => (
                    <option key={y} value={y}>
                      {y} سنة
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Summary + Matched Properties */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-[#07261D] p-4 text-white shadow-sm">
                  <span className="text-[11px] text-emerald-200/80 block">أقصى ميزانية شراء</span>
                  <span className="font-display text-lg font-black text-emerald-300 tabular-nums">
                    {formatShortPrice(affordability.maxPropertyBudget)}
                  </span>
                </div>
                <div
                  className={`rounded-2xl border p-4 ${
                    darkMode ? 'border-emerald-900 bg-[#071813]' : 'border-emerald-200/80 bg-white'
                  }`}
                >
                  <span className="text-[11px] text-slate-500 block">التمويل المتوقع</span>
                  <span className="font-display text-lg font-black tabular-nums">
                    {formatShortPrice(affordability.maxLoan)}
                  </span>
                </div>
                <div
                  className={`rounded-2xl border p-4 ${
                    darkMode ? 'border-emerald-900 bg-[#071813]' : 'border-emerald-200/80 bg-white'
                  }`}
                >
                  <span className="text-[11px] text-slate-500 block">القسط الأقصى</span>
                  <span className="font-display text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatSAR(affordability.maxMonthlyInstallment)}
                  </span>
                </div>
              </div>

              {/* Auto-matched properties */}
              <div>
                <span className="mb-2 block text-xs font-extrabold text-slate-500">
                  أفضل العقارات المناسبة لقدرتك الشرائية الآن ({affordability.matchingProperties.length}):
                </span>
                {affordability.matchingProperties.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    ارفع الدفعة الأولى أو مدة التمويل لعرض العقارات المتاحة ضمن ميزانيتك.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {affordability.matchingProperties.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onOpenDetail(p)}
                        className={`flex flex-col justify-between rounded-2xl border p-3.5 text-right transition-all hover:border-emerald-400 hover:shadow-md cursor-pointer ${
                          darkMode ? 'border-emerald-900 bg-[#071813]' : 'border-emerald-200/70 bg-white'
                        }`}
                      >
                        <div>
                          <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                            {p.cityName} · عائد {p.expectedRoiPct}%
                          </span>
                          <div className="mt-0.5 line-clamp-1 font-display text-xs font-extrabold">
                            {p.title}
                          </div>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-xs font-black tabular-nums">
                          <span>{formatShortPrice(p.price)}</span>
                          <ArrowLeft className="h-3.5 w-3.5 text-emerald-500" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
