use std::time::{SystemTime, UNIX_EPOCH};

use crate::models::{
    AdvisorReply, CityInfo, ComparisonVerdict, DistrictZone, MojDealRecord, PropertyItem,
    ValuationMemo,
};
use crate::spatial::{calculate_saudi_rett, format_sar, get_moj_delta_pct};

pub fn generate_comparison_verdict(items: &[PropertyItem], goal: &str) -> Option<ComparisonVerdict> {
    if items.is_empty() {
        return None;
    }

    let mut scored: Vec<(&PropertyItem, f64, i64)> = items
        .iter()
        .map(|p| {
            let moj_delta = get_moj_delta_pct(p);
            let score = match goal {
                "investment" => {
                    p.expected_roi_pct * 10.0 - (moj_delta as f64) * 0.8
                        + if p.prop_type == "شاليه ومنتجع" || p.prop_type == "مجمع تجاري" {
                            12.0
                        } else {
                            0.0
                        }
                }
                "summer" => {
                    (30.0 - p.summer_temp_c) * 10.0
                        + (p.fog_days_per_year as f64) * 0.4
                        + (p.elevation_m as f64) * 0.015
                }
                _ => {
                    (200.0 - (p.airport_distance_km as f64)) * 0.35
                        + (p.bedrooms.unwrap_or(3) as f64) * 8.0
                        - (moj_delta as f64) * 0.6
                        + if p.area_sqm > 600 { 10.0 } else { 0.0 }
                }
            };
            (p, score, moj_delta)
        })
        .collect();

    scored.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
    let best = scored[0];
    let runner_up = scored.get(1);

    let goal_label = match goal {
        "investment" => "الاستثمار والعائد السنوي",
        "summer" => "المصيف والإطلالة الضبابية",
        _ => "السكن العائلي المستقر",
    };

    let headline = format!("الترشيح الأمثل لهدف ({}): {}", goal_label, best.0.title);

    let summary = match goal {
        "investment" => {
            let pricing_note = if best.2 <= 0 {
                format!("أقل من مؤشر وزارة العدل بـ {}%", best.2.abs())
            } else {
                "متوافق مع ذروة السوق".to_string()
            };
            format!(
                "يتصدر \"{}\" في {} بعائد تشغيلي متوقع {}% سنوياً مع تسعير {}، مما يمنحك هامش أمان رأسمالي وتدفقات نقدية قوية خلال مواسم عسير.",
                best.0.title, best.0.city_name, best.0.expected_roi_pct, pricing_note
            )
        }
        "summer" => format!(
            "يحقق \"{}\" أفضل تجربة مناخية جبلية على ارتفاع {}م بمتوسط حرارة صيفية {}°م و{} يوماً ضبابياً سنوياً.",
            best.0.title, best.0.elevation_m, best.0.summer_temp_c, best.0.fog_days_per_year
        ),
        _ => format!(
            "يجمع \"{}\" بين جودة الحياة العائلية في {} وسهولة الوصول إلى مطار أبها ({} كم) مع قيمة سعرية متوازنة تبلغ {}.",
            best.0.title,
            best.0.district,
            best.0.airport_distance_km,
            format_sar(best.0.price)
        ),
    };

    let price_per_sqm = ((best.0.price as f64) / (best.0.area_sqm.max(1) as f64)).round() as u64;
    let diff_bullet = if let Some(ru) = runner_up {
        format!(
            "الفرق عن الخيار الثاني ({}): يتفوق بـ {:.1}% في العائد أو {:.1}°م في اعتدال الصيف.",
            ru.0.city_name,
            (best.0.expected_roi_pct - ru.0.expected_roi_pct).abs(),
            (ru.0.summer_temp_c - best.0.summer_temp_c)
        )
    } else {
        "أضف عقاراً ثانياً لتعميق المقارنة.".to_string()
    };

    let bullets = vec![
        format!(
            "سعر المتر في الخيار المتصدر: {} ر.س/م² مقابل متوسط الحي {} ر.س/م².",
            price_per_sqm, best.0.moj_avg_per_sqm
        ),
        diff_bullet,
        format!(
            "ضريبة التصرفات العقارية (5%) للمسكن الأول للمواطن: {} فقط بعد الإعفاء حتى مليون ريال.",
            format_sar(calculate_saudi_rett(best.0.price, true))
        ),
    ];

    Some(ComparisonVerdict {
        winner: best.0.clone(),
        headline,
        summary,
        bullets,
    })
}

