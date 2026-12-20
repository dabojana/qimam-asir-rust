mod abha_places;
mod ai_engine;
mod data;
mod investment;
mod live_intel;
mod models;
mod spatial;

use std::net::SocketAddr;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;

use axum::{
    extract::{Query, State},
    http::StatusCode,
    routing::{get, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;
use tower_http::{
    cors::CorsLayer,
    services::{ServeDir, ServeFile},
};

use crate::abha_places::{AbhaNearbyResponse, AbhaPlacesService};
use crate::investment::{InvestmentSimRequest, InvestmentSimResult, InvestmentZoneGuide};
use crate::live_intel::{
    CityLiveWeatherBadge, LiveClimateIntel, LiveIntelService, WikiCityGuide,
};
use crate::models::{
    AdvisorReply, AffordabilityResult, CityInfo, ComparisonVerdict, ComputedMountainRoute,
    DistrictZone, MojDealRecord, MojMonthlyTrend, MortgageResult, MountainLandmark, NearbyPoi,
    PoiCategoryInfo, PropertyItem, SpatialScanResult, TourismYieldResult, ValuationMemo,
    ViewingBooking,
};

struct AppState {
    cities: Vec<CityInfo>,
    zones: Vec<DistrictZone>,
    properties: Vec<PropertyItem>,
    landmarks: Vec<MountainLandmark>,
    poi_categories: Vec<PoiCategoryInfo>,
    nearby_pois: Vec<NearbyPoi>,
    moj_monthly_trends: Vec<MojMonthlyTrend>,
    property_types: Vec<String>,
    investment_zones: Vec<InvestmentZoneGuide>,
    moj_deals: RwLock<Vec<MojDealRecord>>,
    bookings: RwLock<Vec<ViewingBooking>>,
    deal_seq: AtomicU64,
    live_intel: LiveIntelService,
    abha_places: AbhaPlacesService,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct BootstrapPayload {
    engine: String,
    cities: Vec<CityInfo>,
    zones: Vec<DistrictZone>,
    properties: Vec<PropertyItem>,
    landmarks: Vec<MountainLandmark>,
    poi_categories: Vec<PoiCategoryInfo>,
    nearby_pois: Vec<NearbyPoi>,
    moj_monthly_trends: Vec<MojMonthlyTrend>,
    moj_deals: Vec<MojDealRecord>,
    property_types: Vec<String>,
}

#[derive(Serialize)]
struct HealthPayload {
    status: &'static str,
    engine: &'static str,
    version: &'static str,
}

#[derive(Deserialize)]
struct PropertyQuery {
    city: Option<String>,
    #[serde(rename = "type")]
    prop_type: Option<String>,
    q: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SpatialScanRequest {
    lat: f64,
    lng: f64,
    radius_km: Option<f64>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RouteEndpoint {
    lat: f64,
    lng: f64,
    elevation_m: i32,
    name: String,
}

#[derive(Deserialize)]
struct RouteRequest {
    from: RouteEndpoint,
    to: RouteEndpoint,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CompareRequest {
    ids: Vec<String>,
    goal: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ValuationRequest {
    district_id: String,
    area_sqm: u64,
    asking_price: u64,
    is_first_home: Option<bool>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct MortgageRequest {
    price: u64,
    down_payment_pct: f64,
    years: u32,
    annual_profit_rate_pct: f64,
    is_first_home: Option<bool>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TourismYieldRequest {
    city_id: String,
    property_value: u64,
    peak_rate: u64,
    peak_nights: u32,
    off_peak_nights: u32,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct AffordabilityRequest {
    monthly_salary: u64,
    monthly_obligations: u64,
    available_down_payment: u64,
    loan_years: u32,
}

#[derive(Deserialize)]
struct AdvisorRequest {
    query: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct BookingRequest {
    property_id: String,
    property_title: String,
    visitor_name: String,
    visitor_phone: String,
    visit_date: String,
}

async fn get_health() -> Json<HealthPayload> {
    Json(HealthPayload {
        status: "ok",
        engine: "Rust + Axum + Tokio",
        version: env!("CARGO_PKG_VERSION"),
    })
}

async fn get_bootstrap(State(state): State<Arc<AppState>>) -> Json<BootstrapPayload> {
    let deals = state.moj_deals.read().await.clone();
    Json(BootstrapPayload {
        engine: "Rust + Axum + Tokio".into(),
        cities: state.cities.clone(),
        zones: state.zones.clone(),
        properties: state.properties.clone(),
        landmarks: state.landmarks.clone(),
        poi_categories: state.poi_categories.clone(),
        nearby_pois: state.nearby_pois.clone(),
        moj_monthly_trends: state.moj_monthly_trends.clone(),
        moj_deals: deals,
        property_types: state.property_types.clone(),
    })
}

async fn get_properties(
    State(state): State<Arc<AppState>>,
    Query(params): Query<PropertyQuery>,
) -> Json<Vec<PropertyItem>> {
    let filtered = state
        .properties
        .iter()
        .filter(|p| {
            if let Some(ref c) = params.city {
                if c != "all" && &p.city_id != c {
                    return false;
                }
            }
            if let Some(ref t) = params.prop_type {
                if t != "all" && &p.prop_type != t {
                    return false;
                }
            }
            if let Some(ref q) = params.q {
                let q = q.trim();
                if !q.is_empty()
                    && !p.title.contains(q)
                    && !p.city_name.contains(q)
                    && !p.district.contains(q)
                {
                    return false;
                }
            }
            true
        })
        .cloned()
        .collect();

    Json(filtered)
}

async fn get_moj_deals(State(state): State<Arc<AppState>>) -> Json<Vec<MojDealRecord>> {
    Json(state.moj_deals.read().await.clone())
}

async fn post_simulate_moj_deal(State(state): State<Arc<AppState>>) -> Json<MojDealRecord> {
    let seq = state.deal_seq.fetch_add(1, Ordering::Relaxed);
    let fresh = ai_engine::simulate_fresh_moj_deal(&state.zones, seq);
    let mut deals = state.moj_deals.write().await;
    for d in deals.iter_mut() {
        d.is_new = Some(false);
    }
    deals.insert(0, fresh.clone());
    deals.truncate(12);
    Json(fresh)
}

async fn post_spatial_scan(
    State(state): State<Arc<AppState>>,
    Json(req): Json<SpatialScanRequest>,
) -> Json<SpatialScanResult> {
    let radius = req.radius_km.unwrap_or(25.0);
    Json(spatial::compute_spatial_scan(
        req.lat,
        req.lng,
        radius,
        &state.zones,
        &state.properties,
    ))
}

async fn post_route(Json(req): Json<RouteRequest>) -> Json<ComputedMountainRoute> {
    Json(spatial::compute_mountain_route(
        req.from.lat,
        req.from.lng,
        req.from.elevation_m,
        &req.from.name,
        req.to.lat,
        req.to.lng,
        req.to.elevation_m,
        &req.to.name,
    ))
}

async fn post_compare(
    State(state): State<Arc<AppState>>,
    Json(req): Json<CompareRequest>,
) -> Result<Json<ComparisonVerdict>, StatusCode> {
    let selected: Vec<PropertyItem> = state
        .properties
        .iter()
        .filter(|p| req.ids.contains(&p.id))
        .cloned()
        .collect();

    let goal = req.goal.as_deref().unwrap_or("family");
    ai_engine::generate_comparison_verdict(&selected, goal)
        .map(Json)
        .ok_or(StatusCode::BAD_REQUEST)
}

async fn post_valuation(
    State(state): State<Arc<AppState>>,
    Json(req): Json<ValuationRequest>,
) -> Json<ValuationMemo> {
    Json(ai_engine::generate_valuation_memo(
        &state.zones,
        &req.district_id,
        req.area_sqm,
        req.asking_price,
        req.is_first_home.unwrap_or(true),
    ))
}

async fn post_mortgage(Json(req): Json<MortgageRequest>) -> Json<MortgageResult> {
    Json(spatial::calculate_mortgage(
        req.price,
        req.down_payment_pct,
        req.years,
        req.annual_profit_rate_pct,
        req.is_first_home.unwrap_or(true),
    ))
}

async fn post_tourism_yield(
    State(state): State<Arc<AppState>>,
    Json(req): Json<TourismYieldRequest>,
) -> Json<TourismYieldResult> {
    let city = state
        .cities
        .iter()
        .find(|c| c.id == req.city_id)
        .unwrap_or(&state.cities[0]);
    Json(spatial::calculate_tourism_yield(
        city,
        req.property_value,
        req.peak_rate,
        req.peak_nights,
        req.off_peak_nights,
    ))
}

async fn post_affordability(
    State(state): State<Arc<AppState>>,
    Json(req): Json<AffordabilityRequest>,
) -> Json<AffordabilityResult> {
    Json(spatial::calculate_affordability(
        req.monthly_salary,
        req.monthly_obligations,
        req.available_down_payment,
        req.loan_years,
        &state.properties,
    ))
}

async fn post_advisor(
    State(state): State<Arc<AppState>>,
    Json(req): Json<AdvisorRequest>,
) -> Json<AdvisorReply> {
    Json(ai_engine::ask_asir_advisor(
        &req.query,
        &state.cities,
        &state.properties,
    ))
}

async fn post_booking(
    State(state): State<Arc<AppState>>,
    Json(req): Json<BookingRequest>,
) -> Json<ViewingBooking> {
    let mut bookings = state.bookings.write().await;
    let booking = ViewingBooking {
        id: format!("BK-ASR-{}", 1001 + bookings.len()),
        property_id: req.property_id,
        property_title: req.property_title,
        visitor_name: req.visitor_name,
        visitor_phone: req.visitor_phone,
        visit_date: req.visit_date,
        status: "مؤكد عبر خادم Rust".into(),
    };
    bookings.push(booking.clone());
    Json(booking)
}

async fn get_bookings(State(state): State<Arc<AppState>>) -> Json<Vec<ViewingBooking>> {
    Json(state.bookings.read().await.clone())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct LiveClimateQuery {
    lat: f64,
    lng: f64,
    orientation: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct LiveWikiQuery {
    city_id: Option<String>,
}

async fn get_live_climate(
    State(state): State<Arc<AppState>>,
    Query(params): Query<LiveClimateQuery>,
) -> Json<LiveClimateIntel> {
    Json(
        state
            .live_intel
            .fetch_live_climate(params.lat, params.lng, params.orientation.as_deref())
            .await,
    )
}

async fn get_live_wiki(
    State(state): State<Arc<AppState>>,
    Query(params): Query<LiveWikiQuery>,
) -> Json<WikiCityGuide> {
    let cid = params.city_id.as_deref().unwrap_or("all");
    Json(state.live_intel.fetch_wiki_city_guide(cid).await)
}

async fn get_live_cities_weather(
    State(state): State<Arc<AppState>>,
) -> Json<Vec<CityLiveWeatherBadge>> {
    Json(state.live_intel.fetch_all_cities_weather(&state.cities).await)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct AbhaNearbyQuery {
    lat: f64,
    lng: f64,
    radius_km: Option<f64>,
}

async fn get_abha_nearby(
    State(state): State<Arc<AppState>>,
    Query(params): Query<AbhaNearbyQuery>,
) -> Json<AbhaNearbyResponse> {
    let radius = params.radius_km.unwrap_or(6.0);
    Json(
        state
            .abha_places
            .fetch_abha_nearby(params.lat, params.lng, radius)
            .await,
    )
}

async fn get_investment_zones(
    State(state): State<Arc<AppState>>,
) -> Json<Vec<InvestmentZoneGuide>> {
    Json(state.investment_zones.clone())
}

async fn post_investment_simulate(
    State(state): State<Arc<AppState>>,
    Json(req): Json<InvestmentSimRequest>,
) -> Json<InvestmentSimResult> {
    Json(investment::simulate_zone_investment(
        &state.investment_zones,
        &state.properties,
        &req,
    ))
}

#[tokio::main]
async fn main() {
    let state = Arc::new(AppState {
        cities: data::asir_cities(),
        zones: data::district_zones(),
        properties: data::properties(),
        landmarks: data::mountain_landmarks(),
        poi_categories: data::poi_categories(),
        nearby_pois: data::nearby_pois(),
        moj_monthly_trends: data::moj_monthly_trends(),
        property_types: data::property_types(),
        investment_zones: investment::investment_zones(),
        moj_deals: RwLock::new(data::moj_deals()),
        bookings: RwLock::new(Vec::new()),
        deal_seq: AtomicU64::new(1),
        live_intel: LiveIntelService::new(),
        abha_places: AbhaPlacesService::new(),
    });

    let spa_service = ServeDir::new("dist").fallback(ServeFile::new("dist/index.html"));

    let app = Router::new()
        .route("/api/health", get(get_health))
        .route("/api/bootstrap", get(get_bootstrap))
        .route("/api/properties", get(get_properties))
        .route("/api/moj-deals", get(get_moj_deals))
        .route("/api/moj-deals/simulate", post(post_simulate_moj_deal))
        .route("/api/spatial-scan", post(post_spatial_scan))
        .route("/api/route", post(post_route))
        .route("/api/compare", post(post_compare))
        .route("/api/valuation", post(post_valuation))
        .route("/api/mortgage", post(post_mortgage))
        .route("/api/tourism-yield", post(post_tourism_yield))
        .route("/api/affordability", post(post_affordability))
        .route("/api/advisor", post(post_advisor))
        .route("/api/bookings", get(get_bookings).post(post_booking))
        .route("/api/live/climate", get(get_live_climate))
        .route("/api/live/wiki", get(get_live_wiki))
        .route("/api/live/cities-weather", get(get_live_cities_weather))
        .route("/api/live/abha-nearby", get(get_abha_nearby))
        .route("/api/investment/zones", get(get_investment_zones))
        .route("/api/investment/simulate", post(post_investment_simulate))
        .fallback_service(spa_service)
        .layer(CorsLayer::permissive())
        .with_state(state);

    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(8080);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    println!("🏔️ قمم عسير العقارية (Rust + Axum Full Stack) يعمل الآن على: http://{}", addr);

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .unwrap_or_else(|e| panic!("Failed to bind to {}: {}", addr, e));
    axum::serve(listener, app).await.expect("Server error");
}
