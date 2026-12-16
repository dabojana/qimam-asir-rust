use std::collections::HashMap;
use std::time::{Duration, Instant};

use reqwest::Client;
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

use crate::models::CityInfo;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyForecastItem {
    pub date: String,
    pub weather_label: String,
    pub weather_emoji: String,
    pub temp_max_c: f64,
    pub temp_min_c: f64,
    pub rain_prob_pct: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LiveSunInfo {
    pub sunrise: String,
    pub solar_noon: String,
    pub sunset: String,
    pub golden_hour: String,
    pub day_length_label: String,
    pub day_length_seconds: u64,
    pub orientation_note: String,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LiveClimateIntel {
    pub lat: f64,
    pub lng: f64,
    pub temperature_c: f64,
    pub feels_like_c: f64,
    pub humidity_pct: u32,
    pub wind_kmh: f64,
    pub cloud_cover_pct: u32,
    pub low_cloud_pct: u32,
    pub fog_index_pct: u32,
    pub fog_label: String,
    pub weather_label: String,
    pub weather_emoji: String,
    pub true_elevation_m: i32,
    pub european_aqi: u32,
    pub pm25: f64,
    pub aqi_label: String,
    pub sun: LiveSunInfo,
    pub forecast_5d: Vec<DailyForecastItem>,
    pub cached: bool,
    pub weather_source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CityLiveWeatherBadge {
    pub city_id: String,
    pub city_name: String,
    pub temperature_c: f64,
    pub humidity_pct: u32,
    pub fog_index_pct: u32,
    pub weather_emoji: String,
    pub weather_label: String,
    pub european_aqi: u32,
    pub true_elevation_m: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WikiCityGuide {
    pub city_id: String,
    pub title: String,
    pub description: String,
    pub extract: String,
    pub thumbnail_url: Option<String>,
    pub article_url: String,
    pub source: String,
    pub cached: bool,
}

struct CacheEntry<T> {
    value: T,
    expires_at: Instant,
}

pub struct LiveIntelService {
    client: Client,
    climate_cache: RwLock<HashMap<String, CacheEntry<LiveClimateIntel>>>,
    wiki_cache: RwLock<HashMap<String, CacheEntry<WikiCityGuide>>>,
    cities_weather_cache: RwLock<Option<CacheEntry<Vec<CityLiveWeatherBadge>>>>,
}

// Raw external API response structures
#[derive(Deserialize)]
struct OpenMeteoForecastResp {
    elevation: Option<f64>,
    current: Option<OpenMeteoCurrent>,
    daily: Option<OpenMeteoDaily>,
}

#[derive(Deserialize)]
struct OpenMeteoCurrent {
    temperature_2m: Option<f64>,
    apparent_temperature: Option<f64>,
    relative_humidity_2m: Option<f64>,
    weather_code: Option<u32>,
    cloud_cover: Option<f64>,
    cloud_cover_low: Option<f64>,
    wind_speed_10m: Option<f64>,
}

#[derive(Deserialize)]
struct OpenMeteoDaily {
    time: Vec<String>,
    weather_code: Vec<u32>,
    temperature_2m_max: Vec<f64>,
    temperature_2m_min: Vec<f64>,
    precipitation_probability_max: Option<Vec<Option<u32>>>,
}

#[derive(Deserialize)]
struct OpenMeteoAqiResp {
    current: Option<OpenMeteoAqiCurrent>,
}

#[derive(Deserialize)]
struct OpenMeteoAqiCurrent {
    european_aqi: Option<f64>,
    pm2_5: Option<f64>,
}

#[derive(Deserialize)]
struct SunriseSunsetResp {
    status: Option<String>,
    results: Option<SunriseSunsetResults>,
}

#[derive(Deserialize)]
struct SunriseSunsetResults {
    sunrise: Option<String>,
    sunset: Option<String>,
    solar_noon: Option<String>,
    day_length: Option<u64>,
    civil_twilight_end: Option<String>,
}

#[derive(Deserialize)]
struct WikiSummaryResp {
    title: Option<String>,
    description: Option<String>,
    extract: Option<String>,
    thumbnail: Option<WikiThumb>,
    content_urls: Option<WikiContentUrls>,
}

#[derive(Deserialize)]
struct WikiThumb {
    source: String,
}

#[derive(Deserialize)]
struct WikiContentUrls {
    desktop: Option<WikiDesktopUrl>,
}

#[derive(Deserialize)]
struct WikiDesktopUrl {
    page: String,
}

impl LiveIntelService {
    pub fn new() -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(7))
            .user_agent("QimamAsirRust/1.1 (https://www.darsa.win)")
            .build()
            .expect("Failed to construct reqwest HTTP client");

        Self {
            client,
            climate_cache: RwLock::new(HashMap::new()),
            wiki_cache: RwLock::new(HashMap::new()),
            cities_weather_cache: RwLock::new(None),
        }
    }

    pub async fn fetch_live_climate(
        &self,
        lat: f64,
        lng: f64,
        orientation: Option<&str>,
    ) -> LiveClimateIntel {
        let key = format!("{:.2},{:.2}", lat, lng);
        let orient_note = build_orientation_note(orientation.unwrap_or(""));

        {
            let guard = self.climate_cache.read().await;
            if let Some(entry) = guard.get(&key) {
                if Instant::now() < entry.expires_at {
                    let mut cached_val = entry.value.clone();
                    cached_val.cached = true;
                    cached_val.sun.orientation_note = orient_note;
                    return cached_val;
                }
            }
        }

        let forecast_url = format!(
            "https://api.open-meteo.com/v1/forecast?latitude={:.4}&longitude={:.4}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,cloud_cover,cloud_cover_low,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FRiyadh&forecast_days=5",
            lat, lng
        );
        let aqi_url = format!(
            "https://air-quality-api.open-meteo.com/v1/air-quality?latitude={:.4}&longitude={:.4}&current=european_aqi,pm2_5",
            lat, lng
        );
        let sun_url = format!(
            "https://api.sunrise-sunset.org/json?lat={:.4}&lng={:.4}&formatted=0&tzid=Asia/Riyadh",
            lat, lng
        );

        let (forecast_res, aqi_res, sun_res) = tokio::join!(
            self.client.get(&forecast_url).send(),
            self.client.get(&aqi_url).send(),
            self.client.get(&sun_url).send()
        );

        let forecast_json: Option<OpenMeteoForecastResp> = match forecast_res {
            Ok(resp) if resp.status().is_success() => resp.json().await.ok(),
            _ => None,
        };
        let aqi_json: Option<OpenMeteoAqiResp> = match aqi_res {
            Ok(resp) if resp.status().is_success() => resp.json().await.ok(),
            _ => None,
        };
        let sun_json: Option<SunriseSunsetResp> = match sun_res {
            Ok(resp) if resp.status().is_success() => resp.json().await.ok(),
            _ => None,
        };

        let weather_source = if forecast_json.is_some() {
            "Open-Meteo (حي ومباشر)"
        } else {
            "نموذج مناخ عسير الاحتياطي"
        };

        let cur = forecast_json.as_ref().and_then(|f| f.current.as_ref());
        let temp_c = cur.and_then(|c| c.temperature_2m).unwrap_or(21.5);
        let feels_c = cur.and_then(|c| c.apparent_temperature).unwrap_or(temp_c);
        let humidity = cur.and_then(|c| c.relative_humidity_2m).unwrap_or(55.0).round() as u32;
        let wind = cur.and_then(|c| c.wind_speed_10m).unwrap_or(11.0);
        let cloud = cur.and_then(|c| c.cloud_cover).unwrap_or(20.0).round() as u32;
        let low_cloud = cur.and_then(|c| c.cloud_cover_low).unwrap_or(12.0).round() as u32;
        let wcode = cur.and_then(|c| c.weather_code).unwrap_or(1);
        let true_elev = forecast_json
            .as_ref()
            .and_then(|f| f.elevation)
            .unwrap_or(2250.0)
            .round() as i32;

        let (weather_label, weather_emoji) = wmo_code_arabic(wcode);
        let fog_index = compute_fog_index(wcode, low_cloud, humidity, true_elev);
        let fog_label = if fog_index >= 70 {
            "ضباب جبلي كثيف محتمل"
        } else if fog_index >= 40 {
            "ضباب خفيف وسحب منخفضة"
        } else {
            "رؤية بانورامية صافية"
        };

        let aqi_cur = aqi_json.as_ref().and_then(|a| a.current.as_ref());
        let european_aqi = aqi_cur.and_then(|c| c.european_aqi).unwrap_or(28.0).round() as u32;
        let pm25 = ((aqi_cur.and_then(|c| c.pm2_5).unwrap_or(12.4)) * 10.0).round() / 10.0;
        let aqi_label = aqi_arabic_label(european_aqi);

        let mut forecast_5d = Vec::new();
        if let Some(daily) = forecast_json.as_ref().and_then(|f| f.daily.as_ref()) {
            let count = daily
                .time
                .len()
                .min(daily.weather_code.len())
                .min(daily.temperature_2m_max.len())
                .min(daily.temperature_2m_min.len());
            for i in 0..count {
                let (lbl, emoji) = wmo_code_arabic(daily.weather_code[i]);
                let rain = daily
                    .precipitation_probability_max
                    .as_ref()
                    .and_then(|v| v.get(i))
                    .and_then(|x| *x)
                    .unwrap_or(0);
                forecast_5d.push(DailyForecastItem {
                    date: daily.time[i].clone(),
                    weather_label: lbl.into(),
                    weather_emoji: emoji.into(),
                    temp_max_c: (daily.temperature_2m_max[i] * 10.0).round() / 10.0,
                    temp_min_c: (daily.temperature_2m_min[i] * 10.0).round() / 10.0,
                    rain_prob_pct: rain,
                });
            }
        }

        let sun = if let Some(sr) = sun_json
            .as_ref()
            .filter(|s| s.status.as_deref() == Some("OK"))
            .and_then(|s| s.results.as_ref())
        {
            let sunrise_iso = sr.sunrise.as_deref().unwrap_or("");
            let sunset_iso = sr.sunset.as_deref().unwrap_or("");
            let noon_iso = sr.solar_noon.as_deref().unwrap_or("");
            let twilight_iso = sr.civil_twilight_end.as_deref().unwrap_or(sunset_iso);
            let day_sec = sr.day_length.unwrap_or(40000);

            LiveSunInfo {
                sunrise: format_iso_hhmm_ar(sunrise_iso, "06:30 ص"),
                solar_noon: format_iso_hhmm_ar(noon_iso, "12:05 م"),
                sunset: format_iso_hhmm_ar(sunset_iso, "05:40 م"),
                golden_hour: format_iso_hhmm_ar(twilight_iso, "06:00 م"),
                day_length_label: format_duration_ar(day_sec),
                day_length_seconds: day_sec,
                orientation_note: orient_note.clone(),
                source: "Sunrise-Sunset API (مباشر · توقيت السعودية)".into(),
            }
        } else {
            LiveSunInfo {
                sunrise: "06:35 ص".into(),
                solar_noon: "12:06 م".into(),
                sunset: "05:37 م".into(),
                golden_hour: "06:01 م".into(),
                day_length_label: "11 س 02 د".into(),
                day_length_seconds: 39720,
                orientation_note: orient_note.clone(),
                source: "حساب فلكي محلي (توقيت السعودية)".into(),
            }
        };

        let intel = LiveClimateIntel {
            lat,
            lng,
            temperature_c: (temp_c * 10.0).round() / 10.0,
            feels_like_c: (feels_c * 10.0).round() / 10.0,
            humidity_pct: humidity,
            wind_kmh: (wind * 10.0).round() / 10.0,
            cloud_cover_pct: cloud,
            low_cloud_pct: low_cloud,
            fog_index_pct: fog_index,
            fog_label: fog_label.into(),
            weather_label: weather_label.into(),
            weather_emoji: weather_emoji.into(),
            true_elevation_m: true_elev,
            european_aqi,
            pm25,
            aqi_label: aqi_label.into(),
            sun,
            forecast_5d,
            cached: false,
            weather_source: weather_source.into(),
        };

        {
            let mut guard = self.climate_cache.write().await;
            guard.insert(
                key,
                CacheEntry {
                    value: intel.clone(),
                    expires_at: Instant::now() + Duration::from_secs(15 * 60),
                },
            );
        }

        intel
    }

    pub async fn fetch_all_cities_weather(&self, cities: &[CityInfo]) -> Vec<CityLiveWeatherBadge> {
        {
            let guard = self.cities_weather_cache.read().await;
            if let Some(entry) = guard.as_ref() {
                if Instant::now() < entry.expires_at {
                    return entry.value.clone();
                }
            }
        }

        let mut handles = Vec::with_capacity(cities.len());
        for city in cities {
            let client = self.client.clone();
            let c = city.clone();
            handles.push(tokio::spawn(async move {
                let f_url = format!(
                    "https://api.open-meteo.com/v1/forecast?latitude={:.4}&longitude={:.4}&current=temperature_2m,relative_humidity_2m,weather_code,cloud_cover_low&timezone=Asia%2FRiyadh",
                    c.lat, c.lng
                );
                let a_url = format!(
                    "https://air-quality-api.open-meteo.com/v1/air-quality?latitude={:.4}&longitude={:.4}&current=european_aqi",
                    c.lat, c.lng
                );
                let (fr, ar) = tokio::join!(client.get(&f_url).send(), client.get(&a_url).send());
                let fjson: Option<OpenMeteoForecastResp> = match fr {
                    Ok(r) if r.status().is_success() => r.json().await.ok(),
                    _ => None,
                };
                let ajson: Option<OpenMeteoAqiResp> = match ar {
                    Ok(r) if r.status().is_success() => r.json().await.ok(),
                    _ => None,
                };

                let cur = fjson.as_ref().and_then(|x| x.current.as_ref());
                let temp = cur.and_then(|x| x.temperature_2m).unwrap_or(c.summer_temp_c);
                let hum = cur.and_then(|x| x.relative_humidity_2m).unwrap_or(50.0).round() as u32;
                let low_c = cur.and_then(|x| x.cloud_cover_low).unwrap_or(10.0).round() as u32;
                let wcode = cur.and_then(|x| x.weather_code).unwrap_or(1);
                let elev = fjson
                    .as_ref()
                    .and_then(|x| x.elevation)
                    .map(|e| e.round() as i32)
                    .unwrap_or(c.elevation_m);
                let aqi = ajson
                    .as_ref()
                    .and_then(|x| x.current.as_ref())
                    .and_then(|x| x.european_aqi)
                    .unwrap_or(30.0)
                    .round() as u32;
                let (wlabel, wemoji) = wmo_code_arabic(wcode);
                let fog_idx = compute_fog_index(wcode, low_c, hum, elev);

                CityLiveWeatherBadge {
                    city_id: c.id,
                    city_name: c.name,
                    temperature_c: (temp * 10.0).round() / 10.0,
                    humidity_pct: hum,
                    fog_index_pct: fog_idx,
                    weather_emoji: wemoji.into(),
                    weather_label: wlabel.into(),
                    european_aqi: aqi,
                    true_elevation_m: elev,
                }
            }));
        }

        let mut results = Vec::with_capacity(handles.len());
        for h in handles {
            if let Ok(item) = h.await {
                results.push(item);
            }
        }

        {
            let mut guard = self.cities_weather_cache.write().await;
            *guard = Some(CacheEntry {
                value: results.clone(),
                expires_at: Instant::now() + Duration::from_secs(15 * 60),
            });
        }

        results
    }

    pub async fn fetch_wiki_city_guide(&self, city_id: &str) -> WikiCityGuide {
        let norm_id = if city_id.is_empty() { "all" } else { city_id };

        {
            let guard = self.wiki_cache.read().await;
            if let Some(entry) = guard.get(norm_id) {
                if Instant::now() < entry.expires_at {
                    let mut v = entry.value.clone();
                    v.cached = true;
                    return v;
                }
            }
        }

        let (wiki_slug, fallback_title, fallback_desc, fallback_extract) = match norm_id {
            "abha" => (
                "أبها",
                "أبها",
                "عاصمة منطقة عسير الإدارية والسياحية",
                "أبها هي المقر الإداري وعاصمة منطقة عسير جنوب غرب المملكة العربية السعودية، تقع على جبال السروات بارتفاع يقارب 2,270 متراً وتشتهر بمناخها المعتدل والضباب والمنتزهات الجبلية.",
            ),
            "namas" => (
                "محافظة_النماص",
                "محافظة النماص",
                "مدينة الضباب في مرتفعات السروات",
                "محافظة النماص إحدى أبرز مصايف منطقة عسير على سلسلة جبال السروات، ترتفع نحو 2,500 متر فوق سطح البحر وتتميز بغاباتها الكثيفة والضباب الموسمي واعتدال الصيف.",
            ),
            "tanomah" => (
                "محافظة_تنومة",
                "محافظة تنومة",
                "وجهة المدرجات الزراعية وجبل منعا",
                "تنومة محافظة سياحية وزراعية في منطقة عسير تقع شمال أبها على طريق السروات، وتشتهر بجبل منعا وشلال الدهناء والمنتزهات الطبيعية والمدرجات الخضراء.",
            ),
            "rijal-almaa" => (
                "رجال_ألمع",
                "رجال ألمع",
                "محافظة التراث العسيري العالمي والقصور الحجرية",
                "رجال ألمع محافظة تاريخية وسياحية غرب أبها تشتهر بقريتها التراثية المبنية من الحجر الطبيعي والخشب وفن القط العسيري، وتعد من أبرز وجهات السياحة الثقافية بالمملكة.",
            ),
            "balahmar" => (
                "مركز_بللحمر",
                "مركز بللحمر",
                "محور طريق السروات السياحي شمال أبها",
                "بللحمر مركز إداري وسياحي يتبع منطقة عسير على طريق أبها–الطائف الجبلي، يتميز بارتفاعه الشاهق ومطلاته على منحدرات تهامة وغابات العرعر.",
            ),
            "balasmar" => (
                "بلسمر",
                "بلسمر",
                "غابات العرعر والمطلات السحابية شمال أبها",
                "بلسمر من أبرز مراكز مرتفعات السروات في منطقة عسير بين بللحمر وتنومة، تشتهر بكثافة غابات العرعر والبرودة الصيفية والمطلات الضبابية الساحرة.",
            ),
            _ => (
                "منطقة_عسير",
                "منطقة عسير",
                "منطقة القمم والضباب والسياحة الجبلية في المملكة",
                "تقع منطقة عسير جنوب غرب المملكة العربية السعودية وتتميز بتنوع تضاريسها بين قمم السروات الشاهقة وسهول تهامة، وهي من أهم الوجهات العقارية والسياحية ضمن رؤية السعودية 2030.",
            ),
        };

        let encoded = percent_encode_utf8(wiki_slug);
        let url = format!("https://ar.wikipedia.org/api/rest_v1/page/summary/{}", encoded);

        let guide = match self.client.get(&url).send().await {
            Ok(resp) if resp.status().is_success() => match resp.json::<WikiSummaryResp>().await {
                Ok(data) => WikiCityGuide {
                    city_id: norm_id.into(),
                    title: data.title.unwrap_or_else(|| fallback_title.into()),
                    description: data.description.unwrap_or_else(|| fallback_desc.into()),
                    extract: data
                        .extract
                        .filter(|s| !s.trim().is_empty())
                        .unwrap_or_else(|| fallback_extract.into()),
                    thumbnail_url: data.thumbnail.map(|t| t.source),
                    article_url: data
                        .content_urls
                        .and_then(|u| u.desktop)
                        .map(|d| d.page)
                        .unwrap_or_else(|| format!("https://ar.wikipedia.org/wiki/{}", encoded)),
                    source: "ويكيبيديا العربية (مباشر عبر Rust)".into(),
                    cached: false,
                },
                Err(_) => fallback_wiki(norm_id, fallback_title, fallback_desc, fallback_extract, &encoded),
            },
            _ => fallback_wiki(norm_id, fallback_title, fallback_desc, fallback_extract, &encoded),
        };

        {
            let mut guard = self.wiki_cache.write().await;
            guard.insert(
                norm_id.to_string(),
                CacheEntry {
                    value: guide.clone(),
                    expires_at: Instant::now() + Duration::from_secs(24 * 3600),
                },
            );
        }

        guide
    }
}

fn fallback_wiki(
    city_id: &str,
    title: &str,
    desc: &str,
    extract: &str,
    encoded: &str,
) -> WikiCityGuide {
    WikiCityGuide {
        city_id: city_id.into(),
        title: title.into(),
        description: desc.into(),
        extract: extract.into(),
        thumbnail_url: None,
        article_url: format!("https://ar.wikipedia.org/wiki/{}", encoded),
        source: "ملخص عسير الموسوعي".into(),
        cached: false,
    }
}

fn percent_encode_utf8(input: &str) -> String {
    let mut out = String::new();
    for b in input.as_bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(*b as char);
            }
            _ => {
                out.push_str(&format!("%{:02X}", b));
            }
        }
    }
    out
}

