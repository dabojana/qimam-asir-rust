use crate::models::{
    AffordabilityResult, CityInfo, ComputedMountainRoute, DistrictZone, ElevationPoint,
    MortgageResult, NearbyProperty, PropertyItem, SpatialScanResult, TourismYieldResult,
};

pub fn haversine_km(lat1: f64, lng1: f64, lat2: f64, lng2: f64) -> f64 {
    const R: f64 = 6371.0;
    let d_lat = (lat2 - lat1).to_radians();
    let d_lng = (lng2 - lng1).to_radians();
    let a = (d_lat / 2.0).sin().powi(2)
        + lat1.to_radians().cos() * lat2.to_radians().cos() * (d_lng / 2.0).sin().powi(2);
    let c = 2.0 * a.sqrt().atan2((1.0 - a).sqrt());
    R * c
}

/// Inverse-distance weighted spatial interpolation for any clicked coordinate in Asir
pub fn compute_spatial_scan(
    lat: f64,
    lng: f64,
    radius_km: f64,
    zones: &[DistrictZone],
    properties: &[PropertyItem],
) -> SpatialScanResult {
    let mut weight_sum = 0.0_f64;
    let mut weighted_price = 0.0_f64;
    let mut weighted_elev = 0.0_f64;
    let mut weighted_temp = 0.0_f64;

    let mut nearest_zone = &zones[0];
    let mut min_dist = f64::INFINITY;

    for zone in zones {
        let dist = haversine_km(lat, lng, zone.lat, zone.lng).max(0.25);
        if dist < min_dist {
            min_dist = dist;
            nearest_zone = zone;
        }
        let w = 1.0 / dist.powf(1.8);
        weight_sum += w;
        weighted_price += (zone.avg_price_per_sqm as f64) * w;
        weighted_elev += (zone.elevation_m as f64) * w;
        weighted_temp += zone.summer_temp_c * w;
    }

    let mut nearby: Vec<NearbyProperty> = properties
        .iter()
        .map(|p| {
            let d = (haversine_km(lat, lng, p.lat, p.lng) * 10.0).round() / 10.0;
            NearbyProperty {
                property: p.clone(),
                distance_km: d,
            }
        })
        .filter(|np| np.distance_km <= radius_km)
        .collect();

    nearby.sort_by(|a, b| a.distance_km.partial_cmp(&b.distance_km).unwrap());

    SpatialScanResult {
        lat,
        lng,
        radius_km,
        nearest_city_name: nearest_zone.city_name.clone(),
        nearest_district_name: nearest_zone.name.clone(),
        estimated_price_per_sqm: (weighted_price / weight_sum).round() as i32,
        estimated_elevation_m: (weighted_elev / weight_sum).round() as i32,
        estimated_summer_temp_c: ((weighted_temp / weight_sum) * 10.0).round() / 10.0,
        nearby_properties: nearby,
    }
}

fn truncate_chars(s: &str, max_chars: usize) -> String {
    s.chars().take(max_chars).collect()
}

pub fn build_elevation_profile(
    start_elev: i32,
    end_elev: i32,
    start_name: &str,
    end_name: &str,
) -> Vec<ElevationPoint> {
    let mid_high = start_elev.max(end_elev) + 115;
    vec![
        ElevationPoint {
            label: truncate_chars(start_name, 12),
            elevation: start_elev,
        },
        ElevationPoint {
            label: "25%".into(),
            elevation: ((start_elev as f64) * 0.72 + (mid_high as f64) * 0.28).round() as i32,
        },
        ElevationPoint {
            label: "50%".into(),
            elevation: (((start_elev + end_elev) as f64) / 2.0 + 85.0).round() as i32,
        },
        ElevationPoint {
            label: "75%".into(),
            elevation: ((end_elev as f64) * 0.72 + (mid_high as f64) * 0.28).round() as i32,
        },
        ElevationPoint {
            label: truncate_chars(end_name, 12),
            elevation: end_elev,
        },
    ]
}

/// Sarawat elevation-aware winding mountain route model in Rust
pub fn compute_mountain_route(
    from_lat: f64,
    from_lng: f64,
    from_elev: i32,
    from_name: &str,
    to_lat: f64,
    to_lng: f64,
    to_elev: i32,
    to_name: &str,
) -> ComputedMountainRoute {
    let direct_km = haversine_km(from_lat, from_lng, to_lat, to_lng);
    let steps = 16;
    let mut coords = Vec::with_capacity(steps + 1);
    let curve_offset = (direct_km * 0.0008).min(0.06);

    for i in 0..=steps {
        let t = (i as f64) / (steps as f64);
        let arch = (t * std::f64::consts::PI).sin() * curve_offset;
        let lat = from_lat + (to_lat - from_lat) * t + arch * 0.4;
        let lng = from_lng + (to_lng - from_lng) * t - arch;
        coords.push([lat, lng]);
    }

    let road_factor = 1.28; // Sarawat winding terrain factor
    let distance_km = ((direct_km * road_factor).max(1.2) * 10.0).round() / 10.0;
    let avg_speed_kmh = if direct_km > 45.0 { 74.0 } else { 56.0 };
    let duration_minutes = ((distance_km / avg_speed_kmh) * 60.0).round().max(4.0) as u32;

    ComputedMountainRoute {
        coordinates: coords,
        distance_km,
        duration_minutes,
        elevation_gain_m: (to_elev - from_elev).abs(),
        elevation_profile: build_elevation_profile(from_elev, to_elev, from_name, to_name),
        source: "mountain-model".into(),
    }
}

