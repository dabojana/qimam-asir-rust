import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  MapPin,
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
  getPropertySeasonRanges,
} from '../utils/spatialUtils';
import { rustCreateBooking, rustMortgage } from '../api/rustBackend';
import { PropertyLiveIntelPanel } from './LiveAsirIntelPanels';
import { AbhaNearbyUmapsPanel } from './AbhaNearbyUmapsPanel';

interface PropertyDetailModalProps {
  property: PropertyItem | null;
  onClose: () => void;
  onBrowseProperties?: () => void;
  onLocateOnMap?: (property: PropertyItem) => void;
  onAskAdvisorAbout: (property: PropertyItem) => void;
  darkMode: boolean;
}

export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({
  property,
  onClose,
  onBrowseProperties,
  onLocateOnMap,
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
  const seasons = getPropertySeasonRanges(property);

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
    <section
      className={`asir-hero-mesh min-h-[82vh] py-6 pb-16 transition-colors ${
        darkMode ? 'bg-[#061510] text-emerald-50' : 'bg-[#F7FAF8] text-[#0F172A]'
      }`}
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5">
        {/* Top Back Navigation Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                darkMode
                  ? 'border-emerald-800 bg-[#0B221B] text-emerald-200 hover:bg-emerald-950'
                  : 'border-[#D7E9DF] bg-white text-[#0F172A] hover:border-[#0A8746] hover:bg-[#EBF7F0] hover:text-[#0A8746]'
              }`}
            >
              <ArrowRight className="h-4 w-4" />
              <span>العودة إلى الخريطة الرئيسية</span>
            </button>

            {onBrowseProperties && (
              <button
                type="button"
                onClick={onBrowseProperties}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                  darkMode
                    ? 'border-emerald-900 bg-[#081A14] text-emerald-200 hover:border-emerald-700'
                    : 'border-[#E5EFEA] bg-white text-slate-600 hover:border-[#0A8746] hover:text-[#0A8746]'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>كل العقارات</span>
              </button>
            )}

            {onLocateOnMap && (
              <button
                type="button"
                onClick={() => onLocateOnMap(property)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF7F0] border border-[#D7E9DF] px-4 py-2 text-xs font-extrabold text-[#0A8746] hover:bg-[#DDF2E6] transition-all cursor-pointer dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>عرض موقع العقار على الخريطة</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF7F0] px-3 py-1 text-[#0A8746] dark:bg-emerald-950 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              رخصة إعلان فال: {property.falLicense}
            </span>
            <span className="rounded-full bg-white border border-[#E5EFEA] px-3 py-1 text-slate-600 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              وساطة: {property.brokerLicense}
            </span>
            <span className="hidden sm:inline-block rounded-full bg-white border border-[#D7E9DF] px-3 py-1 text-[#0A8746] dark:border-green-900 dark:bg-green-950/60 dark:text-green-300">
              {property.deedStatus}
            </span>
          </div>
        </div>

        {/* Dedicated Full Property Card Container */}
        <div
          className={`asir-card overflow-hidden border ${
            darkMode
              ? 'border-emerald-900 bg-[#0B221B] text-emerald-50'
              : 'border-[#E5EFEA] bg-white text-[#0F172A]'
          }`}
        >
        {/* Main Page Content */}
        <div className="p-6 sm:p-8 space-y-6">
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
                darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-[#D7E9DF] bg-[#EBF7F0]/70'
              }`}
            >
              <Thermometer className="h-4 w-4 text-[#0A8746] mb-1.5" />
              <span className="text-[11px] text-slate-500 block">درجات الحرارة (صيفاً وشتاءً)</span>
              <div className="mt-1 space-y-0.5 font-display text-xs font-black tabular-nums">
                <div className="flex items-center justify-between text-[#0A8746] dark:text-emerald-300">
                  <span>☀️ الصيف</span>
                  <span dir="ltr">{seasons.summerRange}</span>
                </div>
                <div className="flex items-center justify-between text-[#1D4ED8] dark:text-sky-300">
                  <span>❄️ الشتاء</span>
                  <span dir="ltr">{seasons.winterRange}</span>
                </div>
              </div>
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

          {/* Abha-Only: Nearby Parks, Hotels, Services + MOMAH UMaps Official Link */}
          {property.cityId === 'abha' && (
            <AbhaNearbyUmapsPanel property={property} darkMode={darkMode} />
          )}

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
                          ? 'bg-[#0A8746] hover:bg-[#08703A] text-white shadow-xs'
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
              <div className="rounded-2xl bg-[#0A8746] p-3.5 text-white shadow-sm">
                <span className="text-[10px] text-emerald-100 block">القسط الشهري التقديري</span>
                <span className="font-display text-base font-black text-white tabular-nums">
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
                          : 'border-emerald-200 bg-white text-[#0F172A]'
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
                          : 'border-emerald-200 bg-white text-[#0F172A]'
                      }`}
                    />
                    <input
                      type="date"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className={`rounded-2xl border px-3.5 py-2.5 text-xs font-bold outline-none ${
                        darkMode
                          ? 'border-emerald-800 bg-[#071813] text-white'
                          : 'border-emerald-200 bg-white text-[#0F172A]'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-full bg-[#0A8746] hover:bg-[#08703A] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm hover:brightness-105 cursor-pointer"
                  >
                    تأكيد حجز المعاينة
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Page Footer Actions */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-t px-6 sm:px-8 py-4 ${
            darkMode ? 'border-emerald-900/70 bg-[#081A14]' : 'border-[#E5EFEA] bg-[#F7FAF8]'
          }`}
        >
          <button
            type="button"
            onClick={() => onAskAdvisorAbout(property)}
            className="inline-flex items-center gap-2 rounded-full border border-[#D7E9DF] bg-[#EBF7F0] px-5 py-2.5 text-xs font-extrabold text-[#0A8746] hover:bg-[#DDF2E6] cursor-pointer dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
          >
            <Sparkles className="h-4 w-4 text-[#0A8746] dark:text-emerald-300" />
            <span>اسأل المستشار الذكي عن هذا العقار</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBooking(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#0A8746] hover:bg-[#08703A] px-6 py-2.5 text-sm font-extrabold text-white shadow-md shadow-[#0A8746]/30 transition-all cursor-pointer"
          >
            <Calendar className="h-4 w-4" />
            <span>حجز معاينة ميدانية</span>
          </button>
        </div>
      </div>
      </div>
    </section>
  );
};