pub fn generate_valuation_memo(
    zones: &[DistrictZone],
    district_id: &str,
    area_sqm: u64,
    asking_price: u64,
    is_first_home: bool,
) -> ValuationMemo {
    let zone = zones
        .iter()
        .find(|z| z.id == district_id)
        .unwrap_or(&zones[0]);
    let asking_per_sqm = ((asking_price as f64) / (area_sqm.max(1) as f64)).round() as u64;
    let moj_per_sqm = zone.avg_price_per_sqm as u64;
    let delta_pct = ((((asking_per_sqm as f64) - (moj_per_sqm as f64))
        / (moj_per_sqm.max(1) as f64))
        * 100.0)
        .round() as i64;
    let rett_amount = calculate_saudi_rett(asking_price, is_first_home);

    let (verdict_title, verdict_tone, suggested_offer) = if delta_pct <= -5 {
        (
            "فرصة شرائية ممتازة (أقل من مؤشر العدل)".to_string(),
            "great".to_string(),
            ((asking_price as f64) * 0.98).round() as u64,
        )
    } else if delta_pct >= 7 {
        (
            "سعر أعلى من متوسط الصفقات الموثقة".to_string(),
            "high".to_string(),
            ((moj_per_sqm as f64) * (area_sqm as f64) * 1.01).round() as u64,
        )
    } else {
        (
            "سعر عادل ومتوافق مع مؤشر العدل".to_string(),
            "fair".to_string(),
            ((asking_price as f64) * 0.96).round() as u64,
        )
    };

    let negotiation_tips = vec![
        format!(
            "استند في التفاوض إلى متوسط صفقات وزارة العدل في ({}) البالغ {} ر.س/م² مع {} صفقة موثقة خلال 30 يوماً.",
            zone.name, moj_per_sqm, zone.deals_30d
        ),
        format!(
            "السعر المقترح لافتتاح التفاوض: {} مع اشتراط إفراغ إلكتروني فوري وتحقق من رخصة فال وشهادة إتمام البناء.",
            format_sar(suggested_offer)
        ),
        format!(
            "بمعدل نمو ربع سنوي +{}% في هذا النطاق، يتوقع ارتفاع القيمة السوقية للعقار خلال 24 شهراً بنسبة تقارب {:.1}%.",
            zone.qoq_growth_pct,
            zone.qoq_growth_pct * 1.6
        ),
    ];

    let delta_str = if delta_pct > 0 {
        format!("+{}%", delta_pct)
    } else {
        format!("{}%", delta_pct)
    };

    let summary_text = format!(
        "مذكرة تثمين ذكية — {}: السعر المطلوب {} ({} ر.س/م²) مقارنة بمتوسط العدل {} ر.س/م² ({}). العرض التفاوضي الموصى به: {}.",
        zone.name,
        format_sar(asking_price),
        asking_per_sqm,
        moj_per_sqm,
        delta_str,
        format_sar(suggested_offer)
    );

    ValuationMemo {
        verdict_title,
        verdict_tone,
        asking_per_sqm,
        moj_per_sqm,
        delta_pct,
        suggested_offer,
        rett_amount,
        negotiation_tips,
        summary_text,
    }
}

fn extract_first_number(s: &str) -> Option<f64> {
    let mut num = String::new();
    let mut started = false;
    for ch in s.chars() {
        if ch.is_ascii_digit() || (ch == '.' && started) {
            started = true;
            num.push(ch);
        } else if started {
            break;
        }
    }
    num.parse::<f64>().ok()
}

