use std::collections::{HashMap, HashSet};
use std::time::{Duration, Instant};

use reqwest::Client;
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

use crate::spatial::haversine_km;

const MAX_CACHE_ENTRIES: usize = 120;
const CACHE_TTL_SECS: u64 = 24 * 3600;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AbhaNearbyPlace {
    pub id: String,
    pub name: String,
    pub category: String, // "parks" | "hotels" | "services"
    pub sub_label: String,
    pub emoji: String,
    pub lat: f64,
    pub lng: f64,
    pub distance_km: f64,
    pub drive_minutes: u32,
    pub source: String,
    pub google_maps_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AbhaNearbySummary {
    pub parks_count: usize,
    pub hotels_count: usize,
    pub services_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AbhaNearbyResponse {
    pub city: String,
    pub center_lat: f64,
    pub center_lng: f64,
    pub radius_km: f64,
    pub umaps_url: String,
    pub google_maps_url: String,
    pub osm_url: String,
    pub source: String,
    pub cached: bool,
    pub summary: AbhaNearbySummary,
    pub items: Vec<AbhaNearbyPlace>,
}

struct CacheEntry {
    value: AbhaNearbyResponse,
    expires_at: Instant,
}

pub struct AbhaPlacesService {
    client: Client,
    cache: RwLock<HashMap<String, CacheEntry>>,
}

#[derive(Deserialize)]
struct OverpassResp {
    elements: Option<Vec<OverpassElement>>,
}

#[derive(Deserialize)]
struct OverpassElement {
    id: u64,
    lat: Option<f64>,
    lon: Option<f64>,
    center: Option<OverpassCenter>,
    tags: Option<HashMap<String, String>>,
}

#[derive(Deserialize)]
struct OverpassCenter {
    lat: f64,
    lon: f64,
}

struct CuratedAbhaPlace {
    id: &'static str,
    name: &'static str,
    category: &'static str,
    sub_label: &'static str,
    emoji: &'static str,
    lat: f64,
    lng: f64,
}

const CURATED_ABHA_PLACES: &[CuratedAbhaPlace] = &[
    // Parks & Nature in Abha
    CuratedAbhaPlace { id: "abha-park-1", name: "حديقة أبو خيال البانورامية", category: "parks", sub_label: "حديقة ومطل جبلي", emoji: "🌲", lat: 18.2112, lng: 42.4955 },
    CuratedAbhaPlace { id: "abha-park-2", name: "منتزه السلام — أبها", category: "parks", sub_label: "منتزه عائلي وحديقة", emoji: "🌲", lat: 18.2485, lng: 42.5490 },
    CuratedAbhaPlace { id: "abha-park-3", name: "حديقة الأندلس — أبها", category: "parks", sub_label: "حديقة عامة وممشى", emoji: "🌲", lat: 18.2238, lng: 42.5175 },
    CuratedAbhaPlace { id: "abha-park-4", name: "حديقة الشلال — أبها", category: "parks", sub_label: "حديقة ومنتزه مائي", emoji: "🌲", lat: 18.2150, lng: 42.5025 },
    CuratedAbhaPlace { id: "abha-park-5", name: "ممشى الضباب — أبها", category: "parks", sub_label: "ممشى ومطل ضبابي", emoji: "🌲", lat: 18.2088, lng: 42.4870 },
    CuratedAbhaPlace { id: "abha-park-6", name: "منتزه قمم السودة الوطني", category: "parks", sub_label: "منتزه وطني جبلي", emoji: "🌲", lat: 18.2736, lng: 42.3694 },
    CuratedAbhaPlace { id: "abha-park-7", name: "حديقة المطار — المحالة", category: "parks", sub_label: "حديقة ومسطحات خضراء", emoji: "🌲", lat: 18.2420, lng: 42.6350 },
    CuratedAbhaPlace { id: "abha-park-8", name: "حديقة السد — أبها", category: "parks", sub_label: "حديقة مطلة على سد أبها", emoji: "🌲", lat: 18.2102, lng: 42.4888 },
    // Hotels & Hospitality in Abha
    CuratedAbhaPlace { id: "abha-hotel-1", name: "فندق قصر أبها (Abha Palace)", category: "hotels", sub_label: "فندق 5 نجوم", emoji: "🏨", lat: 18.2115, lng: 42.4868 },
    CuratedAbhaPlace { id: "abha-hotel-2", name: "فندق بلو إن بوتيك — أبها", category: "hotels", sub_label: "فندق بوتيك", emoji: "🏨", lat: 18.2189, lng: 42.4995 },
    CuratedAbhaPlace { id: "abha-hotel-3", name: "فندق سيتادينز أبها (Citadines)", category: "hotels", sub_label: "شقق فندقية عالمية", emoji: "🏨", lat: 18.2468, lng: 42.5872 },
    CuratedAbhaPlace { id: "abha-hotel-4", name: "فندق شفا أبها", category: "hotels", sub_label: "فندق مركزي", emoji: "🏨", lat: 18.2192, lng: 42.5078 },
    CuratedAbhaPlace { id: "abha-hotel-5", name: "أجنحة المحالة الفندقية — أبها", category: "hotels", sub_label: "أجنحة وشقق فندقية", emoji: "🏨", lat: 18.2575, lng: 42.5620 },
    CuratedAbhaPlace { id: "abha-hotel-6", name: "منتجع سحاب السودة الفندقي", category: "hotels", sub_label: "منتجع جبلي فاخر", emoji: "🏨", lat: 18.2715, lng: 42.3780 },
    CuratedAbhaPlace { id: "abha-hotel-7", name: "فندق بيات أبها", category: "hotels", sub_label: "فندق حديث", emoji: "🏨", lat: 18.2442, lng: 42.5780 },
    // Key Services in Abha
    CuratedAbhaPlace { id: "abha-srv-1", name: "مستشفى عسير المركزي", category: "services", sub_label: "مستشفى مركزي", emoji: "🏥", lat: 18.2340, lng: 42.5315 },
    CuratedAbhaPlace { id: "abha-srv-2", name: "مستشفى أبها الخاص العالمي", category: "services", sub_label: "مستشفى تخصصي", emoji: "🏥", lat: 18.2588, lng: 42.5735 },
    CuratedAbhaPlace { id: "abha-srv-3", name: "الراشد مول — أبها", category: "services", sub_label: "مركز تسوق ومطاعم", emoji: "🛍️", lat: 18.2378, lng: 42.5645 },
    CuratedAbhaPlace { id: "abha-srv-4", name: "عسير مول — طريق الملك فهد", category: "services", sub_label: "مول وخدمات متكاملة", emoji: "🛍️", lat: 18.2498, lng: 42.5920 },
    CuratedAbhaPlace { id: "abha-srv-5", name: "جامع الملك فيصل الكبير", category: "services", sub_label: "جامع رئيسي", emoji: "🕌", lat: 18.2255, lng: 42.5082 },
    CuratedAbhaPlace { id: "abha-srv-6", name: "مدارس منارات أبها الأهلية", category: "services", sub_label: "مجمع تعليمي", emoji: "🏫", lat: 18.2555, lng: 42.5590 },
    CuratedAbhaPlace { id: "abha-srv-7", name: "جامعة الملك خالد — القريقر", category: "services", sub_label: "مؤسسة تعليمية", emoji: "🎓", lat: 18.2490, lng: 42.5595 },
    CuratedAbhaPlace { id: "abha-srv-8", name: "المدينة العالية وشارع الفن", category: "services", sub_label: "وجهة ترفيهية ومقاهي", emoji: "☕", lat: 18.2195, lng: 42.5011 },
    CuratedAbhaPlace { id: "abha-srv-9", name: "أمانة منطقة عسير", category: "services", sub_label: "خدمات بلدية وحكومية", emoji: "🏛️", lat: 18.2180, lng: 42.5060 },
];

impl AbhaPlacesService {
    pub fn new() -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(8))
            .user_agent(format!(
                "QimamAsirRust/{} (https://github.com/dabojana/qimam-asir-rust)",
                env!("CARGO_PKG_VERSION")
            ))
            .build()
            .expect("Failed to construct AbhaPlacesService HTTP client");

        Self {
            client,
            cache: RwLock::new(HashMap::new()),
        }
    }

    pub async fn fetch_abha_nearby(
        &self,
        raw_lat: f64,
        raw_lng: f64,
        raw_radius_km: f64,
    ) -> AbhaNearbyResponse {
        // Clamp coordinates safely into Abha metropolitan range
        let lat = if raw_lat.is_finite() {
            raw_lat.clamp(18.0, 18.55)
        } else {
            18.2164
        };
        let lng = if raw_lng.is_finite() {
            raw_lng.clamp(42.2, 42.85)
        } else {
            42.5053
        };
        let radius_km = if raw_radius_km.is_finite() {
            raw_radius_km.clamp(1.0, 20.0)
        } else {
            6.0
        };

        let cache_key = format!("{:.3},{:.3},{:.1}", lat, lng, radius_km);
        {
            let guard = self.cache.read().await;
            if let Some(entry) = guard.get(&cache_key) {
                if Instant::now() < entry.expires_at {
                    let mut cached = entry.value.clone();
                    cached.cached = true;
                    return cached;
                }
            }
        }

        let osm_places = self.query_overpass_abha(lat, lng, radius_km).await;
        let has_live_osm = !osm_places.is_empty();

        let mut merged: Vec<AbhaNearbyPlace> = Vec::new();
        let mut seen_names: HashSet<String> = HashSet::new();

        // 1. Add curated Abha landmarks/parks/hotels/services within radius (or slightly wider fallback)
        for cp in CURATED_ABHA_PLACES {
            let d = haversine_km(lat, lng, cp.lat, cp.lng);
            if d <= radius_km {
                let norm = normalize_place_name(cp.name);
                if seen_names.insert(norm) {
                    merged.push(build_place(
                        cp.id.to_string(),
                        cp.name.to_string(),
                        cp.category.to_string(),
                        cp.sub_label.to_string(),
                        cp.emoji.to_string(),
                        cp.lat,
                        cp.lng,
                        d,
                        "دليل أبها الموثق".to_string(),
                    ));
                }
            }
        }

        // 2. Merge live OpenStreetMap Overpass POIs (deduplicated by name)
        for p in osm_places {
            let norm = normalize_place_name(&p.name);
            if !norm.is_empty() && seen_names.insert(norm) {
                merged.push(p);
            }
        }

        // 3. If a category is still empty inside a tight radius (e.g. Soudah road 3km),
        // include nearest 2 curated items of that category in Abha so the visitor always gets guidance.
        for cat in ["parks", "hotels", "services"] {
            let has_cat = merged.iter().any(|p| p.category == cat);
            if !has_cat {
                let mut fallback_cat: Vec<(&CuratedAbhaPlace, f64)> = CURATED_ABHA_PLACES
                    .iter()
                    .filter(|cp| cp.category == cat)
                    .map(|cp| (cp, haversine_km(lat, lng, cp.lat, cp.lng)))
                    .collect();
                fallback_cat.sort_by(|a, b| a.1.total_cmp(&b.1));
                for (cp, d) in fallback_cat.into_iter().take(2) {
                    let norm = normalize_place_name(cp.name);
                    if seen_names.insert(norm) {
                        merged.push(build_place(
                            cp.id.to_string(),
                            cp.name.to_string(),
                            cp.category.to_string(),
                            cp.sub_label.to_string(),
                            cp.emoji.to_string(),
                            cp.lat,
                            cp.lng,
                            d,
                            "دليل أبها (أقرب متاح)".to_string(),
                        ));
                    }
                }
            }
        }

        merged.sort_by(|a, b| a.distance_km.total_cmp(&b.distance_km));

        // Keep up to 12 items per category for a clean, responsive UI
        let mut parks = 0usize;
        let mut hotels = 0usize;
        let mut services = 0usize;
        let mut final_items = Vec::new();
        for item in merged {
            match item.category.as_str() {
                "parks" if parks < 12 => {
                    parks += 1;
                    final_items.push(item);
                }
                "hotels" if hotels < 12 => {
                    hotels += 1;
                    final_items.push(item);
                }
                "services" if services < 12 => {
                    services += 1;
                    final_items.push(item);
                }
                _ => {}
            }
        }

        let response = AbhaNearbyResponse {
            city: "أبها".into(),
            center_lat: lat,
            center_lng: lng,
            radius_km,
            umaps_url: "https://umaps.momah.gov.sa/".into(),
            google_maps_url: format!(
                "https://www.google.com/maps/search/?api=1&query={:.6},{:.6}",
                lat, lng
            ),
            osm_url: format!(
                "https://www.openstreetmap.org/?mlat={:.6}&mlon={:.6}#map=16/{:.6}/{:.6}",
                lat, lng, lat, lng
            ),
            source: if has_live_osm {
                "OpenStreetMap Overpass (حي) + دليل أبها الموثق".into()
            } else {
                "دليل أبها الموثق للحدائق والفنادق والخدمات".into()
            },
            cached: false,
            summary: AbhaNearbySummary {
                parks_count: parks,
                hotels_count: hotels,
                services_count: services,
            },
            items: final_items,
        };

        {
            let mut guard = self.cache.write().await;
            let now = Instant::now();
            guard.retain(|_, v| now < v.expires_at);
            if guard.len() >= MAX_CACHE_ENTRIES {
                if let Some(oldest_key) = guard
                    .iter()
                    .min_by_key(|(_, v)| v.expires_at)
                    .map(|(k, _)| k.clone())
                {
                    guard.remove(&oldest_key);
                }
            }
            guard.insert(
                cache_key,
                CacheEntry {
                    value: response.clone(),
                    expires_at: now + Duration::from_secs(CACHE_TTL_SECS),
                },
            );
        }

        response
    }

    async fn query_overpass_abha(
        &self,
        lat: f64,
        lng: f64,
        radius_km: f64,
    ) -> Vec<AbhaNearbyPlace> {
        let radius_m = ((radius_km * 1000.0).round() as u32).clamp(1000, 15000);
        let query = format!(
            "[out:json][timeout:6];(\
              nwr(around:{r},{lat:.5},{lng:.5})[\"leisure\"~\"^(park|garden|nature_reserve)$\"][\"name\"];\
              nwr(around:{r},{lat:.5},{lng:.5})[\"tourism\"~\"^(hotel|resort|chalet|guest_house|apartment|motel)$\"][\"name\"];\
              nwr(around:{r},{lat:.5},{lng:.5})[\"amenity\"~\"^(hospital|clinic|mosque|school|university|pharmacy)$\"][\"name\"];\
              nwr(around:{r},{lat:.5},{lng:.5})[\"shop\"~\"^(mall|supermarket)$\"][\"name\"];\
            );out center 45;",
            r = radius_m,
            lat = lat,
            lng = lng
        );

        let resp = match self
            .client
            .post("https://overpass-api.de/api/interpreter")
            .form(&[("data", query)])
            .send()
            .await
        {
            Ok(r) if r.status().is_success() => r,
            _ => return Vec::new(),
        };

        let parsed: OverpassResp = match resp.json().await {
            Ok(p) => p,
            Err(_) => return Vec::new(),
        };

        let mut places = Vec::new();
        for el in parsed.elements.unwrap_or_default() {
            let Some(tags) = el.tags else { continue };
            let name = tags
                .get("name:ar")
                .or_else(|| tags.get("name"))
                .map(|s| s.trim())
                .unwrap_or("");
            if name.is_empty() {
                continue;
            }
            let (p_lat, p_lng) = match (el.lat, el.lon, el.center) {
                (Some(la), Some(lo), _) => (la, lo),
                (_, _, Some(c)) => (c.lat, c.lon),
                _ => continue,
            };

            let (category, sub_label, emoji) = classify_osm_tags(&tags);
            let dist = haversine_km(lat, lng, p_lat, p_lng);
            if dist <= radius_km + 0.3 {
                places.push(build_place(
                    format!("osm-{}", el.id),
                    name.to_string(),
                    category.to_string(),
                    sub_label.to_string(),
                    emoji.to_string(),
                    p_lat,
                    p_lng,
                    dist,
                    "OpenStreetMap (حي)".to_string(),
                ));
            }
        }
        places
    }
}

