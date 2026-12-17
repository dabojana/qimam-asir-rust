use serde::{Deserialize, Serialize};

use crate::models::PropertyItem;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ZonePriceBreakdown {
    pub property_type: String,
    pub avg_area_sqm: u32,
    pub avg_price_per_sqm: u32,
    pub avg_total_price: u64,
    pub expected_roi_pct: f64,
    pub demand_level: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ZoneAmenityStat {
    pub id: String,
    pub label: String,
    pub emoji: String,
    pub count: u32,
    pub score_pct: u32,
    pub highlights: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ZoneYearlyTrend {
    pub year: String,
    pub land_per_sqm: u32,
    pub built_per_sqm: u32,
    pub is_forecast: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InvestmentZoneGuide {
    pub id: String,
    pub code: String,
    pub zone_tier: String,
    pub name: String,
    pub subtitle: String,
    pub city_ids: Vec<String>,
    pub area_sq_km: u32,
    pub distance_from_abha_km: u32,
    pub elevation_range_m: String,
    pub summer_range_c: String,
    pub winter_range_c: String,
    pub avg_land_per_sqm: u32,
    pub avg_built_per_sqm: u32,
    pub annual_growth_pct: f64,
    pub tourism_roi_range: String,
    pub avg_roi_pct: f64,
    pub summer_occupancy_pct: u32,
    pub annual_occupancy_pct: u32,
    pub payback_years: f64,
    pub center_lat: f64,
    pub center_lng: f64,
    pub polygon: Vec<[f64; 2]>,
    pub overview: String,
    pub vision_2030_drivers: Vec<String>,
    pub investor_highlights: Vec<String>,
    pub risk_notes: Vec<String>,
    pub price_breakdown: Vec<ZonePriceBreakdown>,
    pub amenities: Vec<ZoneAmenityStat>,
    pub yearly_trends: Vec<ZoneYearlyTrend>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InvestmentSimRequest {
    pub zone_id: String,
    pub budget_sar: u64,
    pub strategy: String, // "land" | "chalet" | "villa" | "commercial"
    pub horizon_years: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InvestmentSimResult {
    pub zone_name: String,
    pub strategy_label: String,
    pub budget_sar: u64,
    pub horizon_years: u32,
    pub annual_net_income: u64,
    pub total_rental_income: u64,
    pub projected_asset_value: u64,
    pub capital_gain: u64,
    pub total_net_profit: u64,
    pub total_roi_pct: f64,
    pub annualized_return_pct: f64,
    pub estimated_area_sqm: u32,
    pub recommendation: String,
    pub matching_properties: Vec<PropertyItem>,
}

pub fn investment_zones() -> Vec<InvestmentZoneGuide> {
    vec![
        InvestmentZoneGuide {
            id: "zone-namas-tanomah-585".into(),
            code: "ZONE #585".into(),
            zone_tier: "Zone 3 · وجهة سياحية وبيئية (رؤية 2030)".into(),
            name: "نطاق النماص وتنومة".into(),
            subtitle: "محور الضباب والغابات والسياحة البيئية والزراعية شمال أبها".into(),
            city_ids: vec!["namas".into(), "tanomah".into()],
            area_sq_km: 189,
            distance_from_abha_km: 120,
            elevation_range_m: "2,310 – 2,580 م".into(),
            summer_range_c: "14° – 25°C".into(),
            winter_range_c: "-2° – 15°C".into(),
            avg_land_per_sqm: 1520,
            avg_built_per_sqm: 4250,
            annual_growth_pct: 14.8,
            tourism_roi_range: "9.4% – 11.6%".into(),
            avg_roi_pct: 10.5,
            summer_occupancy_pct: 92,
            annual_occupancy_pct: 64,
            payback_years: 8.8,
            center_lat: 19.035,
            center_lng: 42.148,
            polygon: vec![
                [19.190, 42.060],
                [19.185, 42.205],
                [19.045, 42.235],
                [18.880, 42.220],
                [18.875, 42.105],
                [19.020, 42.085],
            ],
            overview: "يُعد نطاق النماص وتنومة (على بُعد نحو 120 كم شمال أبها بمساحة إجمالية تقارب 189 كم²) أحد أبرز النطاقات الواعدة في منطقة عسير ضمن مستهدفات رؤية السعودية 2030 للسياحة الجبلية والريفية. يجمع النطاق بين الاعتدال المناخي الصيفي والأمطار الموسمية والضباب الكثيف والطبيعة الخضراء في جبل مرير وجبل منعا وشلال الدهناء، مع أسعار أراضٍ تنافسية جداً مقارنة بعوائد التشغيل السياحي المرتفعة.".into(),
            vision_2030_drivers: vec![
                "تطوير مسارات السياحة البيئية والمنتزهات الوطنية (جبل مرير، منتزه المحفار، شلال الدهناء)".into(),
                "توسّع قطاع النُزل الريفية والمزارع السياحية المرخصة في تنومة والنماص".into(),
                "تحسين وتطوير محور طريق السروات السياحي الرابط بين أبها والنماص والطائف".into(),
                "ارتفاع الطلب من المشترين من الرياض والشرقية وجدة لتملّك المصايف العائلية".into(),
            ],
            investor_highlights: vec![
                "متوسط سعر متر الأراضي تنافسي (1,520 ر.س/م²) مع نمو سنوي قوي +14.8%.".into(),
                "أبرد أجواء صيفية في المملكة (14°–25°C) مما يرفع الإشغال السياحي فوق 90% في الذروة.".into(),
                "تنوع الفرص بين أراضي خام متعددة الاستخدام، مزارع مدرجات ريفية، وأكواخ ومنتجعات جاهزة.".into(),
                "بنية تحتية وخدمات تعليمية وصحية متكاملة (كليات جامعية، مستشفيات عامة، منتزهات ومقاهي).".into(),
            ],
            risk_notes: vec![
                "موسمية الطلب تتطلب تخطيطاً لتسويق السياحة الشتوية (تدفئة ومواقد حطب) لرفع الإشغال طوال العام.".into(),
                "التحقق من الصكوك الإلكترونية المحدثة وكروكي الارتدادات والميول الجبلية قبل الشراء.".into(),
            ],
            price_breakdown: vec![
                ZonePriceBreakdown {
                    property_type: "أراضي سكنية واستثمارية".into(),
                    avg_area_sqm: 950,
                    avg_price_per_sqm: 1520,
                    avg_total_price: 1_444_000,
                    expected_roi_pct: 11.2,
                    demand_level: "طلب مرتفع جداً".into(),
                },
                ZonePriceBreakdown {
                    property_type: "شاليهات وأكواخ ومنتجعات".into(),
                    avg_area_sqm: 1120,
                    avg_price_per_sqm: 2380,
                    avg_total_price: 2_665_000,
                    expected_roi_pct: 11.6,
                    demand_level: "ذروة سياحية".into(),
                },
                ZonePriceBreakdown {
                    property_type: "فلل جبلية بإطلالة ضباب".into(),
                    avg_area_sqm: 780,
                    avg_price_per_sqm: 4420,
                    avg_total_price: 3_450_000,
                    expected_roi_pct: 9.4,
                    demand_level: "طلب فاخر".into(),
                },
                ZonePriceBreakdown {
                    property_type: "مزارع ريفية ومدرجات".into(),
                    avg_area_sqm: 2600,
                    avg_price_per_sqm: 865,
                    avg_total_price: 2_250_000,
                    expected_roi_pct: 8.9,
                    demand_level: "نمو سياحي ريفي".into(),
                },
            ],
            amenities: vec![
                ZoneAmenityStat {
                    id: "parks".into(),
                    label: "المنتزهات والغابات".into(),
                    emoji: "🌲".into(),
                    count: 24,
                    score_pct: 96,
                    highlights: "جبل مرير، منتزه المحفار، شلال الدهناء، حديقة السلام".into(),
                },
                ZoneAmenityStat {
                    id: "cafes".into(),
                    label: "المقاهي والمطاعم المطلة".into(),
                    emoji: "☕".into(),
                    count: 42,
                    score_pct: 91,
                    highlights: "محمصة سحاب النماص، مقهى مدرجات منعا ومطلات الضباب".into(),
                },
                ZoneAmenityStat {
                    id: "edu".into(),
                    label: "الجامعات والمدارس".into(),
                    emoji: "🎓".into(),
                    count: 18,
                    score_pct: 86,
                    highlights: "كليات جامعة بيشة بالنماص، مدارس النماص وتنومة النموذجية".into(),
                },
                ZoneAmenityStat {
                    id: "health".into(),
                    label: "المستشفيات والمراكز الصحية".into(),
                    emoji: "🏥".into(),
                    count: 6,
                    score_pct: 84,
                    highlights: "مستشفى النماص العام، مستشفى تنومة العام".into(),
                },
                ZoneAmenityStat {
                    id: "mosques".into(),
                    label: "الجوامع والمساجد".into(),
                    emoji: "🕌".into(),
                    count: 36,
                    score_pct: 95,
                    highlights: "جامع الملك فهد بالنماص، جامع سبت تنومة".into(),
                },
                ZoneAmenityStat {
                    id: "roads".into(),
                    label: "محاور الطرق والوصول".into(),
                    emoji: "🛣️".into(),
                    count: 4,
                    score_pct: 82,
                    highlights: "طريق السروات السياحي (120 كم من أبها · 108–138 كم للمطار)".into(),
                },
            ],
            yearly_trends: vec![
                ZoneYearlyTrend { year: "2022".into(), land_per_sqm: 1080, built_per_sqm: 3120, is_forecast: false },
                ZoneYearlyTrend { year: "2023".into(), land_per_sqm: 1195, built_per_sqm: 3410, is_forecast: false },
                ZoneYearlyTrend { year: "2024".into(), land_per_sqm: 1320, built_per_sqm: 3740, is_forecast: false },
                ZoneYearlyTrend { year: "2025".into(), land_per_sqm: 1425, built_per_sqm: 4010, is_forecast: false },
                ZoneYearlyTrend { year: "2026".into(), land_per_sqm: 1520, built_per_sqm: 4250, is_forecast: false },
                ZoneYearlyTrend { year: "2027*".into(), land_per_sqm: 1690, built_per_sqm: 4640, is_forecast: true },
                ZoneYearlyTrend { year: "2028*".into(), land_per_sqm: 1870, built_per_sqm: 5050, is_forecast: true },
                ZoneYearlyTrend { year: "2030*".into(), land_per_sqm: 2240, built_per_sqm: 5890, is_forecast: true },
            ],
        },
        InvestmentZoneGuide {
            id: "zone-abha-soudah-101".into(),
            code: "ZONE #101".into(),
            zone_tier: "Zone 1 · العاصمة ومشروع قمم السودة".into(),
            name: "نطاق أبها وقمم السودة".into(),
            subtitle: "أعلى سيولة عقارية في عسير وقرب مباشر من المطار ومشروع قمم السودة".into(),
            city_ids: vec!["abha".into()],
            area_sq_km: 245,
            distance_from_abha_km: 0,
            elevation_range_m: "2,245 – 2,990 م".into(),
            summer_range_c: "14° – 27°C".into(),
            winter_range_c: "-2° – 18°C".into(),
            avg_land_per_sqm: 2150,
            avg_built_per_sqm: 4480,
            annual_growth_pct: 11.4,
            tourism_roi_range: "8.1% – 11.4%".into(),
            avg_roi_pct: 9.6,
            summer_occupancy_pct: 94,
            annual_occupancy_pct: 74,
            payback_years: 9.4,
            center_lat: 18.248,
            center_lng: 42.495,
            polygon: vec![
                [18.315, 42.340],
                [18.310, 42.610],
                [18.180, 42.600],
                [18.185, 42.350],
            ],
            overview: "يمثل نطاق أبها وطريق السودة القلب الإداري والاستثماري الأعلى سيولة في منطقة عسير (280+ صفقة عدل شهرياً)، مدفوعاً بمشروع قمم السودة وتوسعة مطار أبها الدولي والمدينة العالية، ما يجعله الخيار الأول للباحثين عن أمان رأسمالي وسيولة إعادة بيع عالية.".into(),
            vision_2030_drivers: vec![
                "مشروع قمم السودة التطويري العالمي وتلفريك ومنتجعات القمم".into(),
                "تطوير وتوسعة مطار أبها الدولي لرفع الطاقة الاستيعابية للزوار".into(),
                "مشاريع الأنسنة وممشى الضباب والمدينة العالية بوسط أبها".into(),
            ],
            investor_highlights: vec![
                "أعلى حجم صفقات موثقة في البورصة العقارية بالمنطقة (سيولة سريعة).".into(),
                "إشغال متوازن طوال العام بفضل القطاع الحكومي والجامعي والسياحي.".into(),
                "قرب مباشر من المطار (14–32 كم) والمستشفيات والمدارس الأهلية.".into(),
            ],
            risk_notes: vec![
                "ارتفاع سعر الدخول في أحياء الذروة مثل المحالة يتطلب انتقاء الفرص الأقل من مؤشر العدل.".into(),
            ],
            price_breakdown: vec![
                ZonePriceBreakdown {
                    property_type: "أراضي سكنية (المنهل / المحالة)".into(),
                    avg_area_sqm: 660,
                    avg_price_per_sqm: 2150,
                    avg_total_price: 1_419_000,
                    expected_roi_pct: 8.5,
                    demand_level: "سيولة عالية جداً".into(),
                },
                ZonePriceBreakdown {
                    property_type: "فلل حديثة (حي المحالة)".into(),
                    avg_area_sqm: 625,
                    avg_price_per_sqm: 4620,
                    avg_total_price: 2_890_000,
                    expected_roi_pct: 8.1,
                    demand_level: "طلب عائلي مستقر".into(),
                },
                ZonePriceBreakdown {
                    property_type: "شاليهات ومنتجعات السودة".into(),
                    avg_area_sqm: 960,
                    avg_price_per_sqm: 3940,
                    avg_total_price: 3_780_000,
                    expected_roi_pct: 11.4,
                    demand_level: "طلب قياسي".into(),
                },
            ],
            amenities: vec![
                ZoneAmenityStat { id: "airport".into(), label: "المطار والربط الجوي".into(), emoji: "✈️".into(), count: 1, score_pct: 98, highlights: "مطار أبها الدولي على بُعد 14–32 كم".into() },
                ZoneAmenityStat { id: "parks".into(), label: "المنتزهات والحدائق".into(), emoji: "🌲".into(), count: 32, score_pct: 95, highlights: "قمم السودة، أبو خيال، منتزه السلام، المدينة العالية".into() },
                ZoneAmenityStat { id: "health".into(), label: "المستشفيات التخصصية".into(), emoji: "🏥".into(), count: 14, score_pct: 94, highlights: "مستشفى عسير المركزي والمستشفيات الخاصة".into() },
                ZoneAmenityStat { id: "edu".into(), label: "الجامعات والمدارس".into(), emoji: "🎓".into(), count: 48, score_pct: 96, highlights: "جامعة الملك خالد، مدارس منارات أبها".into() },
            ],
            yearly_trends: vec![
                ZoneYearlyTrend { year: "2022".into(), land_per_sqm: 1680, built_per_sqm: 3650, is_forecast: false },
                ZoneYearlyTrend { year: "2023".into(), land_per_sqm: 1810, built_per_sqm: 3890, is_forecast: false },
                ZoneYearlyTrend { year: "2024".into(), land_per_sqm: 1940, built_per_sqm: 4120, is_forecast: false },
                ZoneYearlyTrend { year: "2025".into(), land_per_sqm: 2050, built_per_sqm: 4310, is_forecast: false },
                ZoneYearlyTrend { year: "2026".into(), land_per_sqm: 2150, built_per_sqm: 4480, is_forecast: false },
                ZoneYearlyTrend { year: "2027*".into(), land_per_sqm: 2340, built_per_sqm: 4820, is_forecast: true },
                ZoneYearlyTrend { year: "2028*".into(), land_per_sqm: 2560, built_per_sqm: 5190, is_forecast: true },
                ZoneYearlyTrend { year: "2030*".into(), land_per_sqm: 2980, built_per_sqm: 5940, is_forecast: true },
            ],
        },
        InvestmentZoneGuide {
            id: "zone-rijal-almaa-304".into(),
            code: "ZONE #304".into(),
            zone_tier: "Zone 2 · التراث العالمي والمشتى الدافئ".into(),
            name: "نطاق رجال ألمع التراثي".into(),
            subtitle: "أعلى عائد تشغيل سياحي في عسير (12.2%) ووجهة المشتى الشتوي الدافئ".into(),
            city_ids: vec!["rijal-almaa".into()],
            area_sq_km: 142,
            distance_from_abha_km: 48,
            elevation_range_m: "1,450 – 1,750 م".into(),
            summer_range_c: "21° – 32°C".into(),
            winter_range_c: "10° – 22°C".into(),
            avg_land_per_sqm: 1380,
            avg_built_per_sqm: 3890,
            annual_growth_pct: 16.4,
            tourism_roi_range: "11.5% – 13.0%".into(),
            avg_roi_pct: 12.2,
            summer_occupancy_pct: 82,
            annual_occupancy_pct: 78,
            payback_years: 7.9,
            center_lat: 18.215,
            center_lng: 42.275,
            polygon: vec![
                [18.260, 42.225],
                [18.255, 42.325],
                [18.170, 42.320],
                [18.175, 42.220],
            ],
            overview: "يتصدر نطاق رجال ألمع معدلات النمو الربعي (+16.4%) والعائد التشغيلي السياحي (12.2%) بفضل القرية التراثية العالمية ودفء أجوائه الشتوية (10°–22°C) التي تجذب السياح طوال الشتاء والربيع عند انخفاض الحرارة في أبها والنماص.".into(),
            vision_2030_drivers: vec![
                "تأهيل قرية رجال التراثية والربط السياحي مع عقبة الصماء وقمم السودة".into(),
                "ازدهار النُزل البوتيكية الحجرية وتجارب العسل والقط العسيري".into(),
            ],
            investor_highlights: vec![
                "موسم تشغيل شبه سنوي (مشتى دافئ + سياحة تراثية عالمية).".into(),
                "أسرع فترة استرداد لرأس المال في عسير (نحو 7.9 سنوات).".into(),
            ],
            risk_notes: vec![
                "ضرورة الالتزام بالهوية المعمارية العسيرية والحجر الطبيعي في التراخيص السياحية.".into(),
            ],
            price_breakdown: vec![
                ZonePriceBreakdown {
                    property_type: "أراضي سياحية وتراثية".into(),
                    avg_area_sqm: 850,
                    avg_price_per_sqm: 1380,
                    avg_total_price: 1_173_000,
                    expected_roi_pct: 11.8,
                    demand_level: "نمو قياسي".into(),
                },
                ZonePriceBreakdown {
                    property_type: "نُزل بوتيكية ومنتجعات جبلية".into(),
                    avg_area_sqm: 890,
                    avg_price_per_sqm: 3650,
                    avg_total_price: 3_250_000,
                    expected_roi_pct: 12.2,
                    demand_level: "أعلى عائد في عسير".into(),
                },
            ],
            amenities: vec![
                ZoneAmenityStat { id: "heritage".into(), label: "المعالم التراثية والمتاحف".into(), emoji: "🏛️".into(), count: 12, score_pct: 98, highlights: "قرية رجال التراثية، متاحف العمارة والقط العسيري".into() },
                ZoneAmenityStat { id: "cafes".into(), label: "المقاهي وأكواخ العسل".into(), emoji: "☕".into(), count: 28, score_pct: 90, highlights: "كوخ العسل الجبلي ومطلات الشعبين".into() },
                ZoneAmenityStat { id: "health".into(), label: "الخدمات الصحية".into(), emoji: "🏥".into(), count: 5, score_pct: 82, highlights: "مستشفى رجال ألمع العام".into() },
                ZoneAmenityStat { id: "parks".into(), label: "الأودية والمنتزهات".into(), emoji: "🌿".into(), count: 14, score_pct: 89, highlights: "منتزه العوص السياحي والمدرجات الخضراء".into() },
            ],
            yearly_trends: vec![
                ZoneYearlyTrend { year: "2022".into(), land_per_sqm: 910, built_per_sqm: 2740, is_forecast: false },
                ZoneYearlyTrend { year: "2023".into(), land_per_sqm: 1030, built_per_sqm: 3020, is_forecast: false },
                ZoneYearlyTrend { year: "2024".into(), land_per_sqm: 1160, built_per_sqm: 3340, is_forecast: false },
                ZoneYearlyTrend { year: "2025".into(), land_per_sqm: 1270, built_per_sqm: 3620, is_forecast: false },
                ZoneYearlyTrend { year: "2026".into(), land_per_sqm: 1380, built_per_sqm: 3890, is_forecast: false },
                ZoneYearlyTrend { year: "2027*".into(), land_per_sqm: 1580, built_per_sqm: 4320, is_forecast: true },
                ZoneYearlyTrend { year: "2028*".into(), land_per_sqm: 1810, built_per_sqm: 4790, is_forecast: true },
                ZoneYearlyTrend { year: "2030*".into(), land_per_sqm: 2290, built_per_sqm: 5680, is_forecast: true },
            ],
        },
        InvestmentZoneGuide {
            id: "zone-balahmar-balasmar-412".into(),
            code: "ZONE #412".into(),
            zone_tier: "Zone 3 · بوابة السروات وغابات العرعر".into(),
            name: "نطاق بلحمر وبلسمر".into(),
            subtitle: "فرصة دخول مبكرة على طريق السروات التجاري ومطلات غابات العرعر".into(),
            city_ids: vec!["balahmar".into(), "balasmar".into()],
            area_sq_km: 164,
            distance_from_abha_km: 68,
            elevation_range_m: "2,420 – 2,520 م".into(),
            summer_range_c: "14° – 26°C".into(),
            winter_range_c: "-1° – 16°C".into(),
            avg_land_per_sqm: 1290,
            avg_built_per_sqm: 3480,
            annual_growth_pct: 12.4,
            tourism_roi_range: "9.8% – 10.6%".into(),
            avg_roi_pct: 10.2,
            summer_occupancy_pct: 87,
            annual_occupancy_pct: 62,
            payback_years: 9.1,
            center_lat: 18.685,
            center_lng: 42.298,
            polygon: vec![
                [18.830, 42.210],
                [18.825, 42.360],
                [18.540, 42.390],
                [18.545, 42.255],
            ],
            overview: "يمثل محور بلحمر وبلسمر نقطة الالتقاء التجارية والسياحية بين أبها وتنومة والنماص على ارتفاع يتجاوز 2,420م، مع تكلفة دخول أقل من أبها بـ 35% وعوائد إيجارية مستقرة للمجمعات التجارية والفلل المطلة على غابات العرعر.".into(),
            vision_2030_drivers: vec![
                "نمو حركة المسافرين الصيفية على طريق الطائف – أبها السياحي بنسبة +24%".into(),
                "تطوير منتزهات الشعف وحظوة وجبل هادا كوجهات تخييم ونُزل غابات".into(),
            ],
            investor_highlights: vec![
                "أفضل نقطة سعر دخول للمتر التجاري والسكني على محور السروات.".into(),
                "عقود إيجار تجارية طويلة الأجل للمجمعات والبوليفاردات السياحية (10.6%).".into(),
            ],
            risk_notes: vec![
                "يفضّل التركيز على المواقع المطلة مباشرة على طريق السروات أو حافة غابات العرعر.".into(),
            ],
            price_breakdown: vec![
                ZonePriceBreakdown {
                    property_type: "أراضي على طريق السروات".into(),
                    avg_area_sqm: 900,
                    avg_price_per_sqm: 1290,
                    avg_total_price: 1_161_000,
                    expected_roi_pct: 10.4,
                    demand_level: "فرصة دخول مبكرة".into(),
                },
                ZonePriceBreakdown {
                    property_type: "فلل ومطلات غابات العرعر".into(),
                    avg_area_sqm: 820,
                    avg_price_per_sqm: 3150,
                    avg_total_price: 2_580_000,
                    expected_roi_pct: 9.8,
                    demand_level: "طلب مصيفي نشط".into(),
                },
                ZonePriceBreakdown {
                    property_type: "مجمعات وبوليفارد تجاري".into(),
                    avg_area_sqm: 1450,
                    avg_price_per_sqm: 3210,
                    avg_total_price: 4_650_000,
                    expected_roi_pct: 10.6,
                    demand_level: "دخل إيجاري فوري".into(),
                },
            ],
            amenities: vec![
                ZoneAmenityStat { id: "parks".into(), label: "غابات العرعر والمنتزهات".into(), emoji: "🌲".into(), count: 16, score_pct: 92, highlights: "منتزه الشعف، حظوة، جبل هادا".into() },
                ZoneAmenityStat { id: "roads".into(), label: "محور السروات التجاري".into(), emoji: "🛣️".into(), count: 3, score_pct: 94, highlights: "واجهة مباشرة على الطريق الرابط بين أبها والنماص".into() },
                ZoneAmenityStat { id: "health".into(), label: "المستشفيات العامة".into(), emoji: "🏥".into(), count: 4, score_pct: 83, highlights: "مستشفى بلحمر العام، مستشفى بلسمر العام".into() },
                ZoneAmenityStat { id: "cafes".into(), label: "المقاهي والمطلات".into(), emoji: "☕".into(), count: 22, score_pct: 86, highlights: "مقهى رذاذ العرعر وإطلالة السروات".into() },
            ],
            yearly_trends: vec![
                ZoneYearlyTrend { year: "2022".into(), land_per_sqm: 940, built_per_sqm: 2680, is_forecast: false },
                ZoneYearlyTrend { year: "2023".into(), land_per_sqm: 1020, built_per_sqm: 2890, is_forecast: false },
                ZoneYearlyTrend { year: "2024".into(), land_per_sqm: 1110, built_per_sqm: 3100, is_forecast: false },
                ZoneYearlyTrend { year: "2025".into(), land_per_sqm: 1200, built_per_sqm: 3290, is_forecast: false },
                ZoneYearlyTrend { year: "2026".into(), land_per_sqm: 1290, built_per_sqm: 3480, is_forecast: false },
                ZoneYearlyTrend { year: "2027*".into(), land_per_sqm: 1420, built_per_sqm: 3790, is_forecast: true },
                ZoneYearlyTrend { year: "2028*".into(), land_per_sqm: 1560, built_per_sqm: 4120, is_forecast: true },
                ZoneYearlyTrend { year: "2030*".into(), land_per_sqm: 1890, built_per_sqm: 4820, is_forecast: true },
            ],
        },
    ]
}

pub fn simulate_zone_investment(
    zones: &[InvestmentZoneGuide],
    properties: &[PropertyItem],
    req: &InvestmentSimRequest,
) -> InvestmentSimResult {
    let zone = zones
        .iter()
        .find(|z| z.id == req.zone_id)
        .unwrap_or(&zones[0]);
    let years = req.horizon_years.clamp(1, 20);
    let budget = req.budget_sar.max(100_000);

    let (strategy_label, rental_yield_pct, appreciation_factor, price_per_sqm) =
        match req.strategy.as_str() {
            "land" => (
                "أرض خام للاستثمار الرأسمالي".to_string(),
                0.0_f64,
                0.78_f64,
                zone.avg_land_per_sqm.max(1),
            ),
            "chalet" => (
                "شاليه أو نُزل سياحي موسمي".to_string(),
                (zone.avg_roi_pct + 1.1).min(13.5),
                0.52_f64,
                ((zone.avg_built_per_sqm as f64) * 0.72).round() as u32,
            ),
            "commercial" => (
                "معرض أو مجمع تجاري مدر للدخل".to_string(),
                (zone.avg_roi_pct + 0.4).min(12.0),
                0.55_f64,
                ((zone.avg_built_per_sqm as f64) * 0.85).round() as u32,
            ),
            _ => (
                "فيلا جبلية سكنية واستثمارية".to_string(),
                (zone.avg_roi_pct - 1.2).max(6.5),
                0.60_f64,
                zone.avg_built_per_sqm.max(1),
            ),
        };

    let annual_appreciation = ((zone.annual_growth_pct / 100.0) * appreciation_factor).min(0.115);
    let annual_net_income = ((budget as f64) * (rental_yield_pct / 100.0)).round() as u64;
    let total_rental_income = annual_net_income * (years as u64);
    let projected_asset_value =
        ((budget as f64) * (1.0 + annual_appreciation).powi(years as i32)).round() as u64;
    let capital_gain = projected_asset_value.saturating_sub(budget);
    let total_net_profit = total_rental_income + capital_gain;
    let total_roi_pct =
        (((total_net_profit as f64) / (budget as f64)) * 100.0 * 10.0).round() / 10.0;
    let annualized_return_pct = ((total_roi_pct / (years as f64)) * 10.0).round() / 10.0;
    let estimated_area_sqm = ((budget as f64) / (price_per_sqm.max(1) as f64)).round() as u32;

    let mut matching: Vec<PropertyItem> = properties
        .iter()
        .filter(|p| zone.city_ids.contains(&p.city_id))
        .cloned()
        .collect();
    matching.sort_by_key(|p| (p.price as i64 - budget as i64).unsigned_abs());
    matching.truncate(3);

    let recommendation = if req.strategy == "land" {
        format!(
            "بميزانية تقارب {} ر.س في {} يمكنك امتلاك نحو {} م² من الأراضي الواعدة، مع نمو رأسمالي تقديري {:.1}% خلال {} سنوات بفضل مشاريع رؤية 2030.",
            budget, zone.name, estimated_area_sqm, total_roi_pct, years
        )
    } else {
        format!(
            "تجمع استراتيجية ({}) في {} بين تدفق نقدي سنوي صافي يقارب {} ر.س ونمو رأسمالي يصل إلى {} ر.س خلال {} سنوات بعائد كلي {:.1}%.",
            strategy_label, zone.name, annual_net_income, capital_gain, years, total_roi_pct
        )
    };

    InvestmentSimResult {
        zone_name: zone.name.clone(),
        strategy_label,
        budget_sar: budget,
        horizon_years: years,
        annual_net_income,
        total_rental_income,
        projected_asset_value,
        capital_gain,
        total_net_profit,
        total_roi_pct,
        annualized_return_pct,
        estimated_area_sqm,
        recommendation,
        matching_properties: matching,
    }
}
