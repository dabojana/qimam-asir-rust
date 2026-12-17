import React, { useEffect, useMemo, useState } from 'react';
import {
  Mountain,
  ShieldCheck,
  Sparkles,
  ArrowUp,
  BarChart3,
  ArrowLeft,
  GitCompareArrows,
  Activity,
  Building2,
} from 'lucide-react';
import {
  CityId,
  PROPERTIES,
  PropertyItem,
  PropertyType,
} from './data/asirData';
import { AppPage, Navbar, QimamAsirLogoMark } from './components/Navbar';
import { AsirHeroBanner, AsirTrustStatsBar } from './components/AsirHeroBanner';
import { SpatialHeatmapSection } from './components/SpatialHeatmapSection';
import { MojTickerAndElevation } from './components/MojTickerAndElevation';
import {
  PropertyCatalogSection,
  PropertyCompareSection,
} from './components/PropertyCatalogAndCompare';
import { MojLiveDashboard } from './components/MojLiveDashboard';
import { InnovativeToolsSection } from './components/InnovativeToolsSection';
import { PropertyDetailModal } from './components/PropertyDetailModal';
import { AiAdvisorDrawer } from './components/AiAdvisorDrawer';
import { AnalyticsPageHeader } from './components/AnalyticsPageHeader';
import { LiveAsirClimateAndWikiSection } from './components/LiveAsirIntelPanels';
import { InvestmentZonePage } from './components/InvestmentZonePage';
import { CityLiveWeatherBadge, rustLiveCitiesWeather } from './api/rustBackend';

function readRouteFromHash(): { page: AppPage; propertyId: string | null } {
  const hash = window.location.hash;
  if (hash.startsWith('#/property/')) {
    const id = decodeURIComponent(hash.replace('#/property/', '').split('?')[0]);
    if (id) return { page: 'property', propertyId: id };
  }
  if (hash.startsWith('#/invest')) return { page: 'invest', propertyId: null };
  if (hash.startsWith('#/analytics')) return { page: 'analytics', propertyId: null };
  if (hash.startsWith('#/properties')) return { page: 'properties', propertyId: null };
  return { page: 'home', propertyId: null };
}