/// Full 5-branch Local Arabic Real Estate Intelligence Engine in Rust
pub fn ask_asir_advisor(
    query: &str,
    cities: &[CityInfo],
    properties: &[PropertyItem],
) -> AdvisorReply {
    let q = query.trim();
    let lower = q.to_lowercase();

    // 1. RETT / First-home tax question
    if lower.contains("ضريبة") || lower.contains("المسكن الأول") || lower.contains("التصرفات") {
        return AdvisorReply {
            content: "تُفرض ضريبة التصرفات العقارية في المملكة بنسبة **5%** من إجمالي قيمة العقار.\n\n• **إعفاء المسكن الأول للمواطن:** تتحمل الدولة الضريبة عمّا لا يزيد عن **1,000,000 ر.س** من سعر الشراء (توفير يصل إلى 50,000 ر.س).\n• **مثال عملي في عسير:** عند شراء فيلا بقيمة 2,890,000 ر.س في حي المحالة بأبها كمسكن أول، تُحتسب الضريبة على 1,890,000 ر.س فقط لتصبح **94,500 ر.س** بدلاً من 144,500 ر.س.\n\nيمكنك تجربة الحاسبة التفاعلية في قسم **الأدوات الذكية** أو داخل نافذة تفاصيل أي عقار.".into(),
            recommended_ids: vec!["prop-abha-oasis".into(), "prop-abha-manhal-land".into()],
        };
    }

    // 2. Airport / Abha neighborhoods
    if lower.contains("المطار")
        || lower.contains("أبها")
        || lower.contains("المحالة")
        || lower.contains("المنهل")
    {
        let rec_ids: Vec<String> = properties
            .iter()
            .filter(|p| p.city_id == "abha")
            .take(2)
            .map(|p| p.id.clone())
            .collect();
        return AdvisorReply {
            content: "أفضل الأحياء السكنية في **أبها** القريبة من مطار أبها الدولي والخدمات:\n\n1. **حي المحالة:** يبعد ~14 كم عن المطار، متوسط مؤشر العدل **4,790 ر.س/م²** ونمو ربع سنوي **+10.6%** (أعلى سيولة بـ 148 صفقة/شهر).\n2. **حي المنهل والحزام الدائري:** خيار ممتاز لبناء الفلل الفاخرة بمتوسط **3,920 ر.س/م²** وتوفر أراضٍ زاوية مكتملة الخدمات.\n3. **طريق السودة السياحي:** مثالي للشاليهات الاستثمارية على ارتفاع يتجاوز 2,600م.".into(),
            recommended_ids: rec_ids,
        };
    }

    // 3. Tourism ROI comparison
    if lower.contains("العائد")
        || lower.contains("استثمار")
        || lower.contains("رجال ألمع")
        || lower.contains("بلحمر")
        || lower.contains("تنومة")
    {
        let mut sorted = properties.to_vec();
        sorted.sort_by(|a, b| b.expected_roi_pct.partial_cmp(&a.expected_roi_pct).unwrap());
        let rec_ids: Vec<String> = sorted.iter().take(2).map(|p| p.id.clone()).collect();
        return AdvisorReply {
            content: "مقارنة **العائد السياحي والاستثماري** عبر محور عسير (وفق بيانات 2026 — محرك Rust التحليلي):\n\n• **رجال ألمع:** تتصدر العوائد الموسمية حتى **12.2% سنوياً** بفضل القرية التراثية وطلب النزل البوتيكية طوال العام.\n• **تنومة:** عوائد متوازنة بين **8.9% – 11.6%** خاصة للأكواخ الريفية والمزارع السياحية قرب جبل منعا وشلال الدهناء.\n• **بلحمر:** وجهة قوية للمجمعات التجارية على طريق السروات بعائد إيجاري مستقر حول **10.6%**.\n\nرشّحت لك أدناه أعلى الفرص عائداً في المحفظة الحالية:".into(),
            recommended_ids: rec_ids,
        };
    }

    // 4. Budget / Fog / Namas / Balasmar
    if lower.contains("النماص")
        || lower.contains("بلسمر")
        || lower.contains("ضباب")
        || lower.contains("فيلا")
        || lower.contains("مليون")
        || lower.contains("ميزانية")
    {
        let budget_num = extract_first_number(q).unwrap_or(3.5);
        let max_budget = if budget_num <= 20.0 {
            budget_num * 1_000_000.0
        } else {
            budget_num
        };
        let filter_fog_cities = lower.contains("النماص") || lower.contains("بلسمر");

        let mut candidates: Vec<&PropertyItem> = properties
            .iter()
            .filter(|p| {
                (p.price as f64) <= max_budget * 1.15
                    && (!filter_fog_cities || p.city_id == "namas" || p.city_id == "balasmar")
            })
            .collect();
        candidates.sort_by(|a, b| b.elevation_m.cmp(&a.elevation_m));

        let picked: Vec<&PropertyItem> = if !candidates.is_empty() {
            candidates.into_iter().take(2).collect()
        } else {
            properties.iter().take(2).collect()
        };

        let second_line = if let Some(p1) = picked.get(1) {
            format!(
                "• **{}** بسعر **{}** وعائد متوقع **{}% سنوياً**.\n",
                p1.title,
                format_sar(p1.price),
                p1.expected_roi_pct
            )
        } else {
            String::new()
        };

        let content = format!(
            "بناءً على تفضيلك للأجواء الضبابية والميزانية المستهدفة (~{:.1} مليون ر.س)، إليك أفضل الترشيحات في **النماص وبلسمر**:\n\n• **{}** بسعر **{}** على ارتفاع **{}م** وحرارة صيفية **{}°م**.\n{}\nتتميز النماص بـ 168 يوماً ضبابياً سنوياً ونمو ربع سنوي **+15.2%** في مؤشر وزارة العدل.",
            max_budget / 1_000_000.0,
            picked[0].title,
            format_sar(picked[0].price),
            picked[0].elevation_m,
            picked[0].summer_temp_c,
            second_line
        );

        return AdvisorReply {
            content,
            recommended_ids: picked.iter().map(|p| p.id.clone()).collect(),
        };
    }

    // 5. General market summary
    let avg_cities: String = cities
        .iter()
        .map(|c| format!("{}: {} ر.س/م² (+{}%)", c.name, c.avg_price_per_sqm, c.qoq_growth_pct))
        .collect::<Vec<_>>()
        .join("\n• ");

    AdvisorReply {
        content: format!(
            "إليك ملخصاً سريعاً لمؤشر **قمم عسير العقاري** اليوم عبر المدن الست (مباشرة من خادم Rust):\n\n• {}\n\nأخبرني بـ **ميزانيتك** أو **هدفك** (سكن عائلي / مصيف ضبابي / استثمار سياحي) لأرشح لك أنسب العقارات وأحسب لك التمويل والعائد فوراً.",
            avg_cities
        ),
        recommended_ids: vec!["prop-namas-palace".into(), "prop-rijal-lodge".into()],
    }
}

