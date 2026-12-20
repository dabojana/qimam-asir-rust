import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapPin,
  Radar,
  Route as RouteIcon,
  RotateCcw,
  Layers,
  Mountain,
  Navigation,
  Building2,
  ArrowLeft,
  Star,
  Clock,
  TrendingUp,
  Check,
  CheckCircle2,
  GitCompareArrows,
  Compass,
  Maximize2,
  Minimize2,
  Sun,
  Tag,
  CloudSun,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Flame,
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
  MOJ_MONTHLY_TRENDS,
  MOUNTAIN_LANDMARKS,
  NEARBY_POIS,
  POI_CATEGORIES,
  PoiCategory,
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
import { AsirHeroContent } from './AsirHeroBanner';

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

type LayerMetric = 'prices' | 'deals' | 'weather' | 'elevation';
type BaseMapStyle = 'dark' | 'terrain' | 'satellite' | 'roadmap';
type SidebarTab = 'scope' | 'route' | 'radar' | 'properties';
type MapLayoutMode = 'bento' | 'expanded';
type BubbleWeatherMode = 'live' | 'summer' | 'winter';

const TILE_LAYERS: Record<BaseMapStyle, { url: string; attribution: string }> = {
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri Topographic GIS · Qimam Asir Dark',
  },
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
  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>('dark');
  const [scanModeActive, setScanModeActive] = useState(false);
  const [showCorridor, setShowCorridor] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('scope');
  const [workbenchOpen, setWorkbenchOpen] = useState(false);
  const [mapLayout, setMapLayout] = useState<MapLayoutMode>('bento');
  const [bubbleWeatherMode, setBubbleWeatherMode] = useState<BubbleWeatherMode>('live');
  const [currentZoom, setCurrentZoom] = useState<number>(8.5);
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

  const focusedIdx = useMemo(() => {
    if (!focusedProperty) return 0;
    const idx = properties.findIndex((p) => p.id === focusedProperty.id);
    return idx >= 0 ? idx : 0;
  }, [properties, focusedProperty]);

  const activeZone: DistrictZone = useMemo(
    () => DISTRICT_ZONES.find((z) => z.id === activeZoneId) ?? DISTRICT_ZONES[0],
    [activeZoneId]
  );

  const activeCityInfo = useMemo(() => {
    if (selectedCity !== 'all') {
      return ASIR_CITIES.find((c) => c.id === selectedCity) ?? ASIR_CITIES[1];
    }
    if (focusedProperty) {
      return ASIR_CITIES.find((c) => c.id === focusedProperty.cityId) ?? ASIR_CITIES[1];
    }
    return ASIR_CITIES[1];
  }, [selectedCity, focusedProperty]);

  const activeWeather = useMemo(() => {
    const cid = selectedCity !== 'all' ? selectedCity : focusedProperty?.cityId ?? 'abha';
    return weatherByCity[cid] ?? weatherByCity['abha'];
  }, [selectedCity, focusedProperty, weatherByCity]);

  const activeSeasons = useMemo(() => {
    if (focusedProperty) return getPropertySeasonRanges(focusedProperty);
    return {
      summerRange: '14° – 25°C',
      winterRange: '-2° – 15°C',
      summerCompact: '14°–25°',
      winterCompact: '-2°–15°',
      note: 'مناخ جبلي معتدل',
    };
  }, [focusedProperty]);

  // Sparkline series for the top-right KPI card ("مؤشر الأسعار والصفقات")
  const sparklineData = useMemo(() => {
    const keyMap: Record<Exclude<CityId, 'all'>, keyof (typeof MOJ_MONTHLY_TRENDS)[0]> = {
      abha: 'abha',
      namas: 'namas',
      'rijal-almaa': 'rijal',
      tanomah: 'tanomah',
      balasmar: 'balasmar',
      balahmar: 'balahmar',
    };

    return MOJ_MONTHLY_TRENDS.map((row) => {
      if (selectedCity !== 'all') {
        const k = keyMap[selectedCity];
        return { month: row.month, value: Number(row[k]) };
      }
      const avg = Math.round(
        (row.abha + row.namas + row.rijal + row.tanomah + row.balasmar + row.balahmar) / 6
      );
      return { month: row.month, value: avg };
    });
  }, [selectedCity]);

  const kpiGrowthPct = useMemo(() => {
    if (selectedCity !== 'all') {
      const city = ASIR_CITIES.find((c) => c.id === selectedCity);
      if (city) return city.qoqGrowthPct;
    }
    return 13.4;
  }, [selectedCity]);

  const kpiAvgSqm = useMemo(() => {
    if (selectedCity !== 'all') {
      const city = ASIR_CITIES.find((c) => c.id === selectedCity);
      if (city) return city.avgPricePerSqm;
    }
    const avg = Math.round(
      ASIR_CITIES.reduce((sum, c) => sum + c.avgPricePerSqm, 0) / ASIR_CITIES.length
    );
    return avg;
  }, [selectedCity]);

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
      center: [18.63, 42.34],
      zoom: 8.5,
      zoomSnap: 0.25,
      zoomControl: false,
    });

    tileLayerRef.current = L.tileLayer(TILE_LAYERS.dark.url, {
      attribution: TILE_LAYERS.dark.attribution,
      maxZoom: 18,
    }).addTo(map);

    heatmapLayerRef.current = L.layerGroup().addTo(map);
    corridorLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    scanLayerRef.current = L.layerGroup().addTo(map);
    poiLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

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

  // 2b. Re-measure Leaflet map smoothly when expanding/restoring
  useEffect(() => {
    const t = setTimeout(() => {
      mapRef.current?.invalidateSize();
    }, 220);
    return () => clearTimeout(t);
  }, [mapLayout]);

  // 2c. Fly map gently when city selection changes from Hero Search or Dropdown
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (selectedCity === 'all') {
      map.flyTo([18.63, 42.34], 8.5, { duration: 0.85 });
      return;
    }
    const found = ASIR_CITIES.find((c) => c.id === selectedCity);
    if (found) {
      map.flyTo([found.lat, found.lng], 11.5, { duration: 0.85 });
      const cityZone = DISTRICT_ZONES.find((z) => z.cityId === selectedCity);
      if (cityZone) setActiveZoneId(cityZone.id);
    }
  }, [selectedCity]);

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
      setWorkbenchOpen(true);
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

    // Gentle overview decluttering offsets (only when zoomed out < 10.5 so nearby city pins never overlap!)
    const overviewOffsets: Record<string, [number, number]> = {
      'prop-namas-palace': [0.06, -0.14],
      'prop-namas-fog-land': [-0.02, 0.2],
      'prop-tanomah-farm': [0.04, -0.22],
      'prop-tanomah-eco-resort': [-0.02, 0.24],
      'prop-balasmar-juniper': [0.01, -0.15],
      'prop-balahmar-boulevard': [0.01, 0.21],
      'prop-abha-oasis': [0.14, 0.2],
      'prop-abha-soudah-chalet': [0.02, 0.04],
      'prop-abha-manhal-land': [-0.06, 0.3],
      'prop-rijal-lodge': [0.04, -0.24],
    };

    properties.forEach((prop) => {
      const isActive = prop.id === focusedProperty?.id;
      const pricePerSqm = Math.round(prop.price / prop.areaSqm);
      const dotColor =
        pricePerSqm >= 4300 ? '#F43F5E' : pricePerSqm >= 3200 ? '#C8A262' : '#10B981';

      const cityW = weatherByCity[prop.cityId];
      const seasons = getPropertySeasonRanges(prop);

      const pillLabel =
        layerMetric === 'elevation'
          ? `${prop.elevationM.toLocaleString('en-US')}م`
          : layerMetric === 'weather'
            ? cityW
              ? `${cityW.weatherEmoji} ${Math.round(cityW.temperatureC)}°م`
              : `${prop.summerTempC}°م`
            : layerMetric === 'deals'
              ? `${prop.expectedRoiPct}% عائد`
              : formatShortPrice(prop.price);

      let weatherChipHtml = '';
      if (layerMetric !== 'weather') {
        if (bubbleWeatherMode === 'summer') {
          weatherChipHtml = `<span class="asir-pin-weather-chip is-summer tabular-nums" dir="ltr" title="الصيف في ${prop.cityName}: ${seasons.summerRange}">☀️ ${seasons.summerCompact}</span>`;
        } else if (bubbleWeatherMode === 'winter') {
          weatherChipHtml = `<span class="asir-pin-weather-chip is-winter tabular-nums" dir="ltr" title="الشتاء في ${prop.cityName}: ${seasons.winterRange}">❄️ ${seasons.winterCompact}</span>`;
        } else if (cityW) {
          weatherChipHtml = `<span class="asir-pin-weather-chip tabular-nums" title="طقس ${cityW.cityName} الآن: ${cityW.temperatureC}°م · ضباب ${cityW.fogIndexPct}% · نقاء الهواء AQI ${cityW.europeanAqi}">${cityW.weatherEmoji} ${Math.round(cityW.temperatureC)}°</span>`;
        }
      }

      const [dLat, dLng] =
        currentZoom < 10.5 && selectedCity === 'all'
          ? overviewOffsets[prop.id] ?? [0, 0]
          : [0, 0];

      const icon = L.divIcon({
        className: 'custom-asir-marker',
        html: `<div class="asir-marker-wrap">
          <div class="asir-price-pill ${isActive ? 'is-active' : ''}">
            <span class="tier-dot" style="background:${dotColor}"></span>
            <span class="tabular-nums">${pillLabel}</span>
            ${weatherChipHtml}
          </div>
        </div>`,
        iconSize: [weatherChipHtml ? 132 : 94, 30],
        iconAnchor: [weatherChipHtml ? 66 : 47, 15],
      });

      const marker = L.marker([prop.lat + dLat, prop.lng + dLng], {
        icon,
        zIndexOffset: isActive ? 500 : 100,
      });

      const mojDelta = getMojDeltaPct(prop);
      const isCompared = compareIds.includes(prop.id);

      const popupEl = document.createElement('div');
      popupEl.dir = 'rtl';
      popupEl.className = 'bg-white text-[#0F241B] overflow-hidden';
      popupEl.innerHTML = `
        <div class="relative h-32 w-full bg-[#0A3C29] overflow-hidden">
          ${
            prop.image
              ? `<img src="${prop.image}" alt="${prop.title}" class="h-full w-full object-cover" />`
              : `<div class="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0A3C29] to-[#0E5E3E] text-white p-3">
                  <span class="text-[11px] font-bold tracking-wider text-[#F0D59E]">${prop.surveyCode ?? 'مخطط معتمد'}</span>
                  <span class="text-sm font-extrabold mt-1">مخطط مساحي معتمد</span>
                </div>`
          }
          <div class="absolute inset-0 bg-gradient-to-t from-[#07291C]/85 via-transparent to-transparent"></div>
          <span class="absolute bottom-2 right-2 rounded-full bg-white/95 border border-[#C6E8D5] backdrop-blur px-2.5 py-0.5 text-[11px] font-extrabold text-[#0A7A49] shadow-sm">
            ${prop.cityName} · ارتفاع ${prop.elevationM.toLocaleString('en-US')}م
          </span>
          ${
            cityW
              ? `<span class="absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#C6E8D5] backdrop-blur-md px-2.5 py-1 text-[10px] font-extrabold text-[#0A7A49] tabular-nums shadow-sm">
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
            <h4 class="font-display text-sm font-extrabold text-[#0F241B] leading-snug">${prop.title}</h4>
            <p class="text-xs text-slate-500 mt-0.5">${prop.district}</p>
          </div>
          <div class="flex items-baseline justify-between border-t border-emerald-100 pt-2">
            <span class="font-display text-base font-black text-[#0A7A49] tabular-nums">${formatSAR(prop.price)}</span>
            <span class="text-xs font-semibold text-slate-500 tabular-nums">${prop.areaSqm.toLocaleString('en-US')} م²</span>
          </div>
          <div class="flex items-center justify-between text-xs">
            <span class="text-slate-500">مؤشر العدل:</span>
            <span class="font-bold ${mojDelta <= 0 ? 'text-emerald-600' : 'text-amber-700'}">
              ${mojDelta <= 0 ? `أقل من المتوسط بـ ${Math.abs(mojDelta)}%` : `أعلى من المتوسط بـ ${mojDelta}%`}
            </span>
          </div>
          <div class="grid grid-cols-2 gap-1.5 text-[10px] font-extrabold tabular-nums">
            <span class="rounded-lg bg-[#EBF7F0] text-[#0A7A49] px-2 py-1 text-center" dir="ltr">☀️ ${seasons.summerRange}</span>
            <span class="rounded-lg bg-[#EFF6FF] text-[#1D4ED8] px-2 py-1 text-center" dir="ltr">❄️ ${seasons.winterRange}</span>
          </div>
          <div class="grid grid-cols-5 gap-1.5 pt-1">
            <button data-action="detail" class="col-span-2 rounded-full bg-[#0A7A49] hover:bg-[#08633B] text-white text-xs font-bold py-2 cursor-pointer transition-colors">صفحة العقار</button>
            <button data-action="route" class="col-span-2 rounded-full bg-[#EBF7F0] hover:bg-emerald-200 text-[#0A5B39] text-xs font-bold py-2 cursor-pointer transition-colors">المسار</button>
            <button data-action="compare" title="إضافة للمقارنة" class="col-span-1 rounded-full border ${
              isCompared
                ? 'border-[#0A7A49] bg-[#0A7A49] text-white'
                : 'border-emerald-200 bg-white text-slate-600 hover:bg-emerald-50'
            } text-xs font-bold py-2 cursor-pointer">${isCompared ? '✓' : '+'}</button>
          </div>
          ${
            prop.cityId === 'abha'
              ? `<div class="pt-1 border-t border-emerald-100 flex items-center justify-between gap-2 text-[10px] font-bold">
                  <span class="text-[#0A7A49]">🌲 حدائق · 🏨 فنادق · 🛍️ خدمات</span>
                  <a href="https://umaps.momah.gov.sa/" target="_blank" rel="noopener noreferrer" class="text-[#0A7A49] hover:underline">خريطة UMaps ↗</a>
                </div>`
              : ''
          }
        </div>
      `;

      popupEl.querySelector('[data-action="detail"]')?.addEventListener('click', () => {
        onOpenDetail(prop);
      });
      popupEl.querySelector('[data-action="route"]')?.addEventListener('click', () => {
        onFocusProperty(prop.id);
        setSidebarTab('route');
        setWorkbenchOpen(true);
      });
      popupEl.querySelector('[data-action="compare"]')?.addEventListener('click', () => {
        onToggleCompare(prop.id);
      });

      marker.bindPopup(popupEl, {
        maxWidth: 300,
        closeButton: true,
        autoPanPaddingTopLeft: L.point(24, 90),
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
  }, [
    properties,
    focusedProperty,
    layerMetric,
    compareIds,
    weatherByCity,
    bubbleWeatherMode,
    currentZoom,
    selectedCity,
    onFocusProperty,
    onOpenDetail,
    onToggleCompare,
  ]);

  // 5. Render Luminous Emerald Radial Heatmap Circles Layer (matches Dark GIS Glow!)
  useEffect(() => {
    const group = heatmapLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showHeatmap) return;

    const isDarkTiles = baseStyle === 'dark';

    DISTRICT_ZONES.forEach((zone) => {
      let outerColor = '#10B981';
      let innerColor = '#34D399';
      let radius = 9500;

      if (layerMetric === 'prices') {
        if (isDarkTiles) {
          outerColor = zone.avgPricePerSqm >= 4500 ? '#10B981' : zone.avgPricePerSqm >= 3600 ? '#059669' : '#14B8A6';
          innerColor = zone.avgPricePerSqm >= 4500 ? '#6EE7B7' : '#34D399';
        } else {
          outerColor =
            zone.avgPricePerSqm >= 4500
              ? '#F43F5E'
              : zone.avgPricePerSqm >= 3600
                ? '#F59E0B'
                : '#10B981';
          innerColor = outerColor;
        }
        radius = 8500 + (zone.avgPricePerSqm / 5000) * 6500;
      } else if (layerMetric === 'deals') {
        outerColor = '#10B981';
        innerColor = '#A7F3D0';
        radius = 7000 + zone.deals30d * 55;
      } else if (layerMetric === 'weather') {
        outerColor = '#38BDF8';
        innerColor = '#7DD3FC';
        radius = 9000 + (zone.elevationM - 1500) * 3.5;
      } else {
        outerColor = '#C8A262';
        innerColor = '#F3DCAB';
        radius = 8500 + (zone.elevationM - 1500) * 4;
      }

      // Outer atmospheric emerald glow ring
      L.circle([zone.lat, zone.lng], {
        radius: radius * 1.45,
        color: outerColor,
        weight: 0.8,
        opacity: isDarkTiles ? 0.35 : 0.3,
        fillColor: outerColor,
        fillOpacity: isDarkTiles ? 0.14 : 0.12,
      })
        .on('click', () => {
          setActiveZoneId(zone.id);
          setSidebarTab('scope');
          setWorkbenchOpen(true);
        })
        .addTo(group);

      // Luminous inner thermal core
      L.circle([zone.lat, zone.lng], {
        radius: radius * 0.72,
        color: innerColor,
        weight: 1.2,
        opacity: isDarkTiles ? 0.55 : 0.45,
        fillColor: innerColor,
        fillOpacity: isDarkTiles ? 0.28 : 0.2,
      })
        .on('click', () => {
          setActiveZoneId(zone.id);
          setSidebarTab('scope');
          setWorkbenchOpen(true);
        })
        .addTo(group);
    });
  }, [showHeatmap, layerMetric, baseStyle]);

  // 6. Render Sarawat Corridor Polyline
  useEffect(() => {
    const group = corridorLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showCorridor) return;

    const coords = getSarawatCorridorCoords();
    L.polyline(coords, {
      color: '#34D399',
      weight: 4,
      opacity: 0.92,
      dashArray: '10 8',
    }).addTo(group);

    ASIR_CITIES.forEach((city) => {
      L.circleMarker([city.lat, city.lng], {
        radius: 6.5,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor: '#10B981',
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
      color: '#34D399',
      weight: 5,
      opacity: 0.95,
    }).addTo(group);

    const endCoord = computedRoute.coordinates[computedRoute.coordinates.length - 1];
    L.circleMarker(endCoord, {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#0A8746',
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
      color: '#34D399',
      weight: 2.2,
      dashArray: '6 6',
      fillColor: '#10B981',
      fillOpacity: 0.2,
    }).addTo(group);

    L.circleMarker([scanResult.lat, scanResult.lng], {
      radius: 7,
      color: '#FFFFFF',
      weight: 2.5,
      fillColor: '#34D399',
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

  const handleResetMap = () => {
    onSelectCity('all');
    onSelectType('all');
    setScanModeActive(false);
    setScanResult(null);
    setComputedRoute(null);
    setActivePoiCategory(null);
    setShowCorridor(false);
    setLayerMetric('prices');
    setBubbleWeatherMode('live');
    mapRef.current?.flyTo([18.63, 42.34], 8.5, { duration: 0.8 });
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

  const cycleFocusedProperty = (delta: number) => {
    if (properties.length <= 1) return;
    const nextIdx = (focusedIdx + delta + properties.length) % properties.length;
    const nextProp = properties[nextIdx];
    onFocusProperty(nextProp.id);
    mapRef.current?.flyTo([nextProp.lat, nextProp.lng], 11.5, { duration: 0.75 });
  };

  const openWorkbenchTab = (tab: SidebarTab) => {
    if (workbenchOpen && sidebarTab === tab) {
      setWorkbenchOpen(false);
    } else {
      setSidebarTab(tab);
      setWorkbenchOpen(true);
    }
  };

  const surfaceCard = darkMode
    ? 'bg-[#0B221B] border-emerald-900/75 text-emerald-50'
    : 'bg-white/96 border-[#DCEAE1] text-[#0F241B]';

  return (
    <section className="relative -mt-[74px] overflow-x-clip">
      {/* ========================================================================
          UNIFIED GOLDEN-HOUR ASIR PANORAMA + DEEP FOREST VIGNETTE BACKDROP
         ======================================================================== */}
      <div className="relative bg-[#0A3C29]">
        {/* Full-bleed golden-hour terraced Asir mountain photograph */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[690px] sm:h-[720px] lg:h-[750px] overflow-hidden">
          <img
            src="/images/hero_asir_luxury.jpg?v=1"
            alt="مدرجات جبال عسير والقرى الحجرية التراثية والفلل الجبلية الحديثة"
            className="h-full w-full object-cover object-[center_42%]"
          />
          {/* Top atmospheric depth veil for ultra-crisp white & gold typography */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#082B1E]/38 via-[#082B1E]/18 via-40% to-[#0A3C29]" />
          {/* Gentle center radial contrast cushion behind headline */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 56% 36% at 50% 34%, rgba(7, 36, 25, 0.42) 0%, transparent 72%)',
            }}
          />
        </div>

        {/* 1. Centered Hero Headline, Floating AI Command Bar & Category Chips */}
        <AsirHeroContent
          selectedCity={selectedCity}
          onSelectCity={onSelectCity}
          selectedType={selectedType}
          onSelectType={onSelectType}
          filteredCount={properties.length}
          onFocusProperty={onFocusProperty}
          onOpenProperty={onOpenDetail}
          onOpenAdvisor={onOpenAdvisor}
          onJumpToMap={() => {
            const el = document.getElementById('spatial-map');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
          darkMode={darkMode}
        />

        {/* 2. Architectural Frosted-Mint Tray framing the Asymmetric Bento Dashboard */}
        <div id="spatial-map" className="relative z-20 pt-2">
          {/* Rounded Light-Mint Tray rising behind the lower 65% of the Bento cards — exact match to mockup! */}
          <div
            className={`pointer-events-none absolute inset-x-3 sm:inset-x-8 lg:inset-x-12 bottom-0 top-[150px] sm:top-[175px] mx-auto max-w-[1320px] rounded-t-[34px] shadow-[0_-18px_50px_-14px_rgba(4,24,16,0.35)] ${
              darkMode
                ? 'bg-[#061510] border-t border-x border-emerald-900/70'
                : 'bg-[#F1F6F3] border-t border-x border-white/85'
            }`}
            aria-hidden="true"
          />

          {/* Bottom full-width seamless merge into page background */}
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-16 ${
              darkMode ? 'bg-[#061510]' : 'bg-[#F1F6F3]'
            }`}
            aria-hidden="true"
          />

          {/* Asymmetric Bento Grid Container */}
          <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6 pb-8">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
              {/* ================================================================
                  RIGHT STACKED MODULES (lg:col-span-5, order-1 in RTL)
                 ================================================================ */}
              {mapLayout !== 'expanded' && (
                <div className="flex flex-col gap-4 lg:col-span-5 lg:order-1">
                  {/* TOP CARD: Market Intelligence KPI («مؤشر الأسعار والصفقات») */}
                  <div
                    className={`asir-card border p-5 backdrop-blur-xl transition-all ${surfaceCard}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base sm:text-[17px] font-black leading-tight">
                          مؤشر الأسعار والصفقات
                        </h2>
                        <span
                          className={`text-[11px] font-bold block mt-0.5 ${
                            darkMode ? 'text-emerald-300/75' : 'text-[#5B7066]'
                          }`}
                        >
                          {selectedCity === 'all' ? 'متوسط منطقة عسير' : activeCityInfo.name} · مؤشر العدل الحي
                        </span>
                      </div>

                      {/* Segmented Tabs: الآن | الصيف | الشتاء */}
                      <div
                        className={`inline-flex items-center rounded-xl p-1 text-[11px] font-extrabold ${
                          darkMode ? 'bg-[#071913]' : 'bg-[#EAF2ED]'
                        }`}
                      >
                        {(
                          [
                            { id: 'live', label: 'الآن' },
                            { id: 'summer', label: 'الصيف' },
                            { id: 'winter', label: 'الشتاء' },
                          ] as const
                        ).map((tab) => {
                          const active = bubbleWeatherMode === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setBubbleWeatherMode(tab.id)}
                              className={`rounded-lg px-2.5 py-1 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A8746] ${
                                active
                                  ? darkMode
                                    ? 'bg-[#0A8746] text-white shadow-xs'
                                    : 'bg-white text-[#0A5B39] shadow-xs'
                                  : darkMode
                                    ? 'text-emerald-200/70 hover:text-white'
                                    : 'text-[#5B7066] hover:text-[#0A5B39]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* KPI Figure + Smooth Emerald Sparkline Area Chart */}
                    <div className="mt-4 grid grid-cols-12 items-end gap-2">
                      <div className="col-span-5 text-right space-y-1">
                        <div
                          dir="ltr"
                          className="inline-block font-display text-3xl sm:text-[34px] font-black tracking-tight text-[#0A7A49] dark:text-emerald-300 tabular-nums leading-none"
                        >
                          +{kpiGrowthPct}%
                        </div>
                        <div
                          className={`text-xs font-bold ${
                            darkMode ? 'text-emerald-200/75' : 'text-[#4E695C]'
                          }`}
                        >
                          نمو الصفقات
                        </div>

                        {bubbleWeatherMode === 'summer' ? (
                          <div
                            dir="ltr"
                            className="inline-flex items-center gap-1 rounded-full bg-[#EBF7F0] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#0A7A49] dark:bg-emerald-950 dark:text-emerald-300 tabular-nums"
                          >
                            ☀️ {activeSeasons.summerRange}
                          </div>
                        ) : bubbleWeatherMode === 'winter' ? (
                          <div
                            dir="ltr"
                            className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#1D4ED8] dark:bg-sky-950 dark:text-sky-300 tabular-nums"
                          >
                            ❄️ {activeSeasons.winterRange}
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 rounded-full bg-[#F7EFE0] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#8A6427] dark:bg-amber-950/50 dark:text-[#DFBC7B] tabular-nums">
                            {kpiAvgSqm.toLocaleString('en-US')} ر.س/م²
                          </div>
                        )}
                      </div>

                      <div className="col-span-7 h-[86px]" dir="ltr">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={sparklineData}
                            margin={{ top: 8, right: 6, left: 4, bottom: 2 }}
                          >
                            <defs>
                              <linearGradient id="bentoSparkGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#0E9F5D" stopOpacity={0.34} />
                                <stop offset="100%" stopColor="#0E9F5D" stopOpacity={0.01} />
                              </linearGradient>
                            </defs>
                            <YAxis hide domain={['dataMin - 120', 'dataMax + 80']} />
                            <Tooltip
                              contentStyle={{
                                borderRadius: '12px',
                                border: '1px solid #D7E9DF',
                                fontSize: '11px',
                                fontWeight: 700,
                                direction: 'rtl',
                              }}
                              formatter={(v) => [`${Number(v ?? 0).toLocaleString('en-US')} ر.س/م²`, 'متوسط المتر']}
                            />
                            <Area
                              type="monotone"
                              dataKey="value"
                              stroke="#0A8746"
                              strokeWidth={2.8}
                              fill="url(#bentoSparkGrad)"
                              dot={(dotProps) => {
                                if (dotProps.index !== sparklineData.length - 1) return <g key={dotProps.index} />;
                                return (
                                  <circle
                                    key={dotProps.index}
                                    cx={dotProps.cx}
                                    cy={dotProps.cy}
                                    r={4.5}
                                    fill="#0A8746"
                                    stroke="#FFFFFF"
                                    strokeWidth={2.5}
                                  />
                                );
                              }}
                              activeDot={{ r: 5, fill: '#0A8746', stroke: '#fff', strokeWidth: 2 }}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* BOTTOM CARD: Featured Luxury Property Card (Opens dedicated #/property/:id page!) */}
                  {focusedProperty && (
                    <div
                      onClick={() => onOpenDetail(focusedProperty)}
                      title="اضغط لفتح صفحة العقار الكاملة"
                      className={`asir-card asir-card-hover flex-1 border p-4 backdrop-blur-xl cursor-pointer group flex flex-col justify-between ${surfaceCard}`}
                    >
                      <div className="flex items-center justify-between gap-3.5">
                        {/* Right Text Stack */}
                        <div className="min-w-0 flex-1 space-y-2 text-right">
                          {/* Badge Pair: Rich Deep Emerald + Brushed Champagne Gold (ZERO black!) */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center rounded-full bg-[#0B5D3B] px-2.5 py-0.5 text-[10.5px] font-extrabold text-white shadow-xs">
                              {focusedProperty.type}
                            </span>
                            <span className="inline-flex items-center rounded-full border border-[#DFC28C] bg-[#F7EFE0] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#8A6427] dark:border-[#C8A262]/40 dark:bg-amber-950/40 dark:text-[#F0D59E]">
                              {focusedProperty.badge ?? 'فرصة واعدة'}
                            </span>
                          </div>

                          {/* Bold Price */}
                          <div className="font-display text-xl sm:text-[23px] font-black tracking-tight tabular-nums leading-tight">
                            {focusedProperty.price.toLocaleString('en-US')}{' '}
                            <span className="text-sm font-extrabold text-[#0A7A49] dark:text-emerald-300">
                              ر.س
                            </span>
                          </div>

                          {/* City & District */}
                          <div
                            className={`flex items-center gap-1 text-xs font-bold ${
                              darkMode ? 'text-emerald-200/80' : 'text-[#4E695C]'
                            }`}
                          >
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0A8746]" />
                            <span className="truncate">
                              {focusedProperty.cityName}، {focusedProperty.district}
                            </span>
                          </div>

                          {/* Compact Specs */}
                          <div
                            className={`text-[11px] font-semibold tabular-nums truncate ${
                              darkMode ? 'text-emerald-100/65' : 'text-[#647A70]'
                            }`}
                          >
                            {focusedProperty.bedrooms ? `${focusedProperty.bedrooms} غرف • ` : ''}
                            {focusedProperty.areaSqm.toLocaleString('en-US')} م² • ارتفاع{' '}
                            {focusedProperty.elevationM.toLocaleString('en-US')}م
                          </div>
                        </div>

                        {/* Left Rounded Square Luxury Villa Thumbnail */}
                        <div className="relative h-[126px] w-[126px] sm:h-[138px] sm:w-[144px] shrink-0 overflow-hidden rounded-[18px] bg-[#0B3B28] shadow-md ring-1 ring-black/5">
                          {focusedProperty.image ? (
                            <img
                              src={focusedProperty.image}
                              alt={focusedProperty.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0A3C29] to-[#0E6442] p-2 text-center text-white">
                              <span className="text-[10px] font-bold text-[#F0D59E]">
                                {focusedProperty.surveyCode ?? 'مخطط معتمد'}
                              </span>
                              <span className="mt-1 font-display text-xs font-extrabold">
                                أرض استثمارية
                              </span>
                            </div>
                          )}
                          {weatherByCity[focusedProperty.cityId] && (
                            <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/94 px-2 py-0.5 text-[10px] font-extrabold text-[#0A5B39] shadow-sm backdrop-blur-md tabular-nums">
                              <span>{weatherByCity[focusedProperty.cityId].weatherEmoji}</span>
                              <span>{Math.round(weatherByCity[focusedProperty.cityId].temperatureC)}°</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Subtle Bottom Carousel + Dedicated Page CTA */}
                      <div
                        className={`mt-3 flex items-center justify-between gap-2 border-t pt-2.5 ${
                          darkMode ? 'border-emerald-900/60' : 'border-[#E6F0EA]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => cycleFocusedProperty(-1)}
                            title="العقار السابق"
                            className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                              darkMode
                                ? 'border-emerald-800 bg-emerald-950/60 text-emerald-200 hover:bg-[#0A8746] hover:text-white'
                                : 'border-[#DCEAE1] bg-[#F4FAF7] text-[#0A5B39] hover:bg-[#0A8746] hover:text-white'
                            }`}
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-[11px] font-extrabold text-[#5B7066] tabular-nums px-1">
                            {focusedIdx + 1} / {properties.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => cycleFocusedProperty(1)}
                            title="العقار التالي"
                            className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                              darkMode
                                ? 'border-emerald-800 bg-emerald-950/60 text-emerald-200 hover:bg-[#0A8746] hover:text-white'
                                : 'border-[#DCEAE1] bg-[#F4FAF7] text-[#0A5B39] hover:bg-[#0A8746] hover:text-white'
                            }`}
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0A7A49] dark:text-emerald-300 group-hover:translate-x-[-2px] transition-transform">
                          <span>عرض تفاصيل العقار</span>
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ================================================================
                  LEFT LARGE MODULE: Interactive Dark-Mode 3D Spatial GIS Map
                 ================================================================ */}
              <div
                className={`relative overflow-hidden rounded-[26px] border-[3px] shadow-[0_24px_56px_-16px_rgba(6,32,22,0.45)] lg:order-2 transition-all ${
                  baseStyle === 'dark' ? 'asir-dark-gis bg-[#18201D]' : 'asir-light-tiles bg-[#EDF5F1]'
                } ${
                  mapLayout === 'expanded'
                    ? 'lg:col-span-12 h-[600px] lg:h-[680px]'
                    : 'lg:col-span-7 h-[390px] sm:h-[410px] lg:h-full lg:min-h-[396px]'
                } ${darkMode ? 'border-emerald-800/80' : 'border-white/95'}`}
              >
                {/* Top-Left Frosted Expand Map Pill — Exact Match to Mockup! */}
                <div className="pointer-events-none absolute top-3.5 left-3.5 z-[400]">
                  <button
                    type="button"
                    onClick={() =>
                      setMapLayout((prev) => (prev === 'expanded' ? 'bento' : 'expanded'))
                    }
                    className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-white/90 bg-white/94 px-3.5 py-1.5 text-xs font-extrabold text-[#0F241B] shadow-[0_8px_22px_-6px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-all hover:bg-[#EBF7F0] hover:text-[#0A7A49] cursor-pointer"
                  >
                    {mapLayout === 'expanded' ? (
                      <>
                        <Minimize2 className="h-3.5 w-3.5 text-[#0A7A49]" />
                        <span>إعادة الوضع المتوازن</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-3.5 w-3.5 text-[#0A7A49]" />
                        <span>توسيع الخريطة</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Top-Right Compact Base Map Style Switcher */}
                <div className="pointer-events-none absolute top-3.5 right-3.5 z-[400] flex items-center gap-1.5">
                  <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-xl border border-white/80 bg-white/92 p-1 shadow-[0_8px_22px_-6px_rgba(0,0,0,0.32)] backdrop-blur-xl">
                    {(
                      [
                        { id: 'dark', label: 'GIS داكن' },
                        { id: 'terrain', label: 'تضاريس' },
                        { id: 'satellite', label: 'قمر' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setBaseStyle(s.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-all cursor-pointer ${
                          baseStyle === s.id
                            ? 'bg-[#0A7A49] text-white shadow-xs'
                            : 'text-[#334E42] hover:bg-[#EBF7F0]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Active Free-Click Spatial Scan Banner */}
                {scanModeActive && (
                  <div className="pointer-events-none absolute inset-x-4 top-16 z-[400] flex justify-center">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-gradient-to-l from-[#0A6E43] to-[#10B981] px-4 py-1.5 text-xs font-extrabold text-white shadow-lg">
                      <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                      <span>وضع المسح المكاني نشط — انقر على أي نقطة في الخريطة</span>
                    </div>
                  </div>
                )}

                {/* Live Leaflet Interactive Map */}
                <div
                  ref={mapContainerRef}
                  className={`h-full w-full ${scanModeActive ? 'cursor-crosshair' : ''}`}
                />

                {/* Bottom-Left Vertical Frosted White Layers Card — Exact Match to Mockup! */}
                <div className="pointer-events-none absolute bottom-3.5 left-3.5 z-[400]">
                  <div className="pointer-events-auto flex flex-col gap-0.5 rounded-2xl border border-white/85 bg-white/94 p-1.5 shadow-[0_14px_34px_-8px_rgba(0,0,0,0.4)] backdrop-blur-xl min-w-[126px]">
                    {(
                      [
                        { id: 'prices', label: 'الأسعار', icon: Tag },
                        { id: 'deals', label: 'صفقات العدل', icon: CheckCircle2 },
                        { id: 'weather', label: 'الطقس', icon: Sun },
                        { id: 'elevation', label: 'الارتفاع', icon: Mountain },
                      ] as const
                    ).map((layer) => {
                      const Icon = layer.icon;
                      const active = layerMetric === layer.id;
                      return (
                        <button
                          key={layer.id}
                          type="button"
                          onClick={() => setLayerMetric(layer.id)}
                          className={`flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-extrabold transition-all cursor-pointer ${
                            active
                              ? 'bg-[#E5F5EC] text-[#0A6E43] shadow-2xs'
                              : 'text-[#334E42] hover:bg-[#F2F8F4]'
                          }`}
                        >
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 ${
                              active ? 'text-[#0A7A49]' : 'text-[#5B7066]'
                            }`}
                          />
                          <span className="flex-1 text-right">{layer.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom-Right Frosted Live Weather & AQI Widget — Exact Match to Mockup! */}
                <div className="pointer-events-none absolute bottom-3.5 right-3.5 z-[400]">
                  <div className="pointer-events-auto rounded-2xl border border-white/85 bg-white/94 px-3.5 py-2.5 text-right shadow-[0_14px_34px_-8px_rgba(0,0,0,0.4)] backdrop-blur-xl">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#10B981] animate-pulse" />
                        <span className="font-display text-xs font-black text-[#0F241B]">
                          {activeWeather?.cityName ?? activeCityInfo.name}
                        </span>
                      </div>
                      <CloudSun className="h-4 w-4 text-[#0A7A49]" />
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] font-extrabold text-[#3A5448] tabular-nums">
                      <span>
                        {activeWeather ? `${Math.round(activeWeather.temperatureC)}°م` : `${activeCityInfo.summerTempC}°م`}
                      </span>
                      <span className="text-[#9AB5A7]">•</span>
                      <span>
                        ضباب {activeWeather ? `${activeWeather.fogIndexPct}%` : '78%'}
                      </span>
                      <span className="text-[#9AB5A7]">•</span>
                      <span>
                        AQI {activeWeather ? activeWeather.europeanAqi : 38}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ================================================================
                COMPACT ADVANCED GIS WORKBENCH RIBBON (1-Click Expandable)
               ================================================================ */}
            <div className="mt-5">
              <div
                className={`flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-xs ${
                  darkMode
                    ? 'border-emerald-900/70 bg-[#0B221B]'
                    : 'border-[#DCEAE1] bg-white/92 backdrop-blur-md'
                }`}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'scope', label: 'النطاق وكاشف الخدمات', icon: Layers },
                      { id: 'route', label: 'حاسبة المسار الجبلي', icon: RouteIcon },
                      { id: 'radar', label: 'رادار المسح المكاني', icon: Radar },
                      {
                        id: 'properties',
                        label: `عقارات الخريطة (${properties.length})`,
                        icon: Building2,
                      },
                    ] as const
                  ).map((btn) => {
                    const Icon = btn.icon;
                    const active = workbenchOpen && sidebarTab === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => openWorkbenchTab(btn.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0A7A49] text-white shadow-xs'
                            : darkMode
                              ? 'text-emerald-100/80 hover:bg-emerald-950'
                              : 'text-[#2D473B] hover:bg-[#EBF7F0] hover:text-[#0A7A49]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{btn.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowHeatmap((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      showHeatmap
                        ? 'bg-[#EBF7F0] text-[#0A6E43] border border-[#BFE4CF] dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-emerald-950/60'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>الحرارية</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setScanModeActive((v) => !v);
                      if (!scanModeActive) {
                        setSidebarTab('radar');
                        setWorkbenchOpen(true);
                      }
                    }}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      scanModeActive
                        ? 'bg-[#0A8746] text-white shadow-xs'
                        : darkMode
                          ? 'text-emerald-100/80 hover:bg-emerald-950'
                          : 'text-[#2D473B] hover:bg-[#EBF7F0]'
                    }`}
                  >
                    <Radar className="h-3.5 w-3.5" />
                    <span>مسح نقطة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCorridor((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      showCorridor
                        ? 'bg-[#0A8746] text-white shadow-xs'
                        : darkMode
                          ? 'text-emerald-100/80 hover:bg-emerald-950'
                          : 'text-[#2D473B] hover:bg-[#EBF7F0]'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>محور السروات</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetMap}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      darkMode
                        ? 'text-emerald-200/75 hover:bg-emerald-950'
                        : 'text-[#5B7066] hover:bg-[#EBF7F0]'
                    }`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>ضبط</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWorkbenchOpen((v) => !v)}
                    title={workbenchOpen ? 'طي لوحة التحليل' : 'فتح لوحة التحليل'}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold cursor-pointer transition-colors ${
                      darkMode
                        ? 'border-emerald-800 bg-emerald-950/60 text-emerald-200'
                        : 'border-[#DCEAE1] bg-[#F4FAF7] text-[#0A5B39] hover:bg-[#EBF7F0]'
                    }`}
                  >
                    {workbenchOpen ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        <span>إخفاء</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        <span>أدوات GIS</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Expandable Full GIS Analysis Panel (All 4 original tabs intact!) */}
              {workbenchOpen && (
                <div
                  className={`asir-card mt-3.5 border p-5 transition-all ${surfaceCard}`}
                >
                  {/* TAB 1: النطاق + كاشف الخدمات */}
                  {sidebarTab === 'scope' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                      <div className="lg:col-span-5 space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-display text-base font-extrabold">
                              {activeZone.name}
                            </h4>
                            <p className="text-xs font-bold text-[#0A7A49] dark:text-emerald-400">
                              {activeZone.tierLabel}
                            </p>
                          </div>
                          <span className="rounded-full bg-[#EBF7F0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0A7A49] dark:bg-emerald-950 dark:text-emerald-300 tabular-nums">
                            {activeZone.lat.toFixed(2)}°N
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-2xl border border-[#E2EFE7] dark:border-emerald-900/60 bg-[#F6FBF8] dark:bg-emerald-950/40 p-3">
                            <span className="text-[11px] text-slate-500 block">متوسط المتر (العدل)</span>
                            <span className="font-display text-base font-black tabular-nums">
                              {activeZone.avgPricePerSqm.toLocaleString('en-US')} ر.س
                            </span>
                          </div>
                          <div className="rounded-2xl border border-[#E2EFE7] dark:border-emerald-900/60 bg-[#F6FBF8] dark:bg-emerald-950/40 p-3">
                            <span className="text-[11px] text-slate-500 block">صفقات 30 يوماً</span>
                            <span className="font-display text-base font-black tabular-nums">
                              {activeZone.deals30d} صفقة
                            </span>
                          </div>
                          <div className="rounded-2xl border border-[#E2EFE7] dark:border-emerald-900/60 bg-[#F6FBF8] dark:bg-emerald-950/40 p-3">
                            <span className="text-[11px] text-slate-500 block">النمو الربع سنوي</span>
                            <span className="inline-flex items-center gap-1 font-display text-base font-black text-[#0A7A49] dark:text-emerald-400 tabular-nums">
                              <TrendingUp className="h-3.5 w-3.5" />+{activeZone.qoqGrowthPct}%
                            </span>
                          </div>
                          <div className="rounded-2xl border border-[#E2EFE7] dark:border-emerald-900/60 bg-[#F6FBF8] dark:bg-emerald-950/40 p-3">
                            <span className="text-[11px] text-slate-500 block">الارتفاع الجبلي</span>
                            <span className="font-display text-base font-black tabular-nums">
                              {activeZone.elevationM.toLocaleString('en-US')} م
                            </span>
                          </div>
                        </div>

                        {/* Seasonal ranges summary */}
                        <div className="grid grid-cols-2 gap-2 text-xs font-extrabold tabular-nums">
                          <div className="flex items-center justify-between rounded-xl border border-[#D7E9DF] bg-[#EBF7F0] px-3 py-2 text-[#0A7A49] dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                            <span>☀️ الصيف</span>
                            <span dir="ltr">{activeSeasons.summerRange}</span>
                          </div>
                          <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-[#EFF6FF] px-3 py-2 text-[#1D4ED8] dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300">
                            <span>❄️ الشتاء</span>
                            <span dir="ltr">{activeSeasons.winterRange}</span>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-7 space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold">كاشف الخدمات المحيطة (5 كم)</span>
                            {activePoiCategory && (
                              <button
                                type="button"
                                onClick={() => setActivePoiCategory(null)}
                                className="text-[11px] font-bold text-slate-400 hover:text-[#0A7A49] cursor-pointer"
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
                                    ? 'border-[#0A7A49] bg-[#0A7A49] text-white shadow-xs'
                                    : darkMode
                                      ? 'border-emerald-900 bg-emerald-950/50 text-emerald-100 hover:border-emerald-700'
                                      : 'border-[#DCEAE1] bg-white text-[#2D473B] hover:bg-[#EBF7F0]'
                                }`}
                              >
                                <span>{cat.emoji}</span>
                                <span>{cat.label}</span>
                              </button>
                            ))}
                          </div>

                          {activePoiCategory && nearbyPois.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                              {nearbyPois.map((poi) => (
                                <button
                                  key={poi.id}
                                  type="button"
                                  onClick={() =>
                                    mapRef.current?.flyTo([poi.lat, poi.lng], 14, { duration: 0.7 })
                                  }
                                  className="flex items-center justify-between rounded-xl border border-[#E2EFE7] dark:border-emerald-900/60 bg-[#F9FCFA] dark:bg-emerald-950/40 px-3 py-2 text-right text-xs hover:border-[#0A7A49] cursor-pointer"
                                >
                                  <span className="font-bold truncate">{poi.name}</span>
                                  <span className="shrink-0 flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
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

                        <div className="space-y-1.5">
                          <span className="text-xs font-extrabold text-slate-500 block">
                            نطاقات عسير الـ 8 الموثقة
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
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
                                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                                    isSel
                                      ? 'border-[#0A7A49] bg-[#EBF7F0] text-[#0A5B39] dark:bg-emerald-950/80 dark:text-emerald-200'
                                      : darkMode
                                        ? 'border-emerald-900/50 bg-[#081A14] text-emerald-100/80 hover:bg-emerald-950/70'
                                        : 'border-[#E5EFEA] bg-white text-slate-700 hover:bg-[#F4FAF7]'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5 truncate">
                                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0A8746]" />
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
                      </div>
                    </div>
                  )}

                  {/* TAB 2: المسار الجبلي */}
                  {sidebarTab === 'route' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                      <div className="lg:col-span-5 space-y-3">
                        <div>
                          <h4 className="font-display text-sm font-extrabold">
                            حاسبة المسار الجبلي وزمن القيادة
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            من:{' '}
                            <strong className="text-[#0A7A49] dark:text-emerald-400">
                              {focusedProperty?.title}
                            </strong>
                          </p>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {MOUNTAIN_LANDMARKS.map((lm) => (
                            <button
                              key={lm.id}
                              type="button"
                              onClick={() => handleComputeRoute(lm.id)}
                              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                                selectedLandmarkId === lm.id && computedRoute
                                  ? 'border-[#0A7A49] bg-[#EBF7F0] text-[#0A5B39] dark:bg-emerald-950/70 dark:text-emerald-200'
                                  : darkMode
                                    ? 'border-emerald-900/60 bg-emerald-950/40 text-emerald-100 hover:border-emerald-500/40'
                                    : 'border-[#E5EFEA] bg-white text-slate-700 hover:bg-[#F4FAF7]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2">
                                <Navigation className="h-3.5 w-3.5 text-[#0A8746]" />
                                <span>{lm.name}</span>
                              </span>
                              <span className="text-[11px] text-slate-400 tabular-nums">
                                {lm.elevationM}م
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="lg:col-span-7 flex flex-col justify-center">
                        {routeLoading && (
                          <div className="rounded-2xl border border-emerald-200 bg-[#EBF7F0] p-6 text-center text-xs font-bold text-[#0A5B39] animate-pulse">
                            جارٍ حساب المسار الجبلي عبر طرق السروات...
                          </div>
                        )}
                        {computedRoute && !routeLoading ? (
                          <div className="rounded-2xl border border-[#D7E9DF] dark:border-emerald-800/70 bg-[#F4FAF7] dark:bg-emerald-950/50 p-4 space-y-4">
                            <div className="grid grid-cols-3 gap-2.5 text-center">
                              <div className="rounded-xl bg-white dark:bg-[#071813] p-3 shadow-2xs">
                                <span className="text-[10px] text-slate-500 block">المسافة</span>
                                <span className="font-display text-base font-black text-[#0A7A49] dark:text-emerald-300 tabular-nums">
                                  {computedRoute.distanceKm} كم
                                </span>
                              </div>
                              <div className="rounded-xl bg-white dark:bg-[#071813] p-3 shadow-2xs">
                                <span className="text-[10px] text-slate-500 block">زمن القيادة</span>
                                <span className="font-display text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums inline-flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5" />
                                  {computedRoute.durationMinutes} د
                                </span>
                              </div>
                              <div className="rounded-xl bg-white dark:bg-[#071813] p-3 shadow-2xs">
                                <span className="text-[10px] text-slate-500 block">فرق الارتفاع</span>
                                <span className="font-display text-base font-black text-teal-600 dark:text-teal-400 tabular-nums">
                                  {computedRoute.elevationGainM} م
                                </span>
                              </div>
                            </div>
                            <div className="h-36 w-full" dir="ltr">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={computedRoute.elevationProfile}>
                                  <defs>
                                    <linearGradient id="routeElevGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                                    </linearGradient>
                                  </defs>
                                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                                  <YAxis hide domain={['dataMin - 150', 'dataMax + 100']} />
                                  <Tooltip formatter={(val) => [`${val ?? 0} متر`, 'الارتفاع']} />
                                  <Area
                                    type="monotone"
                                    dataKey="elevation"
                                    stroke="#0A8746"
                                    strokeWidth={2.5}
                                    fill="url(#routeElevGrad)"
                                  />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        ) : (
                          !routeLoading && (
                            <div className="rounded-2xl border border-dashed border-[#BFE4CF] dark:border-emerald-800 p-8 text-center text-xs font-semibold text-slate-500">
                              اختر أي معلم من القائمة لاحتساب مسار القيادة الجبلي ومقطع الارتفاع الطبوغرافي عبر محرك Rust.
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: رادار المسح المكاني */}
                  {sidebarTab === 'radar' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                      <div className="lg:col-span-5 space-y-3.5">
                        <div>
                          <h4 className="font-display text-sm font-extrabold">
                            رادار المسح المكاني وتقدير المتر (IDW)
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            انقر على أي نقطة على الخريطة بعد تفعيل «مسح نقطة» أو امسح محيط العقار الحالي فوراً.
                          </p>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span>نطاق قطر المسح</span>
                            <span className="text-[#0A7A49] dark:text-emerald-400 tabular-nums">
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
                            className="rounded-full bg-[#0A7A49] hover:bg-[#08633B] px-3 py-2.5 text-xs font-extrabold text-white shadow-sm transition-all cursor-pointer"
                          >
                            مسح حول {focusedProperty?.cityName ?? 'أبها'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setScanModeActive((v) => !v)}
                            className={`rounded-full border px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                              scanModeActive
                                ? 'border-[#0A8746] bg-[#EBF7F0] text-[#0A5B39]'
                                : 'border-[#DCEAE1] bg-white text-slate-700 hover:bg-[#F4FAF7] dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100'
                            }`}
                          >
                            {scanModeActive ? '✓ النقر الحر مفعل' : 'تفعيل النقر الحر'}
                          </button>
                        </div>
                      </div>

                      <div className="lg:col-span-7">
                        {scanResult ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-3 gap-2.5 text-center rounded-2xl border border-[#D7E9DF] dark:border-emerald-800/70 bg-[#F4FAF7] dark:bg-emerald-950/50 p-3.5">
                              <div className="rounded-xl bg-white dark:bg-[#071813] p-2.5">
                                <span className="text-[10px] text-slate-500 block">تقدير المتر</span>
                                <span className="font-display text-sm font-black text-[#0A7A49] dark:text-emerald-300 tabular-nums">
                                  {scanResult.estimatedPricePerSqm.toLocaleString('en-US')} ر.س
                                </span>
                              </div>
                              <div className="rounded-xl bg-white dark:bg-[#071813] p-2.5">
                                <span className="text-[10px] text-slate-500 block">الارتفاع</span>
                                <span className="font-display text-sm font-black tabular-nums">
                                  {scanResult.estimatedElevationM.toLocaleString('en-US')} م
                                </span>
                              </div>
                              <div className="rounded-xl bg-white dark:bg-[#071813] p-2.5">
                                <span className="text-[10px] text-slate-500 block">الصيف</span>
                                <span className="font-display text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                  {scanResult.estimatedSummerTempC}°م
                                </span>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {scanResult.nearbyProperties.map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => onOpenDetail(p)}
                                  className="flex items-center justify-between rounded-xl border border-[#E2EFE7] dark:border-emerald-900/60 bg-white dark:bg-emerald-950/40 p-2.5 text-right text-xs hover:border-[#0A7A49] cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <div className="font-bold truncate">{p.title}</div>
                                    <div className="text-[11px] text-slate-500">
                                      يبعد {p.distanceKm} كم · {formatShortPrice(p.price)}
                                    </div>
                                  </div>
                                  <span className="shrink-0 rounded-full bg-[#EBF7F0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0A7A49]">
                                    {p.expectedRoiPct}%
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-dashed border-[#BFE4CF] dark:border-emerald-800 p-8 text-center text-xs font-semibold text-slate-500">
                            اضغط «مسح حول {focusedProperty?.cityName ?? 'أبها'}» أو انقر على أي نقطة في الخريطة لعرض التقدير المكاني عبر خادم Rust.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: العقارات الظاهرة */}
                  {sidebarTab === 'properties' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#5B7066]">
                          اضغط على أي عقار لفتح صفحته المستقلة الكاملة ({properties.length} عقار)
                        </span>
                        {onOpenPropertiesPage && (
                          <button
                            type="button"
                            onClick={onOpenPropertiesPage}
                            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0A7A49] hover:underline cursor-pointer"
                          >
                            <span>فتح الكتالوج الكامل</span>
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {properties.map((prop) => {
                          const isActive = prop.id === focusedProperty?.id;
                          const inCompare = compareIds.includes(prop.id);
                          return (
                            <div
                              key={prop.id}
                              onClick={() => onOpenDetail(prop)}
                              className={`flex items-center justify-between gap-2 rounded-2xl border p-3 transition-all cursor-pointer ${
                                isActive
                                  ? 'border-[#0A7A49] bg-[#EBF7F0]/80 dark:bg-emerald-950/60'
                                  : darkMode
                                    ? 'border-emerald-900/60 bg-emerald-950/30 hover:border-emerald-700'
                                    : 'border-[#E5EFEA] bg-white hover:border-[#0A7A49]/50'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0A7A49] dark:text-emerald-400">
                                  <span>{prop.cityName}</span>
                                  <span>·</span>
                                  <span className="text-slate-400">{prop.type}</span>
                                </div>
                                <div className="truncate font-display text-xs font-extrabold mt-0.5">
                                  {prop.title}
                                </div>
                                <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 tabular-nums">
                                  <span className="font-extrabold text-[#0F241B] dark:text-white">
                                    {formatShortPrice(prop.price)}
                                  </span>
                                  <span>·</span>
                                  <span className="text-[#0A7A49] dark:text-emerald-400 font-bold">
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
                                  className="rounded-full border border-[#DCEAE1] bg-white p-2 text-[#0A7A49] hover:bg-[#EBF7F0] dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 cursor-pointer"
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
                                  className={`rounded-full border p-2 text-[10px] font-bold cursor-pointer ${
                                    inCompare
                                      ? 'border-[#0A7A49] bg-[#0A7A49] text-white'
                                      : 'border-[#DCEAE1] bg-white text-slate-600 hover:bg-[#EBF7F0] dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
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
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