export default function App() {
  const initialRoute = readRouteFromHash();
  const [activePage, setActivePage] = useState<AppPage>(initialRoute.page);
  const [selectedCity, setSelectedCity] = useState<CityId>('all');
  const [selectedType, setSelectedType] = useState<PropertyType | 'all'>('all');
  const [focusedPropertyId, setFocusedPropertyId] = useState<string>(PROPERTIES[0].id);
  const [detailProperty, setDetailProperty] = useState<PropertyItem | null>(() =>
    initialRoute.propertyId
      ? PROPERTIES.find((p) => p.id === initialRoute.propertyId) ?? null
      : null
  );

  const [compareIds, setCompareIds] = useState<string[]>([
    'prop-namas-palace',
    'prop-abha-oasis',
  ]);

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('qimam_asir_favorites');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorPrefill, setAdvisorPrefill] = useState<string | undefined>(undefined);
  const [darkMode, setDarkMode] = useState(false);
  const [weatherByCity, setWeatherByCity] = useState<Record<string, CityLiveWeatherBadge>>({});

  useEffect(() => {
    let cancelled = false;
    rustLiveCitiesWeather().then((list) => {
      if (!cancelled && list) {
        const map: Record<string, CityLiveWeatherBadge> = {};
        list.forEach((item) => {
          map[item.cityId] = item;
        });
        setWeatherByCity(map);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('qimam_asir_favorites', JSON.stringify(favoriteIds));
  }, [favoriteIds]);

  useEffect(() => {
    const onHashChange = () => {
      const next = readRouteFromHash();
      setActivePage(next.page);
      if (next.page === 'property' && next.propertyId) {
        const found = PROPERTIES.find((p) => p.id === next.propertyId) ?? null;
        setDetailProperty(found);
      } else {
        setDetailProperty(null);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('popstate', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('popstate', onHashChange);
    };
  }, []);

  const openPropertyPage = (prop: PropertyItem) => {
    setDetailProperty(prop);
    setFocusedPropertyId(prop.id);
    const targetHash = `#/property/${encodeURIComponent(prop.id)}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
    setActivePage('property');
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 40);
  };

  const navigateTo = (page: AppPage, sectionId?: string) => {
    const targetHash =
      page === 'invest'
        ? '#/invest'
        : page === 'analytics'
          ? '#/analytics'
          : page === 'properties'
            ? '#/properties'
            : page === 'property' && detailProperty
              ? `#/property/${encodeURIComponent(detailProperty.id)}`
              : '#/';
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
    setActivePage(page);
    if (page !== 'property') {
      setDetailProperty(null);
    }

    setTimeout(() => {
      if (sectionId) {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 60);
  };

  const filteredProperties = useMemo(() => {
    return PROPERTIES.filter((p) => {
      if (selectedCity !== 'all' && p.cityId !== selectedCity) return false;
      if (selectedType !== 'all' && p.type !== selectedType) return false;
      return true;
    });
  }, [selectedCity, selectedType]);

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleToggleFavorite = (id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleOpenAdvisor = (prefill?: string) => {
    setAdvisorPrefill(prefill);
    setAdvisorOpen(true);
  };

  const handleLocateOnMap = (prop: PropertyItem) => {
    setFocusedPropertyId(prop.id);
    setSelectedCity(prop.cityId);
    navigateTo('home', 'spatial-map');
  };

  return (
    <div
      dir="rtl"
      className={`min-h-screen transition-colors ${
        darkMode ? 'dark bg-[#061510] text-emerald-50' : 'bg-[#F7FAF8] text-[#0F172A]'
      }`}
    >
      <Navbar
        activePage={activePage}
        onNavigate={navigateTo}
        compareCount={compareIds.length}
        favoritesCount={favoriteIds.length}
        onOpenAdvisor={() => handleOpenAdvisor()}
        showFavoritesOnly={showFavoritesOnly}
        onToggleFavoritesFilter={() => setShowFavoritesOnly((v) => !v)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((v) => !v)}
      />

      {/* =========================================================
          PAGE 1: الصفحة الرئيسية — الخريطة على الشمال والعقار على اليمين
         ========================================================= */}
      {activePage === 'home' && (
        <main>
          <AsirHeroBanner
            onSelectCity={setSelectedCity}
            onFocusProperty={setFocusedPropertyId}
            onOpenProperty={openPropertyPage}
            onJumpToMap={() => {
              const el = document.getElementById('spatial-map');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            darkMode={darkMode}
          />

          <SpatialHeatmapSection
            properties={filteredProperties}
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            selectedType={selectedType}
            onSelectType={setSelectedType}
            focusedPropertyId={focusedPropertyId}
            onFocusProperty={setFocusedPropertyId}
            onOpenDetail={openPropertyPage}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            onOpenAdvisor={handleOpenAdvisor}
            onOpenPropertiesPage={() => navigateTo('properties')}
            weatherByCity={weatherByCity}
            darkMode={darkMode}
          />

          <AsirTrustStatsBar darkMode={darkMode} />

          <LiveAsirClimateAndWikiSection
            selectedCity={selectedCity}
            onSelectCity={(city) => {
              setSelectedCity(city);
              const firstInCity = PROPERTIES.find((p) => p.cityId === city);
              if (firstInCity) setFocusedPropertyId(firstInCity.id);
            }}
            focusedProperty={
              PROPERTIES.find((p) => p.id === focusedPropertyId) ?? filteredProperties[0]
            }
            darkMode={darkMode}
          />

          {/* Quick Bridge Cards to Dedicated Properties Page & Analytics Page */}
          <section className="pb-14">
            <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div
                  className={`asir-card border p-7 flex flex-col justify-between gap-5 ${
                    darkMode
                      ? 'border-emerald-800/80 bg-gradient-to-l from-[#0B261E] to-[#081A14]'
                      : 'border-emerald-200/80 bg-gradient-to-l from-emerald-100/60 via-white to-green-50/60 ring-1 ring-inset ring-white'
                  }`}
                >
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                      <Building2 className="h-3.5 w-3.5" />
                      صفحة مستقلة · كتالوج العقارات بصفحات منظمة
                    </span>
                    <h2 className="font-display text-2xl font-black">
                      تصفح جميع عقارات عسير الموثقة ({PROPERTIES.length} عقاراً)
                    </h2>
                    <p
                      className={`text-sm leading-relaxed ${
                        darkMode ? 'text-emerald-100/70' : 'text-slate-600'
                      }`}
                    >
                      افتح صفحة العقارات المستقلة مع البحث الفوري، الفلاتر، المفضلة، ونظام الصفحات المنظم.
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => navigateTo('properties')}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0A8746] hover:bg-[#08703A] px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-[#0A8746]/30 hover:brightness-105 transition-all cursor-pointer"
                    >
                      <Building2 className="h-4 w-4" />
                      <span>افتح صفحة العقارات</span>
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div
                  className={`asir-card border p-7 flex flex-col justify-between gap-5 ${
                    darkMode
                      ? 'border-emerald-800/80 bg-[#0B221B]'
                      : 'border-emerald-950/[0.07] bg-white ring-1 ring-inset ring-white'
                  }`}
                >
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <BarChart3 className="h-3.5 w-3.5" />
                      صفحة مستقلة · التحليل والصفقات الحية
                    </span>
                    <h2 className="font-display text-2xl font-black">
                      مؤشر وزارة العدل، المقارنة، والأدوات الذكية
                    </h2>
                    <p
                      className={`text-sm leading-relaxed ${
                        darkMode ? 'text-emerald-100/70' : 'text-slate-600'
                      }`}
                    >
                      استعرض صفقات عسير اللحظية، قارن حتى 4 عقارات بالذكاء الاصطناعي، واحسب العائد السياحي والقدرة التمويلية.
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => navigateTo('analytics', 'moj-indicator')}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0A8746] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#08703A] transition-all cursor-pointer"
                    >
                      <Activity className="h-4 w-4 text-emerald-300" />
                      <span>افتح صفحة التحليل والصفقات</span>
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* =========================================================
          PAGE 2: صفحة العقارات المستقلة (بصفحات Pagination)
         ========================================================= */}
      {activePage === 'properties' && (
        <main>
          <PropertyCatalogSection
            properties={filteredProperties}
            allProperties={PROPERTIES}
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            selectedType={selectedType}
            onSelectType={setSelectedType}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            showFavoritesOnly={showFavoritesOnly}
            onToggleFavoritesFilter={() => setShowFavoritesOnly((v) => !v)}
            onOpenDetail={openPropertyPage}
            onLocateOnMap={handleLocateOnMap}
            weatherByCity={weatherByCity}
            darkMode={darkMode}
          />

          {compareIds.length > 0 && (
            <div className="fixed bottom-5 left-1/2 z-[900] -translate-x-1/2 px-4">
              <div className="flex items-center gap-3 rounded-full border border-[#C6E8D5] bg-white/95 px-5 py-2.5 text-[#0F172A] shadow-[0_18px_40px_-10px_rgba(10,135,70,0.28)] backdrop-blur-xl">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0A8746] whitespace-nowrap">
                  <GitCompareArrows className="h-4 w-4 text-[#0A8746]" />
                  <span className="tabular-nums">{compareIds.length} عقار في المقارنة</span>
                </span>
                <button
                  type="button"
                  onClick={() => navigateTo('analytics', 'compare')}
                  className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-[#0A8746] hover:bg-[#08703A] px-4 py-1.5 text-xs font-extrabold text-white hover:brightness-105 transition-all cursor-pointer"
                >
                  <span>عرض المقارنة والتحليل</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </main>
      )}

      {/* =========================================================
          PAGE 3: صفحة التحليل والصفقات المستقلة
         ========================================================= */}
      {activePage === 'analytics' && (
        <main>
          <AnalyticsPageHeader
            compareCount={compareIds.length}
            onGoHome={() => navigateTo('home')}
            onJumpTo={(sec) => navigateTo('analytics', sec)}
            onOpenAdvisor={() => handleOpenAdvisor()}
            darkMode={darkMode}
          />

          <div id="elevation-profile">
            <MojTickerAndElevation
              selectedCity={selectedCity}
              onSelectCity={(city) => {
                setSelectedCity(city);
                navigateTo('home', 'spatial-map');
              }}
              darkMode={darkMode}
            />
          </div>

          <MojLiveDashboard darkMode={darkMode} />

          <PropertyCompareSection
            allProperties={PROPERTIES}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            onClearCompare={() => setCompareIds([])}
            onBrowseProperties={() => navigateTo('properties')}
            darkMode={darkMode}
          />

          <InnovativeToolsSection
            onOpenDetail={openPropertyPage}
            darkMode={darkMode}
          />
        </main>
      )}

      {/* =========================================================
          PAGE 4: صفحة العقار المستقلة الكاملة (#/property/:id)
         ========================================================= */}
      {activePage === 'property' && (
        <main>
          <PropertyDetailModal
            property={detailProperty ?? PROPERTIES[0]}
            onClose={() => navigateTo('home')}
            onBrowseProperties={() => navigateTo('properties')}
            onLocateOnMap={handleLocateOnMap}
            onAskAdvisorAbout={(prop) =>
              handleOpenAdvisor(
                `قيّم لي عقار "${prop.title}" في ${prop.cityName} بسعر ${prop.price.toLocaleString('en-US')} ر.س من حيث العائد والسعر العادل.`
              )
            }
            darkMode={darkMode}
          />
        </main>
      )}

      {/* =========================================================
          PAGE 5: صفحة الاستثمار ودليل النطاقات (#/invest)
         ========================================================= */}
      {activePage === 'invest' && (
        <main>
          <InvestmentZonePage
            onGoHome={() => navigateTo('home')}
            onOpenProperty={openPropertyPage}
            onLocateOnMap={handleLocateOnMap}
            onOpenAdvisor={handleOpenAdvisor}
            weatherByCity={weatherByCity}
            darkMode={darkMode}
          />
        </main>
      )}

      {/* Deep Forest-Pine Architectural Footer (#071A14) */}
      <footer className="bg-[#071A14] text-emerald-100/80 border-t border-emerald-400/20">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-5 space-y-3.5">
              <div className="flex items-center gap-3 text-white">
                <div className="flex h-11 w-12 items-center justify-center rounded-2xl bg-white/95 p-1.5 shadow-md">
                  <QimamAsirLogoMark className="h-full w-full" />
                </div>
                <span className="font-display text-xl font-black">قمم عسير العقارية</span>
              </div>
              <p className="text-sm leading-relaxed text-emerald-100/65">
                منصة عقارية ومكانية متخصصة في أبها ورجال ألمع وبلحمر وبلسمر والنماص وتنومة في منطقة عسير — مصممة وفق ضوابط الهيئة العامة للعقار (فال) ومؤشرات البورصة العقارية لوزارة العدل.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                <span>ترخيص وساطة وتسويق عقاري معتمد · فال</span>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h4 className="font-display text-sm font-extrabold text-white">
                صفحات المنصة
              </h4>
              <ul className="space-y-2 text-xs font-semibold text-emerald-100/65">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('home', 'spatial-map')}
                    className="hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    الرئيسية: الخريطة التفاعلية
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('properties')}
                    className="hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    صفحة العقارات الموثقة
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('invest')}
                    className="hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    الاستثمار ودليل النطاقات (النماص وتنومة #585)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('analytics', 'moj-indicator')}
                    className="hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    التحليل: مؤشر وزارة العدل والصفقات
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('analytics', 'compare')}
                    className="hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    التحليل: مصفوفة المقارنة الذكية
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('analytics', 'smart-tools')}
                    className="hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    التحليل: الأدوات والحاسبات العقارية
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3.5">
              <h4 className="font-display text-sm font-extrabold text-white">
                استشارة عقارية فورية
              </h4>
              <p className="text-xs leading-relaxed text-emerald-100/65">
                هل تبحث عن فيلا ضبابية في النماص أو أرض تجارية في أبها أو فرصة عائد سياحي في رجال ألمع؟ تحدث مع المستشار الذكي الآن.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenAdvisor()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0A8746] hover:bg-[#08703A] px-5 py-2.5 text-xs font-extrabold text-white shadow-md shadow-[#0A8746]/25 hover:brightness-105 transition-all cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>ابدأ المحادثة الذكية</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-800 px-4 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-950 transition-colors cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>للأعلى</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-900/80 pt-6 text-xs text-emerald-200/45">
            <span>© 2026 قمم عسير العقارية — جميع الحقوق محفوظة.</span>
            <span>خادم Rust + Axum + Tokio متصل · خرائط طبوغرافية وقمر صناعي تفاعلية · مؤشر عسير 2026</span>
          </div>
        </div>
      </footer>

      {/* AI Advisor Slide-Over Drawer */}
      <AiAdvisorDrawer
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        initialPrompt={advisorPrefill}
        onOpenProperty={(prop) => {
          setAdvisorOpen(false);
          openPropertyPage(prop);
        }}
        darkMode={darkMode}
      />
    </div>
  );
}
