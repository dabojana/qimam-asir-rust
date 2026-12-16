import {
  ASIR_CITIES,
  DISTRICT_ZONES,
  PROPERTIES,
  PropertyItem,
} from '../data/asirData';
import { calculateSaudiRett, formatSAR, getMojDeltaPct } from './spatialUtils';
import { rustAskAdvisor } from '../api/rustBackend';

export interface AiChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  timestamp: string;
  recommendedIds?: string[];
}

export type ComparisonGoal = 'family' | 'investment' | 'summer';

/**
 * Generates an executive AI Comparison Verdict for up to 4 selected properties
 */
export function generateComparisonVerdict(
  items: PropertyItem[],
  goal: ComparisonGoal
): {
  winner: PropertyItem;
  headline: string;
  summary: string;
  bullets: string[];
} {
  const scored = items.map((p) => {
    const mojDelta = getMojDeltaPct(p);
    let score = 0;

    if (goal === 'investment') {
      score = p.expectedRoiPct * 10 - mojDelta * 0.8 + (p.type === 'شاليه ومنتجع' || p.type === 'مجمع تجاري' ? 12 : 0);
    } else if (goal === 'summer') {
      score = (30 - p.summerTempC) * 10 + p.fogDaysPerYear * 0.4 + p.elevationM * 0.015;
    } else {
      // family
      score = (200 - p.airportDistanceKm) * 0.35 + (p.bedrooms ?? 3) * 8 - mojDelta * 0.6 + (p.areaSqm > 600 ? 10 : 0);
    }
    return { p, score, mojDelta };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  const runnerUp = scored[1];

  const goalLabel =
    goal === 'investment'
      ? 'الاستثمار والعائد السنوي'
      : goal === 'summer'
        ? 'المصيف والإطلالة الضبابية'
        : 'السكن العائلي المستقر';

  const headline = `الترشيح الأمثل لهدف (${goalLabel}): ${best.p.title}`;

  const summary =
    goal === 'investment'
      ? `يتصدر "${best.p.title}" في ${best.p.cityName} بعائد تشغيلي متوقع ${best.p.expectedRoiPct}% سنوياً مع تسعير ${
          best.mojDelta <= 0
            ? `أقل من مؤشر وزارة العدل بـ ${Math.abs(best.mojDelta)}%`
            : `متوافق مع ذروة السوق`
        }، مما يمنحك هامش أمان رأسمالي وتدفقات نقدية قوية خلال مواسم عسير.`
      : goal === 'summer'
        ? `يحقق "${best.p.title}" أفضل تجربة مناخية جبلية على ارتفاع ${best.p.elevationM.toLocaleString('en-US')}م بمتوسط حرارة صيفية ${best.p.summerTempC}°م و${best.p.fogDaysPerYear} يوماً ضبابياً سنوياً.`
        : `يجمع "${best.p.title}" بين جودة الحياة العائلية في ${best.p.district} وسهولة الوصول إلى مطار أبها (${best.p.airportDistanceKm} كم) مع قيمة سعرية متوازنة تبلغ ${formatSAR(best.p.price)}.`;

  const bullets = [
    `سعر المتر في الخيار المتصدر: ${Math.round(best.p.price / best.p.areaSqm).toLocaleString('en-US')} ر.س/م² مقابل متوسط الحي ${best.p.mojAvgPerSqm.toLocaleString('en-US')} ر.س/م².`,
    `الفرق عن الخيار الثاني (${runnerUp?.p.cityName ?? '—'}): ${
      runnerUp
        ? `يتفوق بـ ${Math.abs(best.p.expectedRoiPct - runnerUp.p.expectedRoiPct).toFixed(1)}% في العائد أو ${(
            runnerUp.p.summerTempC - best.p.summerTempC
          ).toFixed(1)}°م في اعتدال الصيف.`
        : 'أضف عقاراً ثانياً لتعميق المقارنة.'
    }`,
    `ضريبة التصرفات العقارية (5%) للمسكن الأول للمواطن: ${formatSAR(calculateSaudiRett(best.p.price, true))} فقط بعد الإعفاء حتى مليون ريال.`,
  ];

  return { winner: best.p, headline, summary, bullets };
}

/**
 * Generates an executive Valuation & Negotiation Memo for the Fair Price Checker
 */
export function generateValuationMemo(params: {
  districtId: string;
  areaSqm: number;
  askingPrice: number;
  isFirstHome: boolean;
}): {
  verdictTitle: string;
  verdictTone: 'great' | 'fair' | 'high';
  askingPerSqm: number;
  mojPerSqm: number;
  deltaPct: number;
  suggestedOffer: number;
  rettAmount: number;
  negotiationTips: string[];
  summaryText: string;
} {
  const zone = DISTRICT_ZONES.find((z) => z.id === params.districtId) ?? DISTRICT_ZONES[0];
  const askingPerSqm = Math.round(params.askingPrice / Math.max(1, params.areaSqm));
  const mojPerSqm = zone.avgPricePerSqm;
  const deltaPct = Math.round(((askingPerSqm - mojPerSqm) / mojPerSqm) * 100);
  const rettAmount = calculateSaudiRett(params.askingPrice, params.isFirstHome);

  let verdictTitle = 'سعر عادل ومتوافق مع مؤشر العدل';
  let verdictTone: 'great' | 'fair' | 'high' = 'fair';
  let suggestedOffer = Math.round(params.askingPrice * 0.96);

  if (deltaPct <= -5) {
    verdictTitle = 'فرصة شرائية ممتازة (أقل من مؤشر العدل)';
    verdictTone = 'great';
    suggestedOffer = Math.round(params.askingPrice * 0.98);
  } else if (deltaPct >= 7) {
    verdictTitle = 'سعر أعلى من متوسط الصفقات الموثقة';
    verdictTone = 'high';
    suggestedOffer = Math.round(mojPerSqm * params.areaSqm * 1.01);
  }

  const negotiationTips = [
    `استند في التفاوض إلى متوسط صفقات وزارة العدل في (${zone.name}) البالغ ${mojPerSqm.toLocaleString('en-US')} ر.س/م² مع ${zone.deals30d} صفقة موثقة خلال 30 يوماً.`,
    `السعر المقترح لافتتاح التفاوض: ${formatSAR(suggestedOffer)} مع اشتراط إفراغ إلكتروني فوري وتحقق من رخصة فال وشهادة إتمام البناء.`,
    `بمعدل نمو ربع سنوي +${zone.qoqGrowthPct}% في هذا النطاق، يتوقع ارتفاع القيمة السوقية للعقار خلال 24 شهراً بنسبة تقارب ${(zone.qoqGrowthPct * 1.6).toFixed(1)}%.`,
  ];

  const summaryText = `مذكرة تثمين ذكية — ${zone.name}: السعر المطلوب ${formatSAR(params.askingPrice)} (${askingPerSqm.toLocaleString('en-US')} ر.س/م²) مقارنة بمتوسط العدل ${mojPerSqm.toLocaleString('en-US')} ر.س/م² (${deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}). العرض التفاوضي الموصى به: ${formatSAR(suggestedOffer)}.`;

  return {
    verdictTitle,
    verdictTone,
    askingPerSqm,
    mojPerSqm,
    deltaPct,
    suggestedOffer,
    rettAmount,
    negotiationTips,
    summaryText,
  };
}

/**
 * Smart Local Arabic Real Estate Advisor (with optional live Gemini API upgrade)
 */
export async function askAsirAdvisor(
  userQuery: string,
  optionalGeminiKey?: string
): Promise<{ content: string; recommendedIds: string[] }> {
  const q = userQuery.trim();

  // If user configured an optional Gemini API key, try live Gemini 2.5 Flash first
  if (optionalGeminiKey && optionalGeminiKey.trim().length > 12) {
    try {
      const catalogContext = PROPERTIES.map(
        (p) =>
          `- [${p.id}] ${p.title} | ${p.cityName} (${p.district}) | ${p.price} ر.س | ${p.areaSqm}م² | ارتفاع ${p.elevationM}م | عائد ${p.expectedRoiPct}% | صيف ${p.summerTempC}°م`
      ).join('\n');

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          optionalGeminiKey.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `أنت المستشار العقاري الذكي لمنصة "قمم عسير" المتخصصة في عقارات أبها ورجال ألمع وبلحمر وبلسمر والنماص وتنومة. أجب باللغة العربية بأسلوب احترافي مختصر ومنظم بالاعتماد على بيانات السوق التالية:\n${catalogContext}\n\nسؤال العميل: ${q}`,
                  },
                ],
              },
            ],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const matched = PROPERTIES.filter(
            (p) => text.includes(p.cityName) || text.includes(p.title.slice(0, 14))
          )
            .slice(0, 2)
            .map((p) => p.id);
          return { content: text, recommendedIds: matched };
        }
      }
    } catch {
      // Fallback cleanly to built-in intelligence engine
    }
  }

  // Call Rust Axum Backend Intelligence Engine (`POST /api/advisor`)
  const rustReply = await rustAskAdvisor(q);
  if (rustReply) {
    return rustReply;
  }

  // Built-in Local Asir Real Estate Intelligence Engine (offline fallback)
  const lower = q.toLowerCase();

  // 1. RETT / First-home tax question
  if (lower.includes('ضريبة') || lower.includes('المسكن الأول') || lower.includes('التصرفات')) {
    return {
      content:
        'تُفرض ضريبة التصرفات العقارية في المملكة بنسبة **5%** من إجمالي قيمة العقار.\n\n• **إعفاء المسكن الأول للمواطن:** تتحمل الدولة الضريبة عمّا لا يزيد عن **1,000,000 ر.س** من سعر الشراء (توفير يصل إلى 50,000 ر.س).\n• **مثال عملي في عسير:** عند شراء فيلا بقيمة 2,890,000 ر.س في حي المحالة بأبها كمسكن أول، تُحتسب الضريبة على 1,890,000 ر.س فقط لتصبح **94,500 ر.س** بدلاً من 144,500 ر.س.\n\nيمكنك تجربة الحاسبة التفاعلية في قسم **الأدوات الذكية** أو داخل نافذة تفاصيل أي عقار.',
      recommendedIds: ['prop-abha-oasis', 'prop-abha-manhal-land'],
    };
  }

  // 2. Airport / Abha neighborhoods
  if (lower.includes('المطار') || lower.includes('أبها') || lower.includes('المحالة') || lower.includes('المنهل')) {
    const abhaProps = PROPERTIES.filter((p) => p.cityId === 'abha');
    return {
      content:
        'أفضل الأحياء السكنية في **أبها** القريبة من مطار أبها الدولي والخدمات:\n\n1. **حي المحالة:** يبعد ~14 كم عن المطار، متوسط مؤشر العدل **4,790 ر.س/م²** ونمو ربع سنوي **+10.6%** (أعلى سيولة بـ 148 صفقة/شهر).\n2. **حي المنهل والحزام الدائري:** خيار ممتاز لبناء الفلل الفاخرة بمتوسط **3,920 ر.س/م²** وتوفر أراضٍ زاوية مكتملة الخدمات.\n3. **طريق السودة السياحي:** مثالي للشاليهات الاستثمارية على ارتفاع يتجاوز 2,600م.',
      recommendedIds: abhaProps.slice(0, 2).map((p) => p.id),
    };
  }

  // 3. Tourism ROI comparison
  if (lower.includes('العائد') || lower.includes('استثمار') || lower.includes('رجال ألمع') || lower.includes('بلحمر') || lower.includes('تنومة')) {
    const topRoi = [...PROPERTIES].sort((a, b) => b.expectedRoiPct - a.expectedRoiPct).slice(0, 3);
    return {
      content:
        'مقارنة **العائد السياحي والاستثماري** عبر محور عسير (وفق بيانات 2026):\n\n• **رجال ألمع:** تتصدر العوائد الموسمية حتى **12.2% سنوياً** بفضل القرية التراثية وطلب النزل البوتيكية طوال العام.\n• **تنومة:** عوائد متوازنة بين **8.9% – 11.6%** خاصة للأكواخ الريفية والمزارع السياحية قرب جبل منعا وشلال الدهناء.\n• **بلحمر:** وجهة قوية للمجمعات التجارية على طريق السروات بعائد إيجاري مستقر حول **10.6%**.\n\nرشّحت لك أدناه أعلى الفرص عائداً في المحفظة الحالية:',
      recommendedIds: topRoi.slice(0, 2).map((p) => p.id),
    };
  }

  // 4. Budget / Fog / Namas / Balasmar
  if (
    lower.includes('النماص') ||
    lower.includes('بلسمر') ||
    lower.includes('ضباب') ||
    lower.includes('فيلا') ||
    lower.includes('مليون') ||
    lower.includes('ميزانية')
  ) {
    const budgetMatch = q.match(/(\d+(?:\.\d+)?)/);
    const budgetMillions = budgetMatch ? parseFloat(budgetMatch[1]) : 3.5;
    const maxBudget = budgetMillions <= 20 ? budgetMillions * 1_000_000 : budgetMillions;

    const candidates = PROPERTIES.filter(
      (p) =>
        p.price <= maxBudget * 1.15 &&
        (lower.includes('النماص') || lower.includes('بلسمر')
          ? p.cityId === 'namas' || p.cityId === 'balasmar'
          : true)
    ).sort((a, b) => b.elevationM - a.elevationM);

    const picked = candidates.length > 0 ? candidates.slice(0, 2) : PROPERTIES.slice(0, 2);
    return {
      content: `بناءً على تفضيلك للأجواء الضبابية والميزانية المستهدفة (~${(maxBudget / 1_000_000).toFixed(1)} مليون ر.س)، إليك أفضل الترشيحات في **النماص وبلسمر**:\n\n• **${picked[0].title}** بسعر **${formatSAR(picked[0].price)}** على ارتفاع **${picked[0].elevationM.toLocaleString('en-US')}م** وحرارة صيفية **${picked[0].summerTempC}°م**.\n${
        picked[1]
          ? `• **${picked[1].title}** بسعر **${formatSAR(picked[1].price)}** وعائد متوقع **${picked[1].expectedRoiPct}% سنوياً**.\n`
          : ''
      }\nتتميز النماص بـ 168 يوماً ضبابياً سنوياً ونمو ربع سنوي **+15.2%** في مؤشر وزارة العدل.`,
      recommendedIds: picked.map((p) => p.id),
    };
  }

  // 5. General market summary
  const avgCities = ASIR_CITIES.map((c) => `${c.name}: ${c.avgPricePerSqm.toLocaleString('en-US')} ر.س/م² (+${c.qoqGrowthPct}%)`).join('\n• ');
  return {
    content: `إليك ملخصاً سريعاً لمؤشر **قمم عسير العقاري** اليوم عبر المدن الست:\n\n• ${avgCities}\n\nأخبرني بـ **ميزانيتك** أو **هدفك** (سكن عائلي / مصيف ضبابي / استثمار سياحي) لأرشح لك أنسب العقارات وأحسب لك التمويل والعائد فوراً.`,
    recommendedIds: ['prop-namas-palace', 'prop-rijal-lodge'],
  };
}