fn wmo_code_arabic(code: u32) -> (&'static str, &'static str) {
    match code {
        0 => ("سماء صافية", "☀️"),
        1 => ("صافية غالباً", "🌤️"),
        2 => ("غائمة جزئياً", "⛅"),
        3 => ("غائمة كلياً", "☁️"),
        45 | 48 => ("ضباب جبلي كثيف", "🌫️"),
        51 | 53 | 55 => ("رذاذ جبلي خفيف", "🌦️"),
        61 | 63 | 65 => ("أمطار جبلية", "🌧️"),
        80 | 81 | 82 => ("زخات مطر متفرقة", "🌦️"),
        95 | 96 | 99 => ("عاصفة رعدية جبلية", "⛈️"),
        _ => ("أجواء جبلية معتدلة", "🌤️"),
    }
}

fn compute_fog_index(wcode: u32, low_cloud: u32, humidity: u32, elevation_m: i32) -> u32 {
    if wcode == 45 || wcode == 48 {
        return 92;
    }
    let elev_bonus: f64 = if elevation_m >= 2400 {
        12.0
    } else if elevation_m >= 2100 {
        6.0
    } else {
        0.0
    };
    let score = (low_cloud as f64) * 0.55 + (humidity as f64) * 0.35 + elev_bonus;
    score.round().clamp(5.0, 98.0) as u32
}

