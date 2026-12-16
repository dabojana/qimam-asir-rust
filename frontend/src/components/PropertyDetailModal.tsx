import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  ShieldCheck,
  Mountain,
  Thermometer,
  CloudFog,
  Plane,
  CheckCircle2,
  Calendar,
  Compass,
  Calculator,
  Sparkles,
} from 'lucide-react';
import { PropertyItem } from '../data/asirData';
import {
  calculateMortgageMonthly,
  calculateSaudiRett,
  formatSAR,
  getMojDeltaPct,
} from '../utils/spatialUtils';
import { rustCreateBooking, rustMortgage } from '../api/rustBackend';
import { PropertyLiveIntelPanel } from './LiveAsirIntelPanels';

interface PropertyDetailModalProps {
  property: PropertyItem | null;
  onClose: () => void;
  onAskAdvisorAbout: (property: PropertyItem) => void;
  darkMode: boolean;
}

export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({
  property,
  onClose,
  onAskAdvisorAbout,
  darkMode,
}) => {
  const [downPaymentPct, setDownPaymentPct] = useState(15);
  const [years, setYears] = useState(20);
  const [profitRatePct, setProfitRatePct] = useState(4.4);
  const [isFirstHome, setIsFirstHome] = useState(true);

  const [showBooking, setShowBooking] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitDate, setVisitDate] = useState('2026-12-20');
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  useEffect(() => {
    if (!property) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [property, onClose]);

  useEffect(() => {
    setShowBooking(false);
    setBookingConfirmed(false);
  }, [property?.id]);

  const localMortgage = useMemo(() => {
    if (!property) return null;
    return calculateMortgageMonthly(property.price, downPaymentPct, years, profitRatePct);
  }, [property, downPaymentPct, years, profitRatePct]);

  const [rustMort, setRustMort] = useState<{
    downPayment: number;
    loanAmount: number;
    monthlyPayment: number;
    totalPayable: number;
    rettAmount: number;
  } | null>(null);

  useEffect(() => {
    if (!property) {
      setRustMort(null);
      return;
    }
    let cancelled = false;
    rustMortgage({
      price: property.price,
      downPaymentPct,
      years,
      annualProfitRatePct: profitRatePct,
      isFirstHome,
    }).then((res) => {
      if (!cancelled && res) setRustMort(res);
    });
    return () => {
      cancelled = true;
    };
  }, [property, downPaymentPct, years, profitRatePct, isFirstHome]);

  const mortgage = rustMort ?? localMortgage;

  if (!property || !mortgage) return null;

  const rettAmount = rustMort?.rettAmount ?? calculateSaudiRett(property.price, isFirstHome);
  const pricePerSqm = Math.round(property.price / property.areaSqm);
  const mojDelta = getMojDeltaPct(property);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim() || !visitorPhone.trim()) return;
    await rustCreateBooking({
      propertyId: property.id,
      propertyTitle: property.title,
      visitorName,
      visitorPhone,
      visitDate,
    });
    setBookingConfirmed(true);
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#04140F]/70 p-3 sm:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={property.title}
        onClick={(e) => e.stopPropagation()}
        className={`relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border shadow-2xl ${
          darkMode
            ? 'border-emerald-900 bg-[#0B221B] text-emerald-50'
            : 'border-emerald-200/80 bg-white text-[#0A1F18]'
        }`}
      >
        {/* Top Modal Header */}
        <div
          className={`flex items-center justify-between gap-3 border-b px-6 py-4 ${
            darkMode ? 'border-emerald-900/70 bg-[#081A14]' : 'border-emerald-100 bg-[#F7FCF9]'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/90 px-3 py-1 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              رخصة إعلان فال: {property.falLicense}
            </span>
            <span className="rounded-full bg-white border border-emerald-200/70 px-3 py-1 text-slate-600 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              وساطة: {property.brokerLicense}
            </span>
            <span className="hidden sm:inline-block rounded-full bg-green-50 border border-green-200/70 px-3 py-1 text-green-800 dark:border-green-900 dark:bg-green-950/60 dark:text-green-300">
              {property.deedStatus}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-200/80 text-slate-500 hover:bg-emerald-50 hover:text-emerald-900 cursor-pointer dark:border-emerald-800 dark:hover:bg-emerald-950 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Hero Media + Headline */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="md:col-span-6 overflow-hidden rounded-[22px] bg-[#071A14] h-60 md:h-auto">
              {property.image ? (
                <img
                  src={property.image}
                  alt={property.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center bg-gradient-to-br from-[#062019] via-[#0D382B] to-[#071D17] p-6 text-center text-white">
                  <Compass className="h-10 w-10 text-emerald-300 mb-2" />
                  <span className="font-mono text-sm font-bold text-emerald-300">
                    {property.surveyCode}
                  </span>
                  <span className="mt-1 font-display text-lg font-extrabold">
                    مخطط مساحي معتمد ({property.surveyDimensions})
                  </span>
                </div>
              )}
            </div>

            <div className="md:col-span-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  {property.cityName} · {property.district} · {property.type}
                </div>
                <h2 className="mt-1 font-display text-2xl font-black leading-snug">
                  {property.title}
                </h2>
                <p
                  className={`mt-2 text-sm leading-relaxed ${
                    darkMode ? 'text-emerald-100/70' : 'text-slate-600'
                  }`}
                >
                  {property.description}
                </p>
              </div>

              <div
                className={`rounded-2xl border p-4 ${
                  darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100 bg-[#F4FBF7]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-2xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {formatSAR(property.price)}
                  </span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${
                      mojDelta <= 0
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {mojDelta <= 0
                      ? `أقل من العدل بـ ${Math.abs(mojDelta)}%`
                      : `أعلى من العدل بـ ${mojDelta}%`}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                  <span>سعر المتر: {pricePerSqm.toLocaleString('en-US')} ر.س/م²</span>
                  <span>متوسط الحي: {property.mojAvgPerSqm.toLocaleString('en-US')} ر.س/م²</span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Card Elevation & Climate Profile */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div
              className={`rounded-2xl border p-4 ${
                darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100 bg-[#F4FBF7]'
              }`}
            >
              <Mountain className="h-4 w-4 text-emerald-500 mb-1.5" />
              <span className="text-[11px] text-slate-500 block">الارتفاع عن سطح البحر</span>
              <span className="font-display text-base font-black tabular-nums">
                {property.elevationM.toLocaleString('en-US')} متر
              </span>
            </div>
            <div
              className={`rounded-2xl border p-4 ${
                darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100 bg-[#F4FBF7]'
              }`}
            >
              <Thermometer className="h-4 w-4 text-green-500 mb-1.5" />
              <span className="text-[11px] text-slate-500 block">متوسط حرارة الصيف</span>
              <span className="font-display text-base font-black tabular-nums">
                {property.summerTempC}° مئوية
              </span>
            </div>
            <div
              className={`rounded-2xl border p-4 ${
                darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100 bg-[#F4FBF7]'
              }`}
            >
              <CloudFog className="h-4 w-4 text-teal-500 mb-1.5" />
              <span className="text-[11px] text-slate-500 block">أيام الضباب سنوياً</span>
              <span className="font-display text-base font-black tabular-nums">
                {property.fogDaysPerYear} يوماً
              </span>
            </div>
            <div
              className={`rounded-2xl border p-4 ${
                darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100 bg-[#F4FBF7]'
              }`}
            >
              <Plane className="h-4 w-4 text-emerald-600 mb-1.5" />
              <span className="text-[11px] text-slate-500 block">المسافة لمطار أبها</span>
              <span className="font-display text-base font-black tabular-nums">
                {property.airportDistanceKm} كم
              </span>
            </div>
          </div>

          {/* Engineering Features */}
          <div
            className={`rounded-2xl border p-5 ${
              darkMode ? 'border-emerald-900/60 bg-[#081A14]' : 'border-emerald-100 bg-white'
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold">
                المواصفات الهندسية ومزايا العقار
              </h3>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                الإطلالة: {property.orientation}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {property.features.map((feat, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Live Open-Meteo Weather, Fog Index, Sunrise-Sunset Compass & Arabic Wikipedia */}
          <PropertyLiveIntelPanel property={property} darkMode={darkMode} />

          {/* Interactive Saudi Mortgage & 5% RETT Calculator */}
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              darkMode
                ? 'border-emerald-800/60 bg-emerald-950/40'
                : 'border-emerald-200/80 bg-emerald-50/50'
            }`}
          >
            <div className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-display text-base font-extrabold">
                حاسبة التمويل العقاري السعودي وضريبة التصرفات (5%)
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span>الدفعة الأولى</span>
                  <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {downPaymentPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={50}
                  step={5}
                  value={downPaymentPct}
                  onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">مدة التمويل</label>
                <div className="flex gap-1">
                  {[10, 15, 20, 25, 30].map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setYears(y)}
                      className={`flex-1 rounded-full py-1.5 text-xs font-extrabold cursor-pointer transition-all ${
                        years === y
                          ? 'bg-gradient-to-l from-emerald-400 to-green-400 text-emerald-950 shadow-xs'
                          : darkMode
                            ? 'bg-[#071813] text-emerald-200 border border-emerald-900'
                            : 'bg-white text-slate-700 border border-emerald-200'
                      }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span>هامش الربح السنوي</span>
                  <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {profitRatePct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={3.2}
                  max={6.5}
                  step={0.1}
                  value={profitRatePct}
                  onChange={(e) => setProfitRatePct(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={isFirstHome}
                onChange={(e) => setIsFirstHome(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <span>إعفاء المسكن الأول للمواطن (تتحمل الدولة الضريبة حتى 1,000,000 ر.س)</span>
            </label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
              <div className="rounded-2xl bg-[#07261D] p-3.5 text-white">
                <span className="text-[10px] text-emerald-200/80 block">القسط الشهري التقديري</span>
                <span className="font-display text-base font-black text-emerald-300 tabular-nums">
                  {formatSAR(mortgage.monthlyPayment)}
                </span>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#071813] p-3.5 border border-emerald-200/70 dark:border-emerald-900">
                <span className="text-[10px] text-slate-500 block">الدفعة الأولى</span>
                <span className="font-display text-sm font-black tabular-nums">
                  {formatSAR(mortgage.downPayment)}
                </span>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#071813] p-3.5 border border-emerald-200/70 dark:border-emerald-900">
                <span className="text-[10px] text-slate-500 block">مبلغ التمويل</span>
                <span className="font-display text-sm font-black tabular-nums">
                  {formatSAR(mortgage.loanAmount)}
                </span>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#071813] p-3.5 border border-emerald-200/70 dark:border-emerald-900">
                <span className="text-[10px] text-slate-500 block">ضريبة التصرفات (5%)</span>
                <span className="font-display text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatSAR(rettAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Field Viewing Booking Form */}
          {showBooking && (
            <div
              className={`rounded-2xl border p-5 ${
                darkMode ? 'border-emerald-700 bg-emerald-950/50' : 'border-emerald-300 bg-emerald-50/70'
              }`}
            >
              {bookingConfirmed ? (
                <div className="flex items-center gap-3 text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-6 w-6 shrink-0" />
                  <div>
                    <div className="font-display text-base font-extrabold">
                      تم تأكيد طلب المعاينة الميدانية بنجاح!
                    </div>
                    <p className="text-xs mt-0.5">
                      سيتواصل معك المستشار المرخص في {property.cityName} لتأكيد موعد {visitDate} على الرقم {visitorPhone}.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking} className="space-y-3">
                  <div className="font-display text-sm font-extrabold">
                    حجز معاينة ميدانية أو جولة فيديو مباشرة للعقار
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      placeholder="الاسم الكامل"
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      className={`rounded-2xl border px-3.5 py-2.5 text-xs font-bold outline-none ${
                        darkMode
                          ? 'border-emerald-800 bg-[#071813] text-white'
                          : 'border-emerald-200 bg-white text-[#0A1F18]'
                      }`}
                    />
                    <input
                      type="tel"
                      required
                      placeholder="رقم الجوال (05XXXXXXXX)"
                      value={visitorPhone}
                      onChange={(e) => setVisitorPhone(e.target.value)}
                      className={`rounded-2xl border px-3.5 py-2.5 text-xs font-bold outline-none ${
                        darkMode
                          ? 'border-emerald-800 bg-[#071813] text-white'
                          : 'border-emerald-200 bg-white text-[#0A1F18]'
                      }`}
                    />
                    <input
                      type="date"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className={`rounded-2xl border px-3.5 py-2.5 text-xs font-bold outline-none ${
                        darkMode
                          ? 'border-emerald-800 bg-[#071813] text-white'
                          : 'border-emerald-200 bg-white text-[#0A1F18]'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-full bg-gradient-to-l from-emerald-400 to-green-400 px-6 py-2.5 text-xs font-extrabold text-emerald-950 shadow-sm hover:brightness-105 cursor-pointer"
                  >
                    تأكيد حجز المعاينة
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Sticky Modal Footer Actions */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 ${
            darkMode ? 'border-emerald-900/70 bg-[#081A14]' : 'border-emerald-100 bg-[#F7FCF9]'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onClose();
              onAskAdvisorAbout(property);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-300/80 bg-emerald-50 px-5 py-2.5 text-xs font-extrabold text-emerald-900 hover:bg-emerald-100 cursor-pointer dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
          >
            <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
            <span>اسأل المستشار الذكي عن هذا العقار</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBooking(true)}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-emerald-400 via-green-400 to-emerald-300 px-6 py-2.5 text-sm font-extrabold text-emerald-950 shadow-md shadow-emerald-400/30 hover:brightness-105 cursor-pointer"
          >
            <Calendar className="h-4 w-4" />
            <span>حجز معاينة ميدانية</span>
          </button>
        </div>
      </div>
    </div>
  );
};