pub fn simulate_fresh_moj_deal(zones: &[DistrictZone], seq: u64) -> MojDealRecord {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.subsec_nanos() as u64)
        .unwrap_or(12345);
    let seed = nanos.wrapping_mul(6364136223846793005).wrapping_add(seq);

    let zone = &zones[(seed as usize) % zones.len()];
    let area = (((480 + ((seed >> 8) % 820)) / 10) * 10) as u32;
    let variance = 0.93 + (((seed >> 16) % 120) as f64) / 1000.0;
    let price_per_sqm = ((((zone.avg_price_per_sqm as f64) * variance) / 10.0).round() * 10.0) as u32;
    let categories = ["سكني", "تجاري", "سياحي", "سكني"];
    let category = categories[((seed >> 24) as usize) % categories.len()];
    let district = zone
        .name
        .split('—')
        .nth(1)
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|| zone.name.clone());

    MojDealRecord {
        id: format!("MOJ-ASR-{}", 94825 + (seq % 900)),
        city_id: zone.city_id.clone(),
        city_name: zone.city_name.clone(),
        district,
        category: category.into(),
        area_sqm: area,
        price_per_sqm,
        total_value: (area as u64) * (price_per_sqm as u64),
        district_avg_per_sqm: zone.avg_price_per_sqm as u32,
        timestamp_label: "الآن (محدث لحظياً من Rust)".into(),
        is_new: Some(true),
    }
}