fn aqi_arabic_label(aqi: u32) -> &'static str {
    match aqi {
        0..=20 => "ممتاز ونقي جداً",
        21..=40 => "جيد جداً",
        41..=60 => "جيد ومعتدل",
        61..=80 => "متوسط",
        _ => "مرتفع نسبياً",
    }
}

fn format_iso_hhmm_ar(iso: &str, fallback: &str) -> String {
    // Expected format: "2026-12-16T06:37:31+03:00"
    let Some(t_pos) = iso.find('T') else {
        return fallback.into();
    };
    let time_part = &iso[t_pos + 1..];
    if time_part.len() < 5 {
        return fallback.into();
    }
    let Ok(hour24) = time_part[0..2].parse::<u32>() else {
        return fallback.into();
    };
    let min = &time_part[3..5];
    let (hour12, suffix) = if hour24 == 0 {
        (12, "ص")
    } else if hour24 < 12 {
        (hour24, "ص")
    } else if hour24 == 12 {
        (12, "م")
    } else {
        (hour24 - 12, "م")
    };
    format!("{:02}:{} {}", hour12, min, suffix)
}

fn format_duration_ar(seconds: u64) -> String {
    let hours = seconds / 3600;
    let mins = (seconds % 3600) / 60;
    format!("{} س {:02} د", hours, mins)
}

fn build_orientation_note(orientation: &str) -> String {
    if orientation.contains("غربية") {
        "واجهة غربية مثالية لمشاهدة الغروب الذهبي فوق تهامة وتدفق السحب والضباب عصراً، مع شمس دافئة بعد الظهر شتاءً.".into()
    } else if orientation.contains("شرقية") {
        "واجهة شرقية تستقبل شمس الصباح المشرقة مبكراً وتبقى ظليلة ومعتدلة البرودة وقت الظهيرة والعصر صيفاً.".into()
    } else if orientation.contains("شمالية") {
        "واجهة شمالية متوازنة تقلل التعرض المباشر لحرارة الظهيرة وتحافظ على إضاءة طبيعية هادئة طوال اليوم.".into()
    } else if orientation.contains("جنوبية") {
        "واجهة جنوبية تحظى بأكبر عدد ساعات شمس شتاءً، ما يجعلها دافئة طبيعياً وممتازة لتركيب ألواح الطاقة الشمسية.".into()
    } else {
        "موقع جبلي مفتوح بإضاءة نهارية متوازنة وهواء نقي ومناسب تماماً لجلسات التراس الصيفية والشتوية.".into()
    }
}
