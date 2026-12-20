import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Check,
  Copy,
  ExternalLink,
  Landmark,
  MapPin,
  Navigation,
  RefreshCw,
  Trees,
  Building2,
  ShoppingBag,
} from 'lucide-react';
import { NEARBY_POIS, PropertyItem } from '../data/asirData';
import {
  AbhaNearbyPlace,
  AbhaNearbyResponse,
  rustAbhaNearby,
} from '../api/rustBackend';
import { haversineKm } from '../utils/spatialUtils';

interface AbhaNearbyUmapsPanelProps {
  property: PropertyItem;
  darkMode: boolean;
}

type FilterTab = 'all' | 'parks' | 'hotels' | 'services';

const UMAPS_URL = 'https://umaps.momah.gov.sa/';

function buildLocalFallback(
  property: PropertyItem,
  radiusKm: number
): AbhaNearbyResponse {
  const abhaPois = NEARBY_POIS.filter((p) => p.cityId === 'abha');
  const items: AbhaNearbyPlace[] = abhaPois
    .map((p) => {
      const dist = Number(haversineKm(property.lat, property.lng, p.lat, p.lng).toFixed(1));
      const cat: 'parks' | 'hotels' | 'services' =
        p.category === 'parks'
          ? 'parks'
          : p.category === 'hotels'
            ? 'hotels'
            : 'services';
      const emoji =
        p.category === 'parks'
          ? '🌲'
          : p.category === 'hotels'
            ? '🏨'
            : p.category === 'hospitals'
              ? '🏥'
              : p.category === 'mosques'
                ? '🕌'
                : p.category === 'schools'
                  ? '🏫'
                  : p.category === 'cafes'
                    ? '☕'
                    : '🛍️';
      const subLabel =
        p.category === 'parks'
          ? 'حديقة ومنتزه'
          : p.category === 'hotels'
            ? 'فندق وضيافة'
            : p.category === 'hospitals'
              ? 'مستشفى وخدمة صحية'
              : p.category === 'mosques'
                ? 'مسجد وجامع'
                : p.category === 'schools'
                  ? 'مدرسة'
                  : 'خدمات ومرافق';

      return {
        id: p.id,
        name: p.name,
        category: cat,
        subLabel,
        emoji,
        lat: p.lat,
        lng: p.lng,
        distanceKm: dist,
        driveMinutes: Math.max(2, Math.round(((dist * 1.25) / 42) * 60)),
        source: 'دليل أبها الموثق',
        googleMapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${p.lat.toFixed(6)},${p.lng.toFixed(6)}`,
      };
    })
    .filter((item) => item.distanceKm <= Math.max(radiusKm, 12))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    city: 'أبها',
    centerLat: property.lat,
    centerLng: property.lng,
    radiusKm,
    umapsUrl: UMAPS_URL,
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${property.lat.toFixed(6)},${property.lng.toFixed(6)}`,
    osmUrl: `https://www.openstreetmap.org/?mlat=${property.lat.toFixed(6)}&mlon=${property.lng.toFixed(6)}#map=16/${property.lat.toFixed(6)}/${property.lng.toFixed(6)}`,
    source: 'دليل أبها الموثق للحدائق والفنادق والخدمات',
    cached: false,
    summary: {
      parksCount: items.filter((i) => i.category === 'parks').length,
      hotelsCount: items.filter((i) => i.category === 'hotels').length,
      servicesCount: items.filter((i) => i.category === 'services').length,
    },
    items,
  };
}

export const AbhaNearbyUmapsPanel: React.FC<AbhaNearbyUmapsPanelProps> = ({
  property,
  darkMode,
}) => {
  const [radiusKm, setRadiusKm] = useState<number>(6);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [data, setData] = useState<AbhaNearbyResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [copiedKey, setCopiedKey] = useState<'coords' | 'survey' | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Strict Abha-only fetch
  useEffect(() => {
    if (property.cityId !== 'abha') return;
    let cancelled = false;
    setLoading(true);
    rustAbhaNearby(property.lat, property.lng, radiusKm).then((res) => {
      if (cancelled) return;
      if (res && res.items.length > 0) {
        setData(res);
      } else {
        setData(buildLocalFallback(property, radiusKm));
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [property.cityId, property.id, property.lat, property.lng, radiusKm]);

  const filteredItems = useMemo(() => {
    if (!data) return [];
    if (activeTab === 'all') return data.items;
    return data.items.filter((item) => item.category === activeTab);
  }, [data, activeTab]);

  // Initialize Leaflet mini-map once
  useEffect(() => {
    if (property.cityId !== 'abha') return;
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [property.lat, property.lng],
      zoom: 13,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [property.cityId, property.lat, property.lng]);

  // Render property center, search radius circle, and nearby Abha POI markers
  useEffect(() => {
    if (property.cityId !== 'abha') return;
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Radius circle around the Abha property
    L.circle([property.lat, property.lng], {
      radius: radiusKm * 1000,
      color: '#0A8746',
      weight: 1.5,
      dashArray: '6 6',
      fillColor: '#0A8746',
      fillOpacity: 0.06,
    }).addTo(group);

    // Center property pin
    const propIcon = L.divIcon({
      className: 'abha-prop-center-pin',
      html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#0A8746;color:#fff;font-size:16px;border:3px solid #fff;box-shadow:0 4px 12px rgba(10,135,70,0.45);">🏠</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });
    const propMarker = L.marker([property.lat, property.lng], { icon: propIcon }).addTo(group);
    propMarker.bindTooltip(property.title, { direction: 'top', offset: [0, -14] });

    // Nearby markers
    const bounds = L.latLngBounds([[property.lat, property.lng]]);
    filteredItems.forEach((place) => {
      const isSelected = place.id === selectedPlaceId;
      const bgColor =
        place.category === 'parks'
          ? '#15803D'
          : place.category === 'hotels'
            ? '#1D4ED8'
            : '#B45309';

      const icon = L.divIcon({
        className: 'abha-nearby-poi-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:${isSelected ? 34 : 28}px;height:${isSelected ? 34 : 28}px;border-radius:9999px;background:${bgColor};color:#fff;font-size:${isSelected ? 15 : 13}px;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.28);">${place.emoji}</div>`,
        iconSize: [isSelected ? 34 : 28, isSelected ? 34 : 28],
        iconAnchor: [isSelected ? 17 : 14, isSelected ? 17 : 14],
      });

      const marker = L.marker([place.lat, place.lng], { icon }).addTo(group);
      const tooltipText = `${place.name} · ${place.distanceKm} كم (~${place.driveMinutes} د)`;
      marker.bindTooltip(tooltipText, { direction: 'top', offset: [0, -12] });
      marker.on('click', () => {
        setSelectedPlaceId(place.id);
      });
      bounds.extend([place.lat, place.lng]);
    });

    if (selectedPlaceId) {
      const chosen = filteredItems.find((p) => p.id === selectedPlaceId);
      if (chosen) {
        map.flyTo([chosen.lat, chosen.lng], 14, { duration: 0.5 });
        return;
      }
    }

    if (filteredItems.length > 0) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
    } else {
      map.setView([property.lat, property.lng], 13);
    }
  }, [property.lat, property.lng, property.title, radiusKm, filteredItems, selectedPlaceId]);

  const coordsText = `${property.lat.toFixed(6)}, ${property.lng.toFixed(6)}`;

  const handleCopy = async (text: string, kind: 'coords' | 'survey') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const surfaceCls = darkMode
    ? 'border-emerald-800/80 bg-[#081A14] text-emerald-50'
    : 'border-[#D7E9DF] bg-white text-[#0F172A]';

  const subtleCls = darkMode
    ? 'border-emerald-900/70 bg-[#0B221B]'
    : 'border-[#E5EFEA] bg-[#F4FBF7]';

  if (property.cityId !== 'abha') return null;

  return (
    <div className={`rounded-2xl border p-5 space-y-5 ${surfaceCls}`}>
      {/* Header + Official MOMAH UMaps Integration */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF7F0] border border-[#C6E8D5] px-3 py-1 text-[11px] font-extrabold text-[#0A8746] dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            <Landmark className="h-3.5 w-3.5" />
            <span>خدمة زوار أبها · خريطة الأراضي والمنتزهات والخدمات القريبة</span>
          </div>
          <h3 className="font-display text-lg font-black">
            الحدائق والفنادق والخدمات القريبة + التحقق عبر خريطة وزارة البلديات (UMaps)
          </h3>
          <p className={`text-xs leading-relaxed ${darkMode ? 'text-emerald-100/70' : 'text-slate-600'}`}>
            استعرض أقرب المنتزهات والفنادق والخدمات حول هذا العقار في أبها، أو افتح موقع العقار مباشرة على{' '}
            <strong className="font-extrabold">خريطة وزارة البلديات والإسكان (UMaps)</strong> لمراجعة حدود الأراضي والمخططات والمنتزهات المعتمدة.
          </p>
        </div>

        {/* Official UMaps Action Strip */}
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={data?.umapsUrl ?? UMAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#0A8746] hover:bg-[#08703A] px-4 py-2 text-xs font-extrabold text-white shadow-sm shadow-[#0A8746]/25 transition-all"
          >
            <Landmark className="h-3.5 w-3.5" />
            <span>فتح في خريطة UMaps الرسمية</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={() => handleCopy(coordsText, 'coords')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              darkMode
                ? 'border-emerald-800 bg-[#0B221B] text-emerald-200 hover:bg-emerald-950'
                : 'border-[#C6E8D5] bg-[#F4FBF7] text-[#0A5B39] hover:bg-[#EBF7F0]'
            }`}
          >
            {copiedKey === 'coords' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span>تم نسخ الإحداثيات</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span dir="ltr" className="tabular-nums">{coordsText}</span>
              </>
            )}
          </button>

          {property.surveyCode && (
            <button
              type="button"
              onClick={() => handleCopy(property.surveyCode!, 'survey')}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                darkMode
                  ? 'border-emerald-800 bg-[#0B221B] text-emerald-200 hover:bg-emerald-950'
                  : 'border-[#E5EFEA] bg-white text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {copiedKey === 'survey' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>تم نسخ المخطط</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>مخطط: {property.surveyCode}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Quick Visitor Guide Box for UMaps */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-[11px] font-semibold ${subtleCls}`}
      >
        <span>
          💡 <strong>طريقة الاستخدام في UMaps:</strong> اضغط «نسخ الإحداثيات» ثم افتح{' '}
          <span dir="ltr" className="font-mono text-[#0A8746] dark:text-emerald-300">
            umaps.momah.gov.sa
          </span>{' '}
          والصقها في خانة البحث لعرض قطعة الأرض، أرقام المخططات، والحدائق البلدية المعتمدة في أبها.
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={data?.googleMapsUrl ?? `https://www.google.com/maps/search/?api=1&query=${property.lat},${property.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#0A8746] dark:text-emerald-300 hover:underline font-extrabold"
          >
            <MapPin className="h-3 w-3" />
            <span>خرائط جوجل</span>
          </a>
        </div>
      </div>

      {/* Filter Tabs + Radius Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            {
              id: 'all' as FilterTab,
              label: `الكل (${data ? data.items.length : 0})`,
              icon: MapPin,
            },
            {
              id: 'parks' as FilterTab,
              label: `الحدائق والمنتزهات (${data?.summary.parksCount ?? 0})`,
              icon: Trees,
            },
            {
              id: 'hotels' as FilterTab,
              label: `الفنادق (${data?.summary.hotelsCount ?? 0})`,
              icon: Building2,
            },
            {
              id: 'services' as FilterTab,
              label: `الخدمات (${data?.summary.servicesCount ?? 0})`,
              icon: ShoppingBag,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSelectedPlaceId(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'border-[#0A8746] bg-[#0A8746] text-white shadow-xs'
                    : darkMode
                      ? 'border-emerald-900 bg-[#0B221B] text-emerald-200 hover:border-emerald-700'
                      : 'border-[#D7E9DF] bg-white text-slate-700 hover:border-[#0A8746] hover:bg-[#F4FBF7]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold">
          <span className="text-slate-500 dark:text-emerald-200/70">نطاق البحث:</span>
          {[3, 6, 12].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRadiusKm(r);
                setSelectedPlaceId(null);
              }}
              className={`rounded-full px-3 py-1 text-xs font-extrabold cursor-pointer transition-all ${
                radiusKm === r
                  ? 'bg-[#0A8746] text-white'
                  : darkMode
                    ? 'bg-[#0B221B] border border-emerald-900 text-emerald-200'
                    : 'bg-[#F4FBF7] border border-[#D7E9DF] text-slate-700 hover:bg-[#EBF7F0]'
              }`}
            >
              {r} كم
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Mini-Map + Places Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Mini Map */}
        <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-[#D7E9DF] dark:border-emerald-900 relative min-h-[290px]">
          <div ref={mapContainerRef} className="h-full min-h-[290px] w-full z-0" />
          <div className="pointer-events-none absolute bottom-2 right-2 z-[400] flex flex-wrap gap-1.5 text-[10px] font-extrabold">
            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[#15803D] shadow-sm">🌲 حدائق</span>
            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[#1D4ED8] shadow-sm">🏨 فنادق</span>
            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[#B45309] shadow-sm">🛍️ خدمات</span>
          </div>
        </div>

        {/* Nearby Places List */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-3">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs font-bold text-slate-500">
              <RefreshCw className="h-4 w-4 animate-spin text-[#0A8746]" />
              <span>جارٍ جلب أقرب الحدائق والفنادق والخدمات حول العقار في أبها...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className={`rounded-2xl border p-6 text-center text-xs font-bold text-slate-500 ${subtleCls}`}>
              لا توجد نتائج ضمن هذا التصنيف في نطاق {radiusKm} كم — جرّب توسيع النطاق إلى 12 كم.
            </div>
          ) : (
            <div className="grid max-h-[310px] grid-cols-1 gap-2.5 overflow-y-auto pl-1 sm:grid-cols-2">
              {filteredItems.map((place) => {
                const isSelected = place.id === selectedPlaceId;
                return (
                  <div
                    key={place.id}
                    onClick={() => setSelectedPlaceId(place.id)}
                    className={`rounded-xl border p-3 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'border-[#0A8746] bg-[#EBF7F0] dark:bg-emerald-950/70'
                        : darkMode
                          ? 'border-emerald-900/70 bg-[#0B221B] hover:border-emerald-700'
                          : 'border-[#E5EFEA] bg-[#FBFDFC] hover:border-[#0A8746]/50 hover:bg-[#F4FBF7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-base leading-none">{place.emoji}</span>
                          <h4 className="truncate font-display text-xs font-extrabold">
                            {place.name}
                          </h4>
                        </div>
                        <span className="mt-0.5 block text-[11px] font-semibold text-slate-500 dark:text-emerald-200/70">
                          {place.subLabel}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-full bg-white dark:bg-[#071813] border border-[#D7E9DF] dark:border-emerald-800 px-2 py-0.5 text-[11px] font-extrabold text-[#0A8746] dark:text-emerald-300 tabular-nums">
                        {place.distanceKm} كم
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-emerald-950/[0.06] dark:border-emerald-900/60 pt-2 text-[10px] font-bold">
                      <span className="text-slate-500 dark:text-emerald-200/60 tabular-nums">
                        🚗 ~{place.driveMinutes} دقيقة بالسيارة
                      </span>
                      <a
                        href={place.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-[#0A8746] dark:text-emerald-300 hover:underline"
                      >
                        <Navigation className="h-3 w-3" />
                        <span>الاتجاهات</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {data && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-400 dark:text-emerald-200/50">
              <span>المصدر: {data.source}</span>
              <span>عرض {filteredItems.length} موقع قريب في أبها</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
