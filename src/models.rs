use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CityInfo {
    pub id: String,
    pub name: String,
    pub lat: f64,
    pub lng: f64,
    pub elevation_m: i32,
    pub summer_temp_c: f64,
    pub fog_days_per_year: i32,
    pub avg_price_per_sqm: i32,
    pub qoq_growth_pct: f64,
    pub deals_30d: i32,
    pub tourism_index: i32,
    pub corridor_order: i32,
    pub tagline: String,
    pub color: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DistrictZone {
    pub id: String,
    pub city_id: String,
    pub city_name: String,
    pub name: String,
    pub lat: f64,
    pub lng: f64,
    pub elevation_m: i32,
    pub summer_temp_c: f64,
    pub avg_price_per_sqm: i32,
    pub deals_30d: i32,
    pub qoq_growth_pct: f64,
    pub tourism_score: i32,
    pub tier_label: String,
    pub tier_color: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PropertyItem {
    pub id: String,
    pub title: String,
    pub city_id: String,
    pub city_name: String,
    pub district: String,
    #[serde(rename = "type")]
    pub prop_type: String,
    pub price: u64,
    pub area_sqm: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub built_area_sqm: Option<u32>,
    pub elevation_m: i32,
    pub summer_temp_c: f64,
    pub fog_days_per_year: i32,
    pub expected_roi_pct: f64,
    pub moj_avg_per_sqm: u32,
    pub airport_distance_km: u32,
    pub orientation: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bedrooms: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bathrooms: Option<u32>,
    pub lat: f64,
    pub lng: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub image: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_land_plot: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub survey_code: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub survey_dimensions: Option<String>,
    pub fal_license: String,
    pub broker_license: String,
    pub deed_status: String,
    pub description: String,
    pub features: Vec<String>,
    pub added_days_ago: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub badge: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MountainLandmark {
    pub id: String,
    pub name: String,
    pub city_id: String,
    pub lat: f64,
    pub lng: f64,
    pub elevation_m: i32,
    pub category: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PoiCategoryInfo {
    pub id: String,
    pub label: String,
    pub emoji: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NearbyPoi {
    pub id: String,
    pub name: String,
    pub category: String,
    pub city_id: String,
    pub lat: f64,
    pub lng: f64,
    pub rating: f64,
    pub reviews: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MojMonthlyTrend {
    pub month: String,
    pub abha: u32,
    pub namas: u32,
    pub rijal: u32,
    pub tanomah: u32,
    pub balasmar: u32,
    pub balahmar: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MojDealRecord {
    pub id: String,
    pub city_id: String,
    pub city_name: String,
    pub district: String,
    pub category: String,
    pub area_sqm: u32,
    pub price_per_sqm: u32,
    pub total_value: u64,
    pub district_avg_per_sqm: u32,
    pub timestamp_label: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_new: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NearbyProperty {
    #[serde(flatten)]
    pub property: PropertyItem,
    pub distance_km: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpatialScanResult {
    pub lat: f64,
    pub lng: f64,
    pub radius_km: f64,
    pub nearest_city_name: String,
    pub nearest_district_name: String,
    pub estimated_price_per_sqm: i32,
    pub estimated_elevation_m: i32,
    pub estimated_summer_temp_c: f64,
    pub nearby_properties: Vec<NearbyProperty>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ElevationPoint {
    pub label: String,
    pub elevation: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ComputedMountainRoute {
    pub coordinates: Vec<[f64; 2]>,
    pub distance_km: f64,
    pub duration_minutes: u32,
    pub elevation_gain_m: i32,
    pub elevation_profile: Vec<ElevationPoint>,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MortgageResult {
    pub down_payment: u64,
    pub loan_amount: u64,
    pub monthly_payment: u64,
    pub total_payable: u64,
    pub rett_amount: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TourismYieldResult {
    pub net_annual: u64,
    pub net_yield_pct: f64,
    pub payback_years: f64,
    pub value_in_5_years: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AffordabilityResult {
    pub max_monthly_installment: u64,
    pub max_loan: u64,
    pub max_property_budget: u64,
    pub estimated_rett: u64,
    pub matching_properties: Vec<PropertyItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ComparisonVerdict {
    pub winner: PropertyItem,
    pub headline: String,
    pub summary: String,
    pub bullets: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ValuationMemo {
    pub verdict_title: String,
    pub verdict_tone: String,
    pub asking_per_sqm: u64,
    pub moj_per_sqm: u64,
    pub delta_pct: i64,
    pub suggested_offer: u64,
    pub rett_amount: u64,
    pub negotiation_tips: Vec<String>,
    pub summary_text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdvisorReply {
    pub content: String,
    pub recommended_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ViewingBooking {
    pub id: String,
    pub property_id: String,
    pub property_title: String,
    pub visitor_name: String,
    pub visitor_phone: String,
    pub visit_date: String,
    pub status: String,
}
