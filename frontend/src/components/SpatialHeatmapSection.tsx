import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Search,
  Sparkles,
  MapPin,
  Flame,
  Radar,
  Route as RouteIcon,
  RotateCcw,
  Layers,
  Mountain,
  Thermometer,
  Navigation,
  Building2,
  ArrowLeft,
  Star,
  Clock,
  TrendingUp,
  Check,
  GitCompareArrows,
  Compass,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import {
  ASIR_CITIES,
  CityId,
  DISTRICT_ZONES,
  DistrictZone,
  MOUNTAIN_LANDMARKS,
  NEARBY_POIS,
  POI_CATEGORIES,
  PoiCategory,
  PROPERTY_TYPES,
  PropertyItem,
  PropertyType,
} from '../data/asirData';
import {
  ComputedMountainRoute,
  SpatialScanResult,
  computeMountainRoute,
  computeSpatialScan,
  formatSAR,
  formatShortPrice,
  getMojDeltaPct,
  getPropertySeasonRanges,
  getSarawatCorridorCoords,
  haversineKm,
} from '../utils/spatialUtils';
import { CityLiveWeatherBadge, rustSpatialScan } from '../api/rustBackend';

interface SpatialHeatmapSectionProps {
  properties: PropertyItem[];
  selectedCity: CityId;
  onSelectCity: (city: CityId) => void;
  selectedType: PropertyType | 'all';
  onSelectType: (type: PropertyType | 'all') => void;
  focusedPropertyId: string;
  onFocusProperty: (id: string) => void;
  onOpenDetail: (property: PropertyItem) => void;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onOpenAdvisor: (prefill?: string) => void;
  onOpenPropertiesPage?: () => void;
  weatherByCity?: Record<string, CityLiveWeatherBadge>;
  darkMode: boolean;
}

type LayerMetric = 'prices' | 'deals' | 'climate';
type BaseMapStyle = 'terrain' | 'satellite' | 'roadmap';
type SidebarTab = 'scope' | 'route' | 'radar' | 'properties';
type MapLayoutMode = 'split' | 'expanded' | 'collapsed';
type BubbleWeatherMode = 'live' | 'summer' | 'winter';

const TILE_LAYERS: Record<BaseMapStyle, { url: string; attribution: string }> = {
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap &copy; OpenStreetMap',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
  },
  roadmap: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
};

