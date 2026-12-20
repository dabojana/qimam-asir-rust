import {
  ASIR_CITIES,
  CityInfo,
  DISTRICT_ZONES,
  DistrictZone,
  INITIAL_MOJ_DEALS,
  MOJ_MONTHLY_TRENDS,
  MOUNTAIN_LANDMARKS,
  MojDealRecord,
  MountainLandmark,
  NEARBY_POIS,
  NearbyPoi,
  POI_CATEGORIES,
  PROPERTIES,
  PROPERTY_TYPES,
  PoiCategory,
  PropertyItem,
  PropertyType,
} from '../data/asirData';
import type { ComputedMountainRoute, SpatialScanResult } from '../utils/spatialUtils';
import type { ComparisonGoal } from '../utils/aiEngine';

export interface RustBootstrapPayload {
  engine: string;
  cities: CityInfo[];
  zones: DistrictZone[];
  properties: PropertyItem[];
  landmarks: MountainLandmark[];
  poiCategories: { id: PoiCategory; label: string; emoji: string }[];
  nearbyPois: NearbyPoi[];
  mojMonthlyTrends: typeof MOJ_MONTHLY_TRENDS;
  mojDeals: MojDealRecord[];
  propertyTypes: PropertyType[];
}

export let RUST_ENGINE_INFO = 'Rust + Axum + Tokio';

function replaceArray<T>(target: T[], incoming: T[]) {
  if (!Array.isArray(incoming) || incoming.length === 0) return;
  target.splice(0, target.length, ...incoming);
}

/**
 * Hydrates all Asir platform datasets directly from the Rust Axum backend (`GET /api/bootstrap`).
 */
export async function hydrateFromRustBackend(): Promise<boolean> {
  try {
    const res = await fetch('/api/bootstrap');
    if (!res.ok) return false;
    const data: RustBootstrapPayload = await res.json();
    if (data.engine) RUST_ENGINE_INFO = data.engine;
    replaceArray(ASIR_CITIES, data.cities);
    replaceArray(DISTRICT_ZONES, data.zones);
    replaceArray(PROPERTIES, data.properties);
    replaceArray(MOUNTAIN_LANDMARKS, data.landmarks);
    replaceArray(POI_CATEGORIES, data.poiCategories);
    replaceArray(NEARBY_POIS, data.nearbyPois);
    replaceArray(MOJ_MONTHLY_TRENDS, data.mojMonthlyTrends);
    replaceArray(INITIAL_MOJ_DEALS, data.mojDeals);
    replaceArray(PROPERTY_TYPES, data.propertyTypes);
    return true;
  } catch {
    return false;
  }
}