pub fn calculate_saudi_rett(price: u64, is_first_home_citizen: bool) -> u64 {
    if is_first_home_citizen {
        let taxable = price.saturating_sub(1_000_000);
        ((taxable as f64) * 0.05).round() as u64
    } else {
        ((price as f64) * 0.05).round() as u64
    }
}

pub fn calculate_mortgage(
    price: u64,
    down_payment_pct: f64,
    years: u32,
    annual_profit_rate_pct: f64,
    is_first_home: bool,
) -> MortgageResult {
    let down_payment = ((price as f64) * (down_payment_pct / 100.0)).round() as u64;
    let loan_amount = price.saturating_sub(down_payment);
    let monthly_rate = annual_profit_rate_pct / 100.0 / 12.0;
    let total_months = (years.max(1) * 12) as f64;
    let rett_amount = calculate_saudi_rett(price, is_first_home);

    let monthly_payment = if monthly_rate <= 0.0 {
        ((loan_amount as f64) / total_months).round() as u64
    } else {
        let factor = (1.0 + monthly_rate).powf(total_months);
        (((loan_amount as f64) * (monthly_rate * factor)) / (factor - 1.0)).round() as u64
    };

    let total_payable = monthly_payment * (total_months as u64);

    MortgageResult {
        down_payment,
        loan_amount,
        monthly_payment,
        total_payable,
        rett_amount,
    }
}

pub fn calculate_tourism_yield(
    city: &CityInfo,
    property_value: u64,
    peak_rate: u64,
    peak_nights: u32,
    off_peak_nights: u32,
) -> TourismYieldResult {
    let off_peak_rate = ((peak_rate as f64) * 0.58).round() as u64;
    let gross_annual =
        peak_rate * (peak_nights as u64) + off_peak_rate * (off_peak_nights as u64);
    let net_annual = ((gross_annual as f64) * 0.82).round() as u64;
    let denom = property_value.max(1) as f64;
    let net_yield_pct = (((net_annual as f64) / denom) * 100.0 * 10.0).round() / 10.0;
    let payback_years = ((denom / (net_annual.max(1) as f64)) * 10.0).round() / 10.0;
    let annual_appreciation = ((city.qoq_growth_pct / 100.0) * 0.55).min(0.095);
    let value_in_5_years = (denom * (1.0 + annual_appreciation).powi(5)).round() as u64;

    TourismYieldResult {
        net_annual,
        net_yield_pct,
        payback_years,
        value_in_5_years,
    }
}

pub fn calculate_affordability(
    monthly_salary: u64,
    monthly_obligations: u64,
    available_down_payment: u64,
    loan_years: u32,
    properties: &[PropertyItem],
) -> AffordabilityResult {
    let max_monthly_installment = ((monthly_salary as f64) * 0.65 - (monthly_obligations as f64))
        .round()
        .max(0.0) as u64;
    let monthly_rate: f64 = 0.045 / 12.0;
    let months = (loan_years.max(1) * 12) as i32;
    let pv_factor = (1.0 - (1.0 + monthly_rate).powi(-months)) / monthly_rate;
    let max_loan = ((max_monthly_installment as f64) * pv_factor).round() as u64;
    let max_property_budget = max_loan + available_down_payment;
    let estimated_rett = calculate_saudi_rett(max_property_budget, true);

    let budget_limit = ((max_property_budget as f64) * 1.05).round() as u64;
    let mut matching: Vec<PropertyItem> = properties
        .iter()
        .filter(|p| p.price <= budget_limit)
        .cloned()
        .collect();
    matching.sort_by(|a, b| b.expected_roi_pct.partial_cmp(&a.expected_roi_pct).unwrap());
    matching.truncate(3);

    AffordabilityResult {
        max_monthly_installment,
        max_loan,
        max_property_budget,
        estimated_rett,
        matching_properties: matching,
    }
}

pub fn get_moj_delta_pct(property: &PropertyItem) -> i64 {
    let actual_per_sqm = (property.price as f64) / (property.area_sqm.max(1) as f64);
    let moj = property.moj_avg_per_sqm.max(1) as f64;
    (((actual_per_sqm - moj) / moj) * 100.0).round() as i64
}

pub fn format_sar(value: u64) -> String {
    let s = value.to_string();
    let mut out = String::new();
    let chars: Vec<char> = s.chars().rev().collect();
    for (i, ch) in chars.iter().enumerate() {
        if i > 0 && i % 3 == 0 {
            out.push(',');
        }
        out.push(*ch);
    }
    let formatted: String = out.chars().rev().collect();
    format!("{} ر.س", formatted)
}