export const SpatialHeatmapSection: React.FC<SpatialHeatmapSectionProps> = ({
  properties,
  selectedCity,
  onSelectCity,
  selectedType,
  onSelectType,
  focusedPropertyId,
  onFocusProperty,
  onOpenDetail,
  compareIds,
  onToggleCompare,
  onOpenAdvisor,
  onOpenPropertiesPage,
  weatherByCity = {},
  darkMode,
}) => {
  const [layerMetric, setLayerMetric] = useState<LayerMetric>('prices');
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>('terrain');
  const [scanModeActive, setScanModeActive] = useState(false);
  const [showCorridor, setShowCorridor] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('scope');
  const [mapLayout, setMapLayout] = useState<MapLayoutMode>('split');
  const [bubbleWeatherMode, setBubbleWeatherMode] = useState<BubbleWeatherMode>('live');
  const openPopupIdRef = useRef<string | null>(null);

  // Scope tab state
  const [activeZoneId, setActiveZoneId] = useState<string>(DISTRICT_ZONES[0].id);
  const [activePoiCategory, setActivePoiCategory] = useState<PoiCategory | null>(null);

  // Route tab state
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string>(MOUNTAIN_LANDMARKS[0].id);
  const [routeLoading, setRouteLoading] = useState(false);
  const [computedRoute, setComputedRoute] = useState<ComputedMountainRoute | null>(null);

  // Radar scan state
  const [scanRadiusKm, setScanRadiusKm] = useState<number>(8);
  const [scanResult, setScanResult] = useState<SpatialScanResult | null>(null);

  // Map refs
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const heatmapLayerRef = useRef<L.LayerGroup | null>(null);
  const corridorLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const scanLayerRef = useRef<L.LayerGroup | null>(null);
  const poiLayerRef = useRef<L.LayerGroup | null>(null);

  const focusedProperty = useMemo(
    () => properties.find((p) => p.id === focusedPropertyId) ?? properties[0],
    [properties, focusedPropertyId]
  );

  const activeZone: DistrictZone = useMemo(
    () => DISTRICT_ZONES.find((z) => z.id === activeZoneId) ?? DISTRICT_ZONES[0],
    [activeZoneId]
  );

  const nearbyPois = useMemo(() => {
    if (!activePoiCategory) return [];
    const origin = focusedProperty ?? activeZone;
    return NEARBY_POIS.filter((poi) => poi.category === activePoiCategory)
      .map((poi) => ({
        ...poi,
        distanceKm: Number(haversineKm(origin.lat, origin.lng, poi.lat, poi.lng).toFixed(1)),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6);
  }, [activePoiCategory, focusedProperty, activeZone]);

  // 1. Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [18.68, 42.31],
      zoom: 9,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    tileLayerRef.current = L.tileLayer(TILE_LAYERS.terrain.url, {
      attribution: TILE_LAYERS.terrain.attribution,
      maxZoom: 18,
    }).addTo(map);

    heatmapLayerRef.current = L.layerGroup().addTo(map);
    corridorLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    scanLayerRef.current = L.layerGroup().addTo(map);
    poiLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // 2. Switch base tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const spec = TILE_LAYERS[baseStyle];
    tileLayerRef.current = L.tileLayer(spec.url, {
      attribution: spec.attribution,
      maxZoom: 18,
    }).addTo(map);
  }, [baseStyle]);

  // 2b. Re-measure Leaflet map smoothly when collapsing/expanding
  useEffect(() => {
    if (mapLayout === 'collapsed') return;
    const t = setTimeout(() => {
      mapRef.current?.invalidateSize();
    }, 180);
    return () => clearTimeout(t);
  }, [mapLayout]);

  // 3. Handle free-click Spatial Scan on map
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = async (e: L.LeafletMouseEvent) => {
      if (!scanModeActive) return;
      const result =
        (await rustSpatialScan(e.latlng.lat, e.latlng.lng, scanRadiusKm)) ??
        computeSpatialScan(e.latlng.lat, e.latlng.lng, scanRadiusKm);
      setScanResult(result);
      setSidebarTab('radar');
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [scanModeActive, scanRadiusKm]);

  useEffect(() => {
    if (!scanResult) return;
    let cancelled = false;
    rustSpatialScan(scanResult.lat, scanResult.lng, scanRadiusKm).then((res) => {
      if (cancelled) return;
      setScanResult((prev) =>
        res ?? (prev ? computeSpatialScan(prev.lat, prev.lng, scanRadiusKm) : null)
      );
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanRadiusKm]);

  // 4. Render Property Markers + Interactive Popup
  useEffect(() => {
    const map = mapRef.current;
    const group = markersLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    properties.forEach((prop) => {
      const isActive = prop.id === focusedProperty?.id;
      const pricePerSqm = Math.round(prop.price / prop.areaSqm);
      const dotColor =
        pricePerSqm >= 4300 ? '#F43F5E' : pricePerSqm >= 3200 ? '#F59E0B' : '#22C55E';

      const pillLabel =
        layerMetric === 'climate'
          ? `${prop.elevationM.toLocaleString('en-US')}م · ${prop.summerTempC}°`
          : layerMetric === 'deals'
            ? `${prop.expectedRoiPct}% عائد`
            : formatShortPrice(prop.price);

      const cityW = weatherByCity[prop.cityId];
      const seasons = getPropertySeasonRanges(prop);
      let weatherMiniHtml = '';
      if (bubbleWeatherMode === 'summer') {
        weatherMiniHtml = `<span class="asir-weather-bubble is-summer tabular-nums" dir="ltr" title="الصيف في ${prop.cityName}: ${seasons.summerRange}">
            <span>☀️</span>
            <span>${seasons.summerCompact}C</span>
          </span>`;
      } else if (bubbleWeatherMode === 'winter') {
        weatherMiniHtml = `<span class="asir-weather-bubble is-winter tabular-nums" dir="ltr" title="الشتاء في ${prop.cityName}: ${seasons.winterRange}">
            <span>❄️</span>
            <span>${seasons.winterCompact}C</span>
          </span>`;
      } else if (cityW) {
        weatherMiniHtml = `<span class="asir-weather-bubble tabular-nums" title="طقس ${cityW.cityName} الآن: ${cityW.temperatureC}°م · ضباب ${cityW.fogIndexPct}% · نقاء الهواء AQI ${cityW.europeanAqi}">
            <span>${cityW.weatherEmoji}</span>
            <span>${Math.round(cityW.temperatureC)}°</span>
          </span>`;
      }

      const icon = L.divIcon({
        className: 'custom-asir-marker',
        html: `<div class="asir-marker-wrap">
          <div class="asir-price-pill ${isActive ? 'is-active' : ''}">
            <span class="tier-dot" style="background:${dotColor}"></span>
            <span class="tabular-nums">${pillLabel}</span>
          </div>
          ${weatherMiniHtml}
        </div>`,
        iconSize: [weatherMiniHtml ? 196 : 112, 34],
        iconAnchor: [weatherMiniHtml ? 98 : 56, 17],
      });

      const marker = L.marker([prop.lat, prop.lng], {
        icon,
        zIndexOffset: isActive ? 500 : 100,
      });

      const mojDelta = getMojDeltaPct(prop);
      const isCompared = compareIds.includes(prop.id);

      const popupEl = document.createElement('div');
      popupEl.dir = 'rtl';
      popupEl.className = 'bg-white text-[#0F172A] overflow-hidden';
      popupEl.innerHTML = `
        <div class="relative h-32 w-full bg-[#071A14] overflow-hidden">
          ${
            prop.image
              ? `<img src="${prop.image}" alt="${prop.title}" class="h-full w-full object-cover" />`
              : `<div class="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#062019] to-[#0E3B2E] text-white p-3">
                  <span class="text-[11px] font-bold tracking-wider text-emerald-300">${prop.surveyCode ?? 'مخطط معتمد'}</span>
                  <span class="text-sm font-extrabold mt-1">مخطط مساحي معتمد</span>
                </div>`
          }
          <div class="absolute inset-0 bg-gradient-to-t from-[#061A14]/85 via-transparent to-transparent"></div>
          <span class="absolute bottom-2 right-2 rounded-full bg-white/95 border border-[#C6E8D5] backdrop-blur px-2.5 py-0.5 text-[11px] font-extrabold text-[#0A8746] shadow-sm">
            ${prop.cityName} · ارتفاع ${prop.elevationM.toLocaleString('en-US')}م
          </span>
          ${
            cityW
              ? `<span class="absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#C6E8D5] backdrop-blur-md px-2.5 py-1 text-[10px] font-extrabold text-[#0A8746] tabular-nums shadow-sm">
                  <span>${cityW.weatherEmoji} ${cityW.temperatureC}°م</span>
                  <span class="text-[#A7DFC0]">|</span>
                  <span>🌫️ ${cityW.fogIndexPct}%</span>
                  <span class="text-[#A7DFC0]">|</span>
                  <span>🍃 AQI ${cityW.europeanAqi}</span>
                </span>`
              : ''
          }
        </div>
        <div class="p-4 space-y-2.5">
          <div>
            <h4 class="font-display text-sm font-extrabold text-[#0F172A] leading-snug">${prop.title}</h4>
            <p class="text-xs text-slate-500 mt-0.5">${prop.district}</p>
          </div>
          <div class="flex items-baseline justify-between border-t border-emerald-100 pt-2">
            <span class="font-display text-base font-black text-emerald-700 tabular-nums">${formatSAR(prop.price)}</span>
            <span class="text-xs font-semibold text-slate-500 tabular-nums">${prop.areaSqm.toLocaleString('en-US')} م²</span>
          </div>
          <div class="flex items-center justify-between text-xs">
            <span class="text-slate-500">مؤشر العدل:</span>
            <span class="font-bold ${mojDelta <= 0 ? 'text-emerald-600' : 'text-amber-600'}">
              ${mojDelta <= 0 ? `أقل من المتوسط بـ ${Math.abs(mojDelta)}%` : `أعلى من المتوسط بـ ${mojDelta}%`}
            </span>
          </div>
          <div class="grid grid-cols-2 gap-1.5 text-[10px] font-extrabold tabular-nums">
            <span class="rounded-lg bg-[#EBF7F0] text-[#0A8746] px-2 py-1 text-center" dir="ltr">☀️ ${seasons.summerRange}</span>
            <span class="rounded-lg bg-[#EFF6FF] text-[#1D4ED8] px-2 py-1 text-center" dir="ltr">❄️ ${seasons.winterRange}</span>
          </div>
          <div class="grid grid-cols-5 gap-1.5 pt-1">
            <button data-action="detail" class="col-span-2 rounded-full bg-[#0A8746] hover:bg-[#08703A] text-white text-xs font-bold py-2 cursor-pointer transition-colors">التفاصيل</button>
            <button data-action="route" class="col-span-2 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold py-2 cursor-pointer transition-colors">المسار</button>
            <button data-action="compare" title="إضافة للمقارنة" class="col-span-1 rounded-full border ${
              isCompared
                ? 'border-emerald-400 bg-emerald-400 text-white'
                : 'border-emerald-200 bg-white text-slate-600 hover:bg-emerald-50'
            } text-xs font-bold py-2 cursor-pointer">${isCompared ? '✓' : '+'}</button>
          </div>
        </div>
      `;

      popupEl.querySelector('[data-action="detail"]')?.addEventListener('click', () => {
        onOpenDetail(prop);
      });
      popupEl.querySelector('[data-action="route"]')?.addEventListener('click', () => {
        onFocusProperty(prop.id);
        setSidebarTab('route');
      });
      popupEl.querySelector('[data-action="compare"]')?.addEventListener('click', () => {
        onToggleCompare(prop.id);
      });

      marker.bindPopup(popupEl, {
        maxWidth: 300,
        closeButton: true,
        autoPanPaddingTopLeft: L.point(24, 130),
        autoPanPaddingBottomRight: L.point(24, 64),
      });
      marker.on('click', () => {
        openPopupIdRef.current = prop.id;
        onFocusProperty(prop.id);
        marker.openPopup();
      });
      marker.on('popupclose', () => {
        if (openPopupIdRef.current === prop.id) {
          openPopupIdRef.current = null;
        }
      });

      marker.addTo(group);
      if (openPopupIdRef.current === prop.id) {
        marker.openPopup();
      }
    });
  }, [properties, focusedProperty, layerMetric, compareIds, weatherByCity, bubbleWeatherMode, onFocusProperty, onOpenDetail, onToggleCompare]);

  // 5. Render Heatmap Circles Layer
  useEffect(() => {
    const group = heatmapLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showHeatmap) return;

    DISTRICT_ZONES.forEach((zone) => {
      let color = '#22C55E';
      let radius = 8500;

      if (layerMetric === 'prices') {
        color =
          zone.avgPricePerSqm >= 4500
            ? '#F43F5E'
            : zone.avgPricePerSqm >= 3600
              ? '#F59E0B'
              : '#22C55E';
        radius = 6500 + (zone.avgPricePerSqm / 5000) * 5500;
      } else if (layerMetric === 'deals') {
        color = zone.deals30d >= 110 ? '#10B981' : zone.deals30d >= 80 ? '#34D399' : '#6EE7B7';
        radius = 5500 + zone.deals30d * 45;
      } else {
        color = zone.elevationM >= 2500 ? '#14B8A6' : zone.elevationM >= 2200 ? '#34D399' : '#F59E0B';
        radius = 7500 + (zone.elevationM - 1500) * 3.5;
      }

      L.circle([zone.lat, zone.lng], {
        radius,
        color,
        weight: 1.5,
        opacity: 0.5,
        fillColor: color,
        fillOpacity: 0.18,
      })
        .on('click', () => {
          setActiveZoneId(zone.id);
          setSidebarTab('scope');
        })
        .addTo(group);
    });
  }, [showHeatmap, layerMetric]);

  // 6. Render Sarawat Corridor Polyline
  useEffect(() => {
    const group = corridorLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showCorridor) return;

    const coords = getSarawatCorridorCoords();
    L.polyline(coords, {
      color: '#10B981',
      weight: 4.5,
      opacity: 0.9,
      dashArray: '10 8',
    }).addTo(group);

    ASIR_CITIES.forEach((city) => {
      L.circleMarker([city.lat, city.lng], {
        radius: 6.5,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: '#22C55E',
        fillOpacity: 1,
      })
        .bindTooltip(`${city.name} (${city.elevationM}م)`, {
          direction: 'top',
          offset: [0, -6],
        })
        .addTo(group);
    });
  }, [showCorridor]);

  // 7. Render Computed Mountain Route Polyline
  useEffect(() => {
    const group = routeLayerRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();
    if (!computedRoute) return;

    const polyline = L.polyline(computedRoute.coordinates, {
      color: '#10B981',
      weight: 5.5,
      opacity: 0.95,
    }).addTo(group);

    const endCoord = computedRoute.coordinates[computedRoute.coordinates.length - 1];
    L.circleMarker(endCoord, {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#059669',
      fillOpacity: 1,
    }).addTo(group);

    map.fitBounds(polyline.getBounds(), { padding: [55, 55] });
  }, [computedRoute]);

  // 8. Render Radar Scan Circle
  useEffect(() => {
    const group = scanLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!scanResult) return;

    L.circle([scanResult.lat, scanResult.lng], {
      radius: scanResult.radiusKm * 1000,
      color: '#10B981',
      weight: 2.2,
      dashArray: '6 6',
      fillColor: '#4ADE80',
      fillOpacity: 0.16,
    }).addTo(group);

    L.circleMarker([scanResult.lat, scanResult.lng], {
      radius: 7,
      color: '#FFFFFF',
      weight: 2.5,
      fillColor: '#10B981',
      fillOpacity: 1,
    }).addTo(group);
  }, [scanResult]);

  // 9. Render Nearby POI Markers
  useEffect(() => {
    const group = poiLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!activePoiCategory) return;

    const catInfo = POI_CATEGORIES.find((c) => c.id === activePoiCategory);
    nearbyPois.forEach((poi) => {
      const icon = L.divIcon({
        className: 'custom-poi-wrap',
        html: `<div class="asir-poi-marker">${catInfo?.emoji ?? '📍'}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
      L.marker([poi.lat, poi.lng], { icon })
        .bindTooltip(`${poi.name} (${poi.distanceKm} كم · ★ ${poi.rating})`, {
          direction: 'top',
        })
        .addTo(group);
    });
  }, [activePoiCategory, nearbyPois]);

  const handleCityQuickSelect = (city: CityId) => {
    onSelectCity(city);
    const map = mapRef.current;
    if (!map) return;

    if (city === 'all') {
      map.flyTo([18.68, 42.31], 9, { duration: 0.9 });
      return;
    }

    const found = ASIR_CITIES.find((c) => c.id === city);
    if (found) {
      map.flyTo([found.lat, found.lng], 12, { duration: 0.9 });
      const cityZone = DISTRICT_ZONES.find((z) => z.cityId === city);
      if (cityZone) setActiveZoneId(cityZone.id);
    }
  };

  const handleResetMap = () => {
    onSelectCity('all');
    onSelectType('all');
    setScanModeActive(false);
    setScanResult(null);
    setComputedRoute(null);
    setActivePoiCategory(null);
    setShowCorridor(false);
    mapRef.current?.flyTo([18.68, 42.31], 9, { duration: 0.8 });
  };

  const handleComputeRoute = async (landmarkId?: string) => {
    const targetId = landmarkId ?? selectedLandmarkId;
    const landmark = MOUNTAIN_LANDMARKS.find((l) => l.id === targetId);
    if (!landmark || !focusedProperty) return;

    setSelectedLandmarkId(targetId);
    setRouteLoading(true);
    const res = await computeMountainRoute(
      {
        lat: focusedProperty.lat,
        lng: focusedProperty.lng,
        elevationM: focusedProperty.elevationM,
        name: focusedProperty.cityName,
      },
      {
        lat: landmark.lat,
        lng: landmark.lng,
        elevationM: landmark.elevationM,
        name: landmark.name,
      }
    );
    setComputedRoute(res);
    setRouteLoading(false);
  };

  const handleQuickCityScan = async () => {
    const center = focusedProperty
      ? { lat: focusedProperty.lat, lng: focusedProperty.lng }
      : { lat: activeZone.lat, lng: activeZone.lng };
    const result =
      (await rustSpatialScan(center.lat, center.lng, scanRadiusKm)) ??
      computeSpatialScan(center.lat, center.lng, scanRadiusKm);
    setScanResult(result);
    mapRef.current?.flyTo([center.lat, center.lng], 12, { duration: 0.8 });
  };

  const surfaceCard = darkMode
    ? 'bg-[#0B221B] border-emerald-900/70 text-emerald-50'
    : 'bg-white border-emerald-950/[0.07] ring-1 ring-inset ring-white/80 text-[#0F172A]';

  return (
    <section
      id="spatial-map"
      className={`asir-hero-mesh pt-4 pb-8 transition-colors ${
        darkMode ? 'bg-[#061510]' : 'bg-[#F7FAF8]'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Horizontal Category Pills + Quick Analysis Rail matching Full Mockup */}
        <div className="mb-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Quick Analysis Tools Pill Rail (Right) */}
            <div
              className={`inline-flex flex-wrap items-center gap-1.5 rounded-2xl border p-1.5 shadow-xs ${
                darkMode
                  ? 'border-emerald-900/70 bg-[#0B221B]'
                  : 'border-[#E5EFEA] bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setLayerMetric('prices');
                  setSidebarTab('scope');
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  sidebarTab === 'scope' && layerMetric === 'prices'
                    ? 'bg-[#EBF7F0] text-[#0A8746] dark:bg-emerald-900/70 dark:text-emerald-300'
                    : 'text-slate-600 hover:bg-[#F4FAF7] dark:text-emerald-200/75'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5 text-[#0A8746]" />
                <span>مؤشر الأسعار</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setScanModeActive(true);
                  setSidebarTab('radar');
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  sidebarTab === 'radar'
                    ? 'bg-[#EBF7F0] text-[#0A8746] dark:bg-emerald-900/70 dark:text-emerald-300'
                    : 'text-slate-600 hover:bg-[#F4FAF7] dark:text-emerald-200/75'
                }`}
              >
                <Radar className="h-3.5 w-3.5 text-[#0A8746]" />
                <span>تحليل المنطقة</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('route')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  sidebarTab === 'route'
                    ? 'bg-[#EBF7F0] text-[#0A8746] dark:bg-emerald-900/70 dark:text-emerald-300'
                    : 'text-slate-600 hover:bg-[#F4FAF7] dark:text-emerald-200/75'
                }`}
              >
                <RouteIcon className="h-3.5 w-3.5 text-[#0A8746]" />
                <span>زمن الوصول</span>
              </button>
            </div>

            {/* Horizontal Property Category Tabs (Center — matching mockup!) */}
            <div
              className={`flex flex-wrap items-center gap-1.5 rounded-2xl border p-1.5 shadow-xs ${
                darkMode
                  ? 'border-emerald-900/70 bg-[#0B221B]'
                  : 'border-[#E5EFEA] bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectType('all')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  selectedType === 'all'
                    ? 'bg-[#0A8746] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-[#EBF7F0] hover:text-[#0A8746] dark:text-emerald-200/80'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>الكل ({properties.length})</span>
              </button>
              {PROPERTY_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onSelectType(t)}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                    selectedType === t
                      ? 'bg-[#0A8746] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-[#EBF7F0] hover:text-[#0A8746] dark:text-emerald-200/80'
                  }`}
                >
                  <span>{t}</span>
                </button>
              ))}
            </div>

            {/* Compact City Selector + Seasonal Bubble Switcher (Left) */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="اختر المدينة"
                value={selectedCity}
                onChange={(e) => handleCityQuickSelect(e.target.value as CityId)}
                className={`rounded-2xl border px-3.5 py-2 text-xs font-extrabold outline-none transition-colors cursor-pointer shadow-xs ${
                  darkMode
                    ? 'border-emerald-900 bg-[#0B221B] text-emerald-50'
                    : 'border-[#E5EFEA] bg-white text-[#0F172A] hover:border-[#0A8746]'
                }`}
              >
                <option value="all">كل مدن عسير (6)</option>
                {ASIR_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <div
                className={`inline-flex items-center gap-1 rounded-2xl border p-1 shadow-xs ${
                  darkMode
                    ? 'border-emerald-900/70 bg-[#0B221B]'
                    : 'border-[#E5EFEA] bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setBubbleWeatherMode('live')}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition-all cursor-pointer ${
                    bubbleWeatherMode === 'live'
                      ? 'bg-[#0A8746] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-[#F4FAF7] dark:text-emerald-200/75'
                  }`}
                >
                  🟢 الآن
                </button>
                <button
                  type="button"
                  onClick={() => setBubbleWeatherMode('summer')}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition-all cursor-pointer ${
                    bubbleWeatherMode === 'summer'
                      ? 'bg-[#0A8746] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-[#EBF7F0] dark:text-emerald-200/75'
                  }`}
                >
                  ☀️ الصيف
                </button>
                <button
                  type="button"
                  onClick={() => setBubbleWeatherMode('winter')}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition-all cursor-pointer ${
                    bubbleWeatherMode === 'winter'
                      ? 'bg-[#1D4ED8] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-[#EFF6FF] dark:text-emerald-200/75'
                  }`}
                >
                  ❄️ الشتاء
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Map Layout Bar: Collapse / Expand / Balanced */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-500">
            {mapLayout === 'collapsed'
              ? 'الخريطة مطوية حالياً — يعرض قسم العقار والتحليل بكامل العرض'
              : mapLayout === 'expanded'
                ? 'وضع الخريطة الموسّعة بكامل العرض'
                : 'العقار والتحليل على اليمين · الخريطة التفاعلية على الشمال'}
          </span>

          <div className="flex items-center gap-2">
            {mapLayout === 'collapsed' ? (
              <button
                type="button"
                onClick={() => setMapLayout('split')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0A8746] hover:bg-[#08703A] px-4 py-1.5 text-xs font-extrabold text-white shadow-sm hover:brightness-105 transition-all cursor-pointer"
              >
                <PanelLeftOpen className="h-3.5 w-3.5" />
                <span>إظهار الخريطة</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setMapLayout((prev) => (prev === 'expanded' ? 'split' : 'expanded'))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                    mapLayout === 'expanded'
                      ? 'border-[#0A8746] bg-[#0A8746] hover:bg-[#08703A] text-white shadow-sm'
                      : darkMode
                        ? 'border-emerald-800 bg-[#0B221B] text-emerald-100 hover:bg-emerald-950'
                        : 'border-emerald-200/90 bg-white text-emerald-900 hover:bg-emerald-50'
                  }`}
                >
                  {mapLayout === 'expanded' ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>إعادة الوضع المتوازن</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>توسيع الخريطة</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMapLayout('collapsed')}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                    darkMode
                      ? 'border-emerald-800 bg-[#0B221B] text-emerald-100 hover:bg-emerald-950'
                      : 'border-emerald-200/90 bg-white text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  <PanelLeftClose className="h-3.5 w-3.5" />
                  <span>طي الخريطة</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* 2-Column Spatial Workspace: Property/Analysis on RIGHT (order-1 in RTL), Map on LEFT (order-2 in RTL) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Map Column (LEFT in RTL via lg:order-2) */}
          <div
            className={`asir-card relative overflow-hidden border lg:order-2 ${
              mapLayout === 'collapsed'
                ? 'hidden'
                : mapLayout === 'expanded'
                  ? 'lg:col-span-12 min-h-[680px] lg:h-[760px]'
                  : 'lg:col-span-8 min-h-[620px] lg:h-[680px]'
            } ${
              darkMode ? 'border-emerald-900/80 bg-[#0B221B]' : 'border-emerald-950/[0.08] bg-white'
            }`}
          >
            {/* Top Floating Map Toolbars */}
            <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-[400] flex flex-col gap-2">
              <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-[20px] border border-white/80 bg-white/92 p-2 shadow-[0_12px_32px_-8px_rgba(6,78,59,0.18)] ring-1 ring-emerald-950/5 backdrop-blur-xl">
                {/* City quick pills */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleCityQuickSelect('all')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                      selectedCity === 'all'
                        ? 'bg-[#0A8746] hover:bg-[#08703A] text-white shadow-sm shadow-[#0A8746]/30'
                        : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'
                    }`}
                  >
                    كل عسير
                  </button>
                  {ASIR_CITIES.map((city) => (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => handleCityQuickSelect(city.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        selectedCity === city.id
                          ? 'bg-[#0A8746] hover:bg-[#08703A] text-white shadow-sm shadow-[#0A8746]/30'
                          : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'
                      }`}
                    >
                      {city.name}
                    </button>
                  ))}
                </div>

                {/* Metric & Heatmap pills */}
                <div className="flex flex-wrap items-center gap-1 border-t border-emerald-100 pt-1.5 sm:border-t-0 sm:pt-0">
                  {(
                    [
                      { id: 'prices', label: 'الأسعار' },
                      { id: 'deals', label: 'صفقات العدل' },
                      { id: 'climate', label: 'الارتفاع والمناخ' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setLayerMetric(m.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        layerMetric === m.id
                          ? 'bg-emerald-100/90 text-emerald-900 ring-1 ring-emerald-300/80'
                          : 'text-slate-600 hover:bg-emerald-50'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowHeatmap((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      showHeatmap
                        ? 'bg-[#0A8746] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-emerald-50'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5 text-emerald-200" />
                    <span>الحرارية</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Map Style + Spatial Tools + Deep Pine Telemetry Pill */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-full border border-white/80 bg-white/92 p-1.5 shadow-[0_10px_26px_-8px_rgba(6,78,59,0.16)] ring-1 ring-emerald-950/5 backdrop-blur-xl">
                  {(
                    [
                      { id: 'terrain', label: 'تضاريس' },
                      { id: 'satellite', label: 'قمر صناعي' },
                      { id: 'roadmap', label: 'طرق' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setBaseStyle(s.id)}
                      className={`rounded-full px-3 py-1 text-xs font-extrabold transition-all cursor-pointer ${
                        baseStyle === s.id
                          ? 'bg-[#0A8746] hover:bg-[#08703A] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-emerald-50'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}

                  <span className="mx-1 h-4 w-px bg-emerald-200/80" />

                  <button
                    type="button"
                    onClick={() => {
                      setScanModeActive((v) => !v);
                      if (!scanModeActive) setSidebarTab('radar');
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                      scanModeActive
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    <Radar className="h-3.5 w-3.5" />
                    <span>مسح أي نقطة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCorridor((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                      showCorridor
                        ? 'bg-[#0A8746] text-white shadow-sm'
                        : 'text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>محور السروات</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetMap}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-slate-600 hover:bg-emerald-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>إعادة ضبط</span>
                  </button>
                </div>

                {/* Crisp Light-Glass Elevation & Climate Telemetry Pill */}
                <div className="pointer-events-auto hidden xl:flex items-center gap-3 rounded-full border border-[#C6E8D5] bg-white/95 px-4 py-2 text-xs font-extrabold text-[#0F172A] shadow-md backdrop-blur-xl tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-[#0A8746]">
                    <Mountain className="h-3.5 w-3.5 text-[#0A8746]" />
                    الارتفاع: 1,680 — 2,650 م
                  </span>
                  <span className="h-3.5 w-px bg-[#D7E9DF]" />
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <Thermometer className="h-3.5 w-3.5 text-[#0A8746]" />
                    الصيف: 14° — 28° م
                  </span>
                </div>
              </div>
            </div>

            {/* Active Scan Mode Banner */}
            {scanModeActive && (
              <div className="pointer-events-none absolute inset-x-0 top-28 z-[400] flex justify-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-gradient-to-l from-emerald-500 to-green-500 px-4 py-1.5 text-xs font-extrabold text-white shadow-lg">
                  <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                  <span>وضع المسح المكاني نشط — انقر على أي نقطة في الخريطة لتقدير السعر والارتفاع</span>
                </div>
              </div>
            )}

            {/* Leaflet Map Container */}
            <div
              ref={mapContainerRef}
              className={`h-[620px] w-full lg:h-full ${scanModeActive ? 'cursor-crosshair' : ''}`}
            />

            {/* Bottom Floating Legend Pill */}
            <div className="pointer-events-none absolute bottom-3.5 right-3.5 z-[400] flex flex-wrap items-center gap-2">
              <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-full border border-white/80 bg-white/92 px-4 py-2 text-[11px] font-bold text-slate-700 shadow-lg ring-1 ring-emerald-950/5 backdrop-blur-xl">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  ذروة مرتفعة
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  متوسط نشط
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  فرصة نمو
                </span>
                <span className="h-3.5 w-px bg-emerald-200" />
                <span className="text-emerald-700 font-extrabold tabular-nums">
                  {properties.length} عقار ظاهر على الخريطة
                </span>
              </div>
            </div>
          </div>

          {/* Property & Analysis Sidebar (RIGHT in RTL via lg:order-1) */}
          <div
            className={`asir-card flex flex-col overflow-hidden border lg:order-1 ${
              mapLayout === 'expanded'
                ? 'hidden'
                : mapLayout === 'collapsed'
                  ? 'lg:col-span-12 lg:min-h-[600px]'
                  : 'lg:col-span-4 lg:h-[680px]'
            } ${surfaceCard}`}
          >
            {/* Focused Property Mini-Card */}
            {focusedProperty && (
              <div
                className={`border-b p-4 ${
                  darkMode ? 'border-emerald-900/60' : 'border-emerald-100/80'
                }`}
              >
                <div
                  onClick={() => onOpenDetail(focusedProperty)}
                  title="اضغط لفتح صفحة العقار الكاملة"
                  className="relative h-36 w-full overflow-hidden rounded-[20px] bg-[#071A14] cursor-pointer group"
                >
                  {focusedProperty.image ? (
                    <img
                      src={focusedProperty.image}
                      alt={focusedProperty.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#062019] via-[#0E3B2E] to-[#071D17] text-white">
                      <span className="text-[11px] font-bold tracking-widest text-emerald-300">
                        {focusedProperty.surveyCode}
                      </span>
                      <span className="mt-1 font-display text-sm font-extrabold">
                        مخطط مساحي معتمد · {focusedProperty.surveyDimensions}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#061A14]/90 via-[#061A14]/25 to-transparent" />
                  {weatherByCity[focusedProperty.cityId] && (
                    <div
                      title="رادار الطقس الحي والضباب ونقاء الهواء لموقع العقار (Open-Meteo)"
                      className="absolute top-2.5 right-3 inline-flex items-center gap-1.5 rounded-full border border-[#C6E8D5] bg-white/95 px-3 py-1 text-[11px] font-extrabold text-[#0A8746] shadow-md backdrop-blur-md tabular-nums"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#0A8746] animate-pulse" />
                      <span>
                        {weatherByCity[focusedProperty.cityId].weatherEmoji}{' '}
                        {weatherByCity[focusedProperty.cityId].temperatureC}°م
                      </span>
                      <span className="text-[#A7DFC0]">·</span>
                      <span className="text-slate-700">🌫️ ضباب {weatherByCity[focusedProperty.cityId].fogIndexPct}%</span>
                      <span className="text-[#A7DFC0]">·</span>
                      <span className="text-slate-700">🍃 AQI {weatherByCity[focusedProperty.cityId].europeanAqi}</span>
                    </div>
                  )}
                  <div className="absolute bottom-3 right-3.5 left-3.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-emerald-300">
                        {focusedProperty.cityName} · {focusedProperty.type}
                      </span>
                      <h3 className="truncate font-display text-sm font-extrabold text-white">
                        {focusedProperty.title}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#0A8746] px-3 py-1 text-xs font-black text-white tabular-nums shadow">
                      {formatShortPrice(focusedProperty.price)}
                    </span>
                  </div>
                </div>

                {/* Seasonal Climate Capsule (Summer vs Winter accurate ranges) */}
                {(() => {
                  const s = getPropertySeasonRanges(focusedProperty);
                  return (
                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] font-extrabold tabular-nums">
                      <div
                        className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 ${
                          darkMode
                            ? 'border-emerald-800/80 bg-emerald-950/50 text-emerald-300'
                            : 'border-[#D7E9DF] bg-[#EBF7F0] text-[#0A8746]'
                        }`}
                      >
                        <span>☀️ الصيف</span>
                        <span dir="ltr">{s.summerRange}</span>
                      </div>
                      <div
                        className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 ${
                          darkMode
                            ? 'border-sky-900/70 bg-sky-950/40 text-sky-300'
                            : 'border-blue-200/80 bg-[#EFF6FF] text-[#1D4ED8]'
                        }`}
                      >
                        <span>❄️ الشتاء</span>
                        <span dir="ltr">{s.winterRange}</span>
                      </div>
                    </div>
                  );
                })()}

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-2 text-xs font-semibold tabular-nums ${
                      darkMode ? 'text-emerald-200/70' : 'text-slate-500'
                    }`}
                  >
                    <span>{focusedProperty.areaSqm.toLocaleString('en-US')} م²</span>
                    <span>·</span>
                    <span>ارتفاع {focusedProperty.elevationM.toLocaleString('en-US')} م</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(focusedProperty)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0A8746] px-4 py-1.5 text-xs font-bold text-white transition-all hover:bg-[#08703A] cursor-pointer shadow-sm"
                  >
                    <span>تفاصيل العقار</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* 4 Interactive Sidebar Tabs */}
            <div
              className={`grid grid-cols-4 gap-1 border-b p-2 ${
                darkMode ? 'border-emerald-900/60 bg-[#081A14]' : 'border-emerald-100/80 bg-emerald-50/50'
              }`}
            >
              {(
                [
                  { id: 'scope', label: 'النطاق', icon: Layers },
                  { id: 'route', label: 'المسار', icon: RouteIcon },
                  { id: 'radar', label: 'رادار المسح', icon: Radar },
                  { id: 'properties', label: 'العقارات', icon: Building2 },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = sidebarTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSidebarTab(tab.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-extrabold transition-all cursor-pointer ${
                      active
                        ? darkMode
                          ? 'bg-[#0A8746] hover:bg-[#08703A] text-white shadow-sm'
                          : 'bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-200/90'
                        : darkMode
                          ? 'text-emerald-200/60 hover:text-emerald-100'
                          : 'text-slate-500 hover:text-emerald-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content Area */}
            <div className="flex-1 overflow-y-auto p-4">
              {/* TAB 1: النطاق + كاشف الخدمات */}
              {sidebarTab === 'scope' && (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-display text-base font-extrabold">
                        {activeZone.name}
                      </h4>
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {activeZone.tierLabel}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 tabular-nums">
                      {activeZone.lat.toFixed(2)}°N
                    </span>
                  </div>

                  {/* 4 Metric Mini-Cards */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div
                      className={`rounded-2xl border p-3 ${
                        darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100/90 bg-emerald-50/40'
                      }`}
                    >
                      <span className="text-[11px] text-slate-500 block">متوسط المتر (العدل)</span>
                      <span className="font-display text-base font-black tabular-nums">
                        {activeZone.avgPricePerSqm.toLocaleString('en-US')} ر.س
                      </span>
                    </div>
                    <div
                      className={`rounded-2xl border p-3 ${
                        darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100/90 bg-emerald-50/40'
                      }`}
                    >
                      <span className="text-[11px] text-slate-500 block">صفقات 30 يوماً</span>
                      <span className="font-display text-base font-black tabular-nums">
                        {activeZone.deals30d} صفقة
                      </span>
                    </div>
                    <div
                      className={`rounded-2xl border p-3 ${
                        darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100/90 bg-emerald-50/40'
                      }`}
                    >
                      <span className="text-[11px] text-slate-500 block">النمو الربع سنوي</span>
                      <span className="inline-flex items-center gap-1 font-display text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                        <TrendingUp className="h-3.5 w-3.5" />+{activeZone.qoqGrowthPct}%
                      </span>
                    </div>
                    <div
                      className={`rounded-2xl border p-3 ${
                        darkMode ? 'border-emerald-900/60 bg-emerald-950/40' : 'border-emerald-100/90 bg-emerald-50/40'
                      }`}
                    >
                      <span className="text-[11px] text-slate-500 block">الارتفاع الجبلي</span>
                      <span className="font-display text-base font-black tabular-nums">
                        {activeZone.elevationM.toLocaleString('en-US')} م
                      </span>
                    </div>
                  </div>

                  {/* Tourism & Yield Attractiveness Bar */}
                  <div
                    className={`rounded-2xl border p-3.5 ${
                      darkMode ? 'border-emerald-900/60 bg-emerald-950/30' : 'border-emerald-100/90 bg-emerald-50/40'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between text-xs font-bold">
                      <span>مؤشر الجاذبية السياحية والعائد</span>
                      <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {activeZone.tourismScore} / 100
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-950">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-green-400 via-emerald-400 to-teal-400 transition-all duration-500"
                        style={{ width: `${activeZone.tourismScore}%` }}
                      />
                    </div>
                  </div>

                  {/* Nearby Services Radar (كاشف الخدمات) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold">كاشف الخدمات المحيطة (5 كم)</span>
                      {activePoiCategory && (
                        <button
                          type="button"
                          onClick={() => setActivePoiCategory(null)}
                          className="text-[11px] font-bold text-slate-400 hover:text-emerald-700 cursor-pointer"
                        >
                          إخفاء
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {POI_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            setActivePoiCategory((prev) => (prev === cat.id ? null : cat.id))
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                            activePoiCategory === cat.id
                              ? 'border-[#0A8746] bg-[#0A8746] hover:bg-[#08703A] text-white shadow-xs'
                              : darkMode
                                ? 'border-emerald-900 bg-emerald-950/50 text-emerald-100 hover:border-emerald-700'
                                : 'border-emerald-200/80 bg-white text-slate-700 hover:bg-emerald-50'
                          }`}
                        >
                          <span>{cat.emoji}</span>
                          <span>{cat.label}</span>
                        </button>
                      ))}
                    </div>

                    {activePoiCategory && nearbyPois.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {nearbyPois.map((poi) => (
                          <button
                            key={poi.id}
                            type="button"
                            onClick={() =>
                              mapRef.current?.flyTo([poi.lat, poi.lng], 14, { duration: 0.7 })
                            }
                            className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2 text-right text-xs transition-colors cursor-pointer ${
                              darkMode
                                ? 'border-emerald-900/60 bg-emerald-950/40 hover:border-emerald-500/50'
                                : 'border-emerald-100 bg-white hover:border-emerald-300 hover:bg-emerald-50/50'
                            }`}
                          >
                            <span className="font-bold truncate">{poi.name}</span>
                            <span className="shrink-0 flex items-center gap-2 text-[11px] text-slate-500 tabular-nums">
                              <span>{poi.distanceKm} كم</span>
                              <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {poi.rating}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* All 8 Regional Zones List */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-xs font-extrabold text-slate-500 block">
                      نطاقات عسير الـ 8 الموثقة
                    </span>
                    {DISTRICT_ZONES.map((z) => {
                      const isSel = z.id === activeZone.id;
                      return (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() => {
                            setActiveZoneId(z.id);
                            mapRef.current?.flyTo([z.lat, z.lng], 12, { duration: 0.8 });
                          }}
                          className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                            isSel
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200'
                              : darkMode
                                ? 'border-emerald-900/50 bg-[#081A14] text-emerald-100/80 hover:bg-emerald-950/70'
                                : 'border-emerald-950/[0.06] bg-white text-slate-700 hover:bg-emerald-50/50'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            <span className="truncate">{z.name}</span>
                          </span>
                          <span className="shrink-0 tabular-nums font-extrabold">
                            {z.avgPricePerSqm.toLocaleString('en-US')} ر.س
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: المسار الجبلي */}
              {sidebarTab === 'route' && (
                <div className="space-y-3.5">
                  <div>
                    <h4 className="font-display text-sm font-extrabold">
                      حاسبة المسار الجبلي وزمن القيادة
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      من: <strong className="text-emerald-600 dark:text-emerald-400">{focusedProperty?.title}</strong>
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 block">
                      اختر الوجهة أو المعلم السياحي:
                    </label>
                    <div className="grid grid-cols-1 gap-1.5">
                      {MOUNTAIN_LANDMARKS.map((lm) => (
                        <button
                          key={lm.id}
                          type="button"
                          onClick={() => handleComputeRoute(lm.id)}
                          className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                            selectedLandmarkId === lm.id && computedRoute
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200'
                              : darkMode
                                ? 'border-emerald-900/60 bg-emerald-950/40 text-emerald-100 hover:border-emerald-500/40'
                                : 'border-emerald-950/[0.07] bg-white text-slate-700 hover:bg-emerald-50/60'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Navigation className="h-3.5 w-3.5 text-emerald-500" />
                            <span>{lm.name}</span>
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {lm.elevationM}م
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {routeLoading && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-bold text-emerald-800 animate-pulse">
                      جارٍ حساب المسار الجبلي عبر طرق السروات...
                    </div>
                  )}

                  {computedRoute && !routeLoading && (
                    <div
                      className={`rounded-2xl border p-3.5 space-y-3 ${
                        darkMode ? 'border-emerald-800/70 bg-emerald-950/50' : 'border-emerald-200/80 bg-emerald-50/60'
                      }`}
                    >
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-white/95 dark:bg-[#071813] p-2">
                          <span className="text-[10px] text-slate-500 block">المسافة</span>
                          <span className="font-display text-sm font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                            {computedRoute.distanceKm} كم
                          </span>
                        </div>
                        <div className="rounded-xl bg-white/95 dark:bg-[#071813] p-2">
                          <span className="text-[10px] text-slate-500 block">زمن القيادة</span>
                          <span className="font-display text-sm font-black text-green-600 dark:text-green-400 tabular-nums inline-flex items-center gap-0.5">
                            <Clock className="h-3 w-3" />
                            {computedRoute.durationMinutes} د
                          </span>
                        </div>
                        <div className="rounded-xl bg-white/95 dark:bg-[#071813] p-2">
                          <span className="text-[10px] text-slate-500 block">فرق الارتفاع</span>
                          <span className="font-display text-sm font-black text-teal-600 dark:text-teal-400 tabular-nums">
                            {computedRoute.elevationGainM} م
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-slate-500 block mb-1">
                          مقطع الارتفاع الطبوغرافي للمسار (متر)
                        </span>
                        <div className="h-28 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={computedRoute.elevationProfile}>
                              <defs>
                                <linearGradient id="routeElevGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#34D399" stopOpacity={0.45} />
                                  <stop offset="95%" stopColor="#34D399" stopOpacity={0.02} />
                                </linearGradient>
                              </defs>
                              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                              <YAxis hide domain={['dataMin - 150', 'dataMax + 100']} />
                              <Tooltip
                                formatter={(val) => [`${val ?? 0} متر`, 'الارتفاع']}
                              />
                              <Area
                                type="monotone"
                                dataKey="elevation"
                                stroke="#10B981"
                                strokeWidth={2.5}
                                fill="url(#routeElevGrad)"
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: رادار المسح المكاني */}
              {sidebarTab === 'radar' && (
                <div className="space-y-3.5">
                  <div>
                    <h4 className="font-display text-sm font-extrabold">
                      رادار المسح المكاني وتقدير المتر
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      انقر في أي مكان على الخريطة بعد تفعيل «مسح أي نقطة» أو امسح محيط العقار الحالي فوراً.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>نطاق قطر المسح</span>
                      <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {scanRadiusKm} كم
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={20}
                      step={1}
                      value={scanRadiusKm}
                      onChange={(e) => setScanRadiusKm(Number(e.target.value))}
                      className="w-full cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleQuickCityScan}
                      className="rounded-full bg-[#0A8746] hover:bg-[#08703A] px-3 py-2.5 text-xs font-extrabold text-white shadow-sm hover:brightness-105 transition-all cursor-pointer"
                    >
                      مسح حول {focusedProperty?.cityName ?? 'أبها'} الآن
                    </button>
                    <button
                      type="button"
                      onClick={() => setScanModeActive((v) => !v)}
                      className={`rounded-full border px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                        scanModeActive
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : 'border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100'
                      }`}
                    >
                      {scanModeActive ? '✓ النقر الحر مفعل' : 'تفعيل النقر الحر'}
                    </button>
                  </div>

                  {scanResult ? (
                    <div className="space-y-3 pt-1">
                      <div
                        className={`rounded-2xl border p-3.5 space-y-2 ${
                          darkMode ? 'border-emerald-800/70 bg-emerald-950/50' : 'border-emerald-200/80 bg-emerald-50/60'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-emerald-800 dark:text-emerald-300">
                            أقرب نطاق: {scanResult.nearestCityName}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {scanResult.lat.toFixed(3)}, {scanResult.lng.toFixed(3)}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-xl bg-white/95 dark:bg-[#071813] p-2">
                            <span className="text-[10px] text-slate-500 block">سعر المتر التقديري</span>
                            <span className="font-display text-sm font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                              {scanResult.estimatedPricePerSqm.toLocaleString('en-US')}
                            </span>
                          </div>
                          <div className="rounded-xl bg-white/95 dark:bg-[#071813] p-2">
                            <span className="text-[10px] text-slate-500 block">الارتفاع</span>
                            <span className="font-display text-sm font-black text-teal-600 dark:text-teal-400 tabular-nums">
                              {scanResult.estimatedElevationM} م
                            </span>
                          </div>
                          <div className="rounded-xl bg-white/95 dark:bg-[#071813] p-2">
                            <span className="text-[10px] text-slate-500 block">الصيف</span>
                            <span className="font-display text-sm font-black text-green-600 dark:text-green-400 tabular-nums">
                              {scanResult.estimatedSummerTempC}°م
                            </span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <span className="text-xs font-extrabold block mb-1.5">
                          العقارات ضمن نطاق {scanResult.radiusKm} كم ({scanResult.nearbyProperties.length})
                        </span>
                        {scanResult.nearbyProperties.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            لا توجد عقارات ضمن هذا القطر، وسّع نطاق المسح لـ 15–20 كم.
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {scanResult.nearbyProperties.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  onFocusProperty(p.id);
                                  mapRef.current?.flyTo([p.lat, p.lng], 13, { duration: 0.7 });
                                }}
                                className={`flex w-full items-center justify-between rounded-2xl border p-2.5 text-right text-xs transition-colors cursor-pointer ${
                                  darkMode
                                    ? 'border-emerald-900/60 bg-emerald-950/40 hover:border-emerald-500/40'
                                    : 'border-emerald-100 bg-white hover:bg-emerald-50/50'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-bold truncate">{p.title}</div>
                                  <div className="text-[11px] text-slate-500">
                                    يبعد {p.distanceKm} كم · {formatShortPrice(p.price)}
                                  </div>
                                </div>
                                <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                                  {p.expectedRoiPct}%
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-emerald-300/80 dark:border-emerald-800 p-5 text-center text-xs text-slate-500">
                      اضغط «مسح حول {focusedProperty?.cityName ?? 'أبها'} الآن» أو انقر على أي نقطة في الخريطة لعرض التقدير المكاني.
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: العقارات الظاهرة */}
              {sidebarTab === 'properties' && (
                <div className="space-y-2">
                  {properties.map((prop) => {
                    const isActive = prop.id === focusedProperty?.id;
                    const inCompare = compareIds.includes(prop.id);
                    return (
                      <div
                        key={prop.id}
                        onClick={() => onOpenDetail(prop)}
                        title="اضغط لفتح صفحة العقار"
                        className={`flex items-center justify-between gap-2 rounded-2xl border p-3 transition-all cursor-pointer ${
                          isActive
                            ? 'border-[#0A8746] bg-[#EBF7F0]/80 dark:bg-emerald-950/60'
                            : darkMode
                              ? 'border-emerald-900/60 bg-emerald-950/30 hover:border-emerald-800'
                              : 'border-[#E5EFEA] bg-white hover:border-[#0A8746]/50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0A8746] dark:text-emerald-400">
                            <span>{prop.cityName}</span>
                            <span>·</span>
                            <span className="text-slate-400">{prop.type}</span>
                          </div>
                          <div className="truncate font-display text-xs font-extrabold mt-0.5">
                            {prop.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 tabular-nums">
                            <span className="font-extrabold text-[#0F172A] dark:text-white">
                              {formatShortPrice(prop.price)}
                            </span>
                            <span>·</span>
                            <span className="text-[#0A8746] dark:text-emerald-400 font-bold">
                              عائد {prop.expectedRoiPct}%
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onFocusProperty(prop.id);
                              mapRef.current?.flyTo([prop.lat, prop.lng], 13, { duration: 0.8 });
                            }}
                            title="تحديد على الخريطة"
                            className="rounded-full border border-[#E5EFEA] bg-white p-2 text-[#0A8746] hover:bg-[#EBF7F0] dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 cursor-pointer transition-colors"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleCompare(prop.id);
                            }}
                            title="إضافة للمقارنة"
                            className={`rounded-full border p-2 text-[10px] font-bold cursor-pointer transition-colors ${
                              inCompare
                                ? 'border-[#0A8746] bg-[#0A8746] text-white'
                                : 'border-[#E5EFEA] bg-white text-slate-600 hover:bg-[#EBF7F0] dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                            }`}
                          >
                            {inCompare ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <GitCompareArrows className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