fn classify_osm_tags(tags: &HashMap<String, String>) -> (&'static str, &'static str, &'static str) {
    if let Some(leisure) = tags.get("leisure") {
        if matches!(leisure.as_str(), "park" | "garden" | "nature_reserve") {
            return ("parks", "حديقة ومنتزه", "🌲");
        }
    }
    if let Some(tourism) = tags.get("tourism") {
        return match tourism.as_str() {
            "resort" | "chalet" => ("hotels", "منتجع وشاليهات", "🏨"),
            "apartment" | "guest_house" => ("hotels", "شقق فندقية وضيافة", "🏨"),
            _ => ("hotels", "فندق", "🏨"),
        };
    }
    if let Some(shop) = tags.get("shop") {
        return match shop.as_str() {
            "mall" => ("services", "مركز تسوق ومول", "🛍️"),
            _ => ("services", "سوبرماركت وتموينات", "🛒"),
        };
    }
    if let Some(amenity) = tags.get("amenity") {
        return match amenity.as_str() {
            "hospital" | "clinic" => ("services", "خدمة صحية ومستشفى", "🏥"),
            "pharmacy" => ("services", "صيدلية", "💊"),
            "mosque" => ("services", "مسجد وجامع", "🕌"),
            "school" => ("services", "مدرسة", "🏫"),
            "university" => ("services", "جامعة / كلية", "🎓"),
            _ => ("services", "خدمة قريبة", "📍"),
        };
    }
    ("services", "خدمة قريبة", "📍")
}

#[allow(clippy::too_many_arguments)]
fn build_place(
    id: String,
    name: String,
    category: String,
    sub_label: String,
    emoji: String,
    lat: f64,
    lng: f64,
    distance_km: f64,
    source: String,
) -> AbhaNearbyPlace {
    let rounded_km = (distance_km * 10.0).round() / 10.0;
    let drive_minutes = (((rounded_km * 1.25) / 42.0) * 60.0).round().max(2.0) as u32;
    AbhaNearbyPlace {
        id,
        name,
        category,
        sub_label,
        emoji,
        lat,
        lng,
        distance_km: rounded_km,
        drive_minutes,
        source,
        google_maps_url: format!(
            "https://www.google.com/maps/dir/?api=1&destination={:.6},{:.6}",
            lat, lng
        ),
    }
}

fn normalize_place_name(s: &str) -> String {
    s.trim()
        .to_lowercase()
        .replace('أ', "ا")
        .replace('إ', "ا")
        .replace('آ', "ا")
        .replace('ة', "ه")
        .replace('ى', "ي")
        .replace('—', " ")
        .replace('-', " ")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}