export async function rustSpatialScan(
  lat: number,
  lng: number,
  radiusKm: number
): Promise<SpatialScanResult | null> {
  try {
    const res = await fetch('/api/spatial-scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng, radiusKm }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustMountainRoute(
  from: { lat: number; lng: number; elevationM: number; name: string },
  to: { lat: number; lng: number; elevationM: number; name: string }
): Promise<ComputedMountainRoute | null> {
  try {
    const res = await fetch('/api/route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustSimulateMojDeal(): Promise<MojDealRecord | null> {
  try {
    const res = await fetch('/api/moj-deals/simulate', { method: 'POST' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustCompareVerdict(ids: string[], goal: ComparisonGoal) {
  try {
    const res = await fetch('/api/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, goal }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustValuationMemo(params: {
  districtId: string;
  areaSqm: number;
  askingPrice: number;
  isFirstHome: boolean;
}) {
  try {
    const res = await fetch('/api/valuation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustTourismYield(params: {
  cityId: string;
  propertyValue: number;
  peakRate: number;
  peakNights: number;
  offPeakNights: number;
}) {
  try {
    const res = await fetch('/api/tourism-yield', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustAffordability(params: {
  monthlySalary: number;
  monthlyObligations: number;
  availableDownPayment: number;
  loanYears: number;
}) {
  try {
    const res = await fetch('/api/affordability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustMortgage(params: {
  price: number;
  downPaymentPct: number;
  years: number;
  annualProfitRatePct: number;
  isFirstHome: boolean;
}) {
  try {
    const res = await fetch('/api/mortgage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustAskAdvisor(
  query: string
): Promise<{ content: string; recommendedIds: string[] } | null> {
  try {
    const res = await fetch('/api/advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustCreateBooking(params: {
  propertyId: string;
  propertyTitle: string;
  visitorName: string;
  visitorPhone: string;
  visitDate: string;
}): Promise<{ id: string; status: string } | null> {
  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export interface DailyForecastItem {
  date: string;
  weatherLabel: string;
  weatherEmoji: string;
  tempMaxC: number;
  tempMinC: number;
  rainProbPct: number;
}

export interface LiveSunInfo {
  sunrise: string;
  solarNoon: string;
  sunset: string;
  goldenHour: string;
  dayLengthLabel: string;
  dayLengthSeconds: number;
  orientationNote: string;
  source: string;
}

export interface LiveClimateIntel {
  lat: number;
  lng: number;
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  windKmh: number;
  cloudCoverPct: number;
  lowCloudPct: number;
  fogIndexPct: number;
  fogLabel: string;
  weatherLabel: string;
  weatherEmoji: string;
  trueElevationM: number;
  europeanAqi: number;
  pm25: number;
  aqiLabel: string;
  sun: LiveSunInfo;
  forecast5d: DailyForecastItem[];
  cached: boolean;
  weatherSource: string;
}

export interface CityLiveWeatherBadge {
  cityId: string;
  cityName: string;
  temperatureC: number;
  humidityPct: number;
  fogIndexPct: number;
  weatherEmoji: string;
  weatherLabel: string;
  europeanAqi: number;
  trueElevationM: number;
}

export interface WikiCityGuide {
  cityId: string;
  title: string;
  description: string;
  extract: string;
  thumbnailUrl?: string | null;
  articleUrl: string;
  source: string;
  cached: boolean;
}

export async function rustLiveClimate(
  lat: number,
  lng: number,
  orientation?: string
): Promise<LiveClimateIntel | null> {
  try {
    const qs = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      ...(orientation ? { orientation } : {}),
    });
    const res = await fetch(`/api/live/climate?${qs.toString()}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustLiveWiki(cityId: string): Promise<WikiCityGuide | null> {
  try {
    const qs = new URLSearchParams({ cityId });
    const res = await fetch(`/api/live/wiki?${qs.toString()}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustLiveCitiesWeather(): Promise<CityLiveWeatherBadge[] | null> {
  try {
    const res = await fetch('/api/live/cities-weather');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export interface AbhaNearbyPlace {
  id: string;
  name: string;
  category: 'parks' | 'hotels' | 'services';
  subLabel: string;
  emoji: string;
  lat: number;
  lng: number;
  distanceKm: number;
  driveMinutes: number;
  source: string;
  googleMapsUrl: string;
}

export interface AbhaNearbySummary {
  parksCount: number;
  hotelsCount: number;
  servicesCount: number;
}

export interface AbhaNearbyResponse {
  city: string;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  umapsUrl: string;
  googleMapsUrl: string;
  osmUrl: string;
  source: string;
  cached: boolean;
  summary: AbhaNearbySummary;
  items: AbhaNearbyPlace[];
}

export async function rustAbhaNearby(
  lat: number,
  lng: number,
  radiusKm = 6
): Promise<AbhaNearbyResponse | null> {
  try {
    const qs = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      radiusKm: String(radiusKm),
    });
    const res = await fetch(`/api/live/abha-nearby?${qs.toString()}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export interface ZonePriceBreakdown {
  propertyType: string;
  avgAreaSqm: number;
  avgPricePerSqm: number;
  avgTotalPrice: number;
  expectedRoiPct: number;
  demandLevel: string;
}

export interface ZoneAmenityStat {
  id: string;
  label: string;
  emoji: string;
  count: number;
  scorePct: number;
  highlights: string;
}

export interface ZoneYearlyTrend {
  year: string;
  landPerSqm: number;
  builtPerSqm: number;
  isForecast: boolean;
}

export interface InvestmentZoneGuide {
  id: string;
  code: string;
  zoneTier: string;
  name: string;
  subtitle: string;
  cityIds: string[];
  areaSqKm: number;
  distanceFromAbhaKm: number;
  elevationRangeM: string;
  summerRangeC: string;
  winterRangeC: string;
  avgLandPerSqm: number;
  avgBuiltPerSqm: number;
  annualGrowthPct: number;
  tourismRoiRange: string;
  avgRoiPct: number;
  summerOccupancyPct: number;
  annualOccupancyPct: number;
  paybackYears: number;
  centerLat: number;
  centerLng: number;
  polygon: [number, number][];
  overview: string;
  vision2030Drivers: string[];
  investorHighlights: string[];
  riskNotes: string[];
  priceBreakdown: ZonePriceBreakdown[];
  amenities: ZoneAmenityStat[];
  yearlyTrends: ZoneYearlyTrend[];
}

export interface InvestmentSimResult {
  zoneName: string;
  strategyLabel: string;
  budgetSar: number;
  horizonYears: number;
  annualNetIncome: number;
  totalRentalIncome: number;
  projectedAssetValue: number;
  capitalGain: number;
  totalNetProfit: number;
  totalRoiPct: number;
  annualizedReturnPct: number;
  estimatedAreaSqm: number;
  recommendation: string;
  matchingProperties: PropertyItem[];
}

export async function rustInvestmentZones(): Promise<InvestmentZoneGuide[] | null> {
  try {
    const res = await fetch('/api/investment/zones');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function rustSimulateInvestment(params: {
  zoneId: string;
  budgetSar: number;
  strategy: 'land' | 'chalet' | 'villa' | 'commercial';
  horizonYears: number;
}): Promise<InvestmentSimResult | null> {
  try {
    const res = await fetch('/api/investment/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
