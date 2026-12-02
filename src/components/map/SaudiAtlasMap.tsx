import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import {
  Box,
  Compass,
  Crosshair,
  Flame,
  Heart,
  Layers,
  MapPin,
  Navigation,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Contribution, Mosque, Need } from '@/db/schema';
import { getMosqueStats } from '@/store/useAmmarStore';
import { estimateDistances, SAUDI_CITY_CENTERS } from '@/utils/geo';
import { absoluteAssetUrl } from '@/utils/assets';
import { formatCurrency } from '@/utils/formatters';
import { isWebGLAvailable } from '../three/mosqueZones';
import { Button } from '../ui/Primitives';

interface SaudiAtlasMapProps {
  mosques: Mosque[];
  needs: Need[];
  contributions: Contribution[];
  theme: 'light' | 'dark';
  favorites: string[];
  onToggleFavorite?: (mosqueId: string) => void;
  userLocation: { lat: number; lng: number; label: string; source: 'gps' | 'manual' } | null;
  onLocationChange: (loc: { lat: number; lng: number; label: string; source: 'gps' | 'manual' } | null) => void;
  selectedMosqueId?: string | null;
  onSelectMosque?: (mosqueId: string) => void;
  heightClass?: string;
  compact?: boolean;
}

export function SaudiAtlasMap({
  mosques,
  needs,
  contributions,
  theme,
  favorites,
  onToggleFavorite,
  userLocation,
  onLocationChange,
  selectedMosqueId,
  onSelectMosque,
  heightClass = 'h-[540px]',
  compact = false,
}: SaudiAtlasMapProps) {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [webglReady] = useState(() => isWebGLAvailable());
  const [map3D, setMap3D] = useState(false);
  const [showUrgentOnly, setShowUrgentOnly] = useState(false);
  const [pickMode, setPickMode] = useState(false);
  const [geoState, setGeoState] = useState<'idle' | 'loading' | 'granted' | 'denied' | 'unavailable'>('idle');
  const [geoMsg, setGeoMsg] = useState<string>('');
  const [activeMosqueId, setActiveMosqueId] = useState<string | null>(selectedMosqueId ?? null);

  useEffect(() => {
    if (selectedMosqueId) setActiveMosqueId(selectedMosqueId);
  }, [selectedMosqueId]);

  const filteredMosques = useMemo(() => {
    return mosques.filter((m) => {
      if (!m.active) return false;
      if (!showUrgentOnly) return true;
      return getMosqueStats(m.id, needs, contributions).urgentCount > 0;
    });
  }, [mosques, needs, contributions, showUrgentOnly]);

  const mosquesGeoJson = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: filteredMosques.map((m) => {
        const stats = getMosqueStats(m.id, needs, contributions);
        return {
          type: 'Feature' as const,
          properties: {
            id: m.id,
            name: m.name,
            city: m.city,
            district: m.district,
            urgentCount: stats.urgentCount,
            fundingPct: stats.fundingPct,
            hasUrgent: stats.urgentCount > 0 ? 1 : 0,
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [m.lng, m.lat],
          },
        };
      }),
    };
  }, [filteredMosques, needs, contributions]);

  // Initialize MapLibre GL JS strictly from local GeoJSON assets
  useEffect(() => {
    if (!webglReady || !containerRef.current) return;

    const isDark = theme === 'dark';
    const map = new maplibregl.Map({
      container: containerRef.current,
      center: [43.2, 22.8],
      zoom: 5.1,
      minZoom: 4,
      maxZoom: 15,
      pitch: 0,
      attributionControl: false,
      style: {
        version: 8,
        sources: {
          arabia: { type: 'geojson', data: absoluteAssetUrl('geo/arabia-countries.geojson') },
          regions: { type: 'geojson', data: absoluteAssetUrl('geo/saudi-regions.geojson') },
          corridors: { type: 'geojson', data: absoluteAssetUrl('geo/saudi-corridors.geojson') },
          mosques: {
            type: 'geojson',
            data: mosquesGeoJson,
            cluster: true,
            clusterMaxZoom: 10,
            clusterRadius: 42,
          },
        },
        layers: [
          {
            id: 'sea-bg',
            type: 'background',
            paint: {
              'background-color': isDark ? '#0E1917' : '#DAE5E8',
            },
          },
          {
            id: 'neighbors-fill',
            type: 'fill',
            source: 'arabia',
            filter: ['!=', ['get', 'isSaudi'], true],
            paint: {
              'fill-color': isDark ? '#17221E' : '#EAE4D7',
              'fill-outline-color': isDark ? '#283A33' : '#D5CCB9',
            },
          },
          {
            id: 'saudi-fill',
            type: 'fill',
            source: 'arabia',
            filter: ['==', ['get', 'isSaudi'], true],
            paint: {
              'fill-color': isDark ? '#1D2D27' : '#F6F0E4',
              'fill-outline-color': isDark ? '#C2A26B' : '#234E3F',
            },
          },
          {
            id: 'saudi-border',
            type: 'line',
            source: 'arabia',
            filter: ['==', ['get', 'isSaudi'], true],
            paint: {
              'line-color': isDark ? '#C2A26B' : '#234E3F',
              'line-width': 2.2,
              'line-opacity': 0.8,
            },
          },
          {
            id: 'regions-3d',
            type: 'fill-extrusion',
            source: 'regions',
            paint: {
              'fill-extrusion-color': isDark ? '#27473B' : '#3A6B58',
              'fill-extrusion-height': 0,
              'fill-extrusion-opacity': 0.22,
            },
          },
          {
            id: 'corridors-line',
            type: 'line',
            source: 'corridors',
            paint: {
              'line-color': '#C2A26B',
              'line-width': 1.5,
              'line-dasharray': [2, 2],
              'line-opacity': 0.65,
            },
          },
          {
            id: 'clusters',
            type: 'circle',
            source: 'mosques',
            filter: ['has', 'point_count'],
            paint: {
              'circle-color': [
                'step',
                ['get', 'point_count'],
                '#3A6B58',
                6,
                '#234E3F',
                15,
                '#C2A26B',
              ],
              'circle-radius': ['step', ['get', 'point_count'], 18, 6, 22, 15, 26],
              'circle-stroke-width': 2.5,
              'circle-stroke-color': '#FFFCF5',
            },
          },
          {
            id: 'mosque-urgent-halo',
            type: 'circle',
            source: 'mosques',
            filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'hasUrgent'], 1]],
            paint: {
              'circle-radius': 15,
              'circle-color': '#B44338',
              'circle-opacity': 0.24,
            },
          },
          {
            id: 'mosque-points',
            type: 'circle',
            source: 'mosques',
            filter: ['!', ['has', 'point_count']],
            paint: {
              'circle-color': [
                'case',
                ['==', ['get', 'hasUrgent'], 1],
                '#B44338',
                '#234E3F',
              ],
              'circle-radius': 8.5,
              'circle-stroke-width': 2.5,
              'circle-stroke-color': '#FFFCF5',
            },
          },
        ],
      },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-left');

    // Static crisp Arabic city labels rendered cleanly as DOM markers (zero external glyph server)
    Object.entries(SAUDI_CITY_CENTERS).forEach(([cityName, coords]) => {
      const labelEl = document.createElement('div');
      labelEl.className =
        'pointer-events-none rounded-full px-2 py-0.5 text-[10px] font-bold shadow-sm border ' +
        (isDark
          ? 'bg-[#151E1A]/85 text-[#E5CFA9] border-[#C2A26B]/40'
          : 'bg-[#FFFCF5]/90 text-[#234E3F] border-[#234E3F]/20');
      labelEl.textContent = cityName;
      new maplibregl.Marker({ element: labelEl, anchor: 'bottom' })
        .setLngLat([coords.lng, coords.lat + 0.16])
        .addTo(map);
    });

    map.on('click', 'clusters', async (e) => {
      const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
      const clusterId = features[0]?.properties?.cluster_id;
      const source = map.getSource('mosques') as maplibregl.GeoJSONSource | undefined;
      if (!source || clusterId === undefined) return;
      try {
        const zoom = await source.getClusterExpansionZoom(clusterId);
        const coords = (features[0].geometry as GeoJSON.Point).coordinates as [number, number];
        map.easeTo({ center: coords, zoom });
      } catch {
        // Ignore cluster zoom failures
      }
    });

    map.on('click', 'mosque-points', (e) => {
      const id = e.features?.[0]?.properties?.id as string | undefined;
      if (!id) return;
      setActiveMosqueId(id);
      onSelectMosque?.(id);
      const coords = (e.features?.[0]?.geometry as GeoJSON.Point).coordinates as [number, number];
      map.flyTo({ center: coords, zoom: Math.max(map.getZoom(), 9.8), essential: true });
    });

    map.on('mouseenter', 'clusters', () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', 'clusters', () => {
      map.getCanvas().style.cursor = '';
    });
    map.on('mouseenter', 'mosque-points', () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', 'mosque-points', () => {
      map.getCanvas().style.cursor = '';
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [webglReady, theme]);

  // Update GeoJSON data dynamically when mosques/needs/filter change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const source = map.getSource('mosques') as maplibregl.GeoJSONSource | undefined;
      if (source) source.setData(mosquesGeoJson as GeoJSON.FeatureCollection);
    };
    if (map.isStyleLoaded()) apply();
    else map.once('load', apply);
  }, [mosquesGeoJson]);

  // 3D Extruded Map Mode toggle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      map.easeTo({ pitch: map3D ? 48 : 0, bearing: map3D ? -14 : 0, duration: 550 });
      if (map.getLayer('regions-3d')) {
        map.setPaintProperty('regions-3d', 'fill-extrusion-height', map3D ? ['get', 'height'] : 0);
      }
    };
    if (map.isStyleLoaded()) apply();
    else map.once('load', apply);
  }, [map3D]);

  // Fly to selected mosque from list
  useEffect(() => {
    if (!selectedMosqueId || !mapRef.current) return;
    const target = mosques.find((m) => m.id === selectedMosqueId);
    if (!target) return;
    mapRef.current.flyTo({ center: [target.lng, target.lat], zoom: Math.max(mapRef.current.getZoom(), 9.6) });
  }, [selectedMosqueId, mosques]);

  // Map click when manual pickMode is active
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const onClick = (e: maplibregl.MapMouseEvent) => {
      if (!pickMode) return;
      onLocationChange({
        lat: Number(e.lngLat.lat.toFixed(4)),
        lng: Number(e.lngLat.lng.toFixed(4)),
        label: 'موقع مختار على الخريطة',
        source: 'manual',
      });
      setPickMode(false);
      setGeoMsg('تم تحديد موقعك يدويًا على الخريطة.');
    };
    map.on('click', onClick);
    return () => {
      map.off('click', onClick);
    };
  }, [pickMode, onLocationChange]);

  // User location pin on MapLibre
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    if (!userLocation) return;
    const el = document.createElement('div');
    el.className = 'h-4 w-4 rounded-full border-2 border-white bg-[#C2A26B] shadow-[0_0_0_6px_rgba(194,162,107,0.35)]';
    userMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([userLocation.lng, userLocation.lat])
      .addTo(map);
  }, [userLocation]);

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGeoState('unavailable');
      setGeoMsg('المتصفح أو الجهاز لا يدعم خدمة تحديد الموقع؛ يمكنك اختيار المدينة يدويًا.');
      return;
    }
    if (!window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      setGeoState('unavailable');
      setGeoMsg('يتطلب تحديد الموقع الجغرافي اتصالاً آمناً (HTTPS أو localhost). اختر المدينة يدويًا.');
      return;
    }

    setGeoState('loading');
    setGeoMsg('جاري طلب إذن الموقع الجغرافي...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'موقعي الحالي (GPS)',
          source: 'gps' as const,
        };
        onLocationChange(loc);
        setGeoState('granted');
        setGeoMsg('تم تحديد موقعك الفعلي بنجاح.');
        mapRef.current?.flyTo({ center: [loc.lng, loc.lat], zoom: 6.4 });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeoState('denied');
          setGeoMsg('تم رفض إذن الموقع الجغرافي. يمكنك اختيار مدينة أو النقر على الخريطة يدويًا.');
        } else {
          setGeoState('unavailable');
          setGeoMsg('تعذر التقاط إشارة الموقع حاليًا (أو دون اتصال). اختر مدينتك يدويًا.');
        }
      },
      { enableHighAccuracy: false, timeout: 6500, maximumAge: 60_000 },
    );
  };

  const handleRecenter = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.flyTo({ center: [userLocation.lng, userLocation.lat], zoom: 9.2 });
    } else if (mapRef.current) {
      mapRef.current.flyTo({ center: [43.2, 22.8], zoom: 5.1 });
    }
  };

  const activeMosque = useMemo(
    () => mosques.find((m) => m.id === activeMosqueId) ?? null,
    [mosques, activeMosqueId],
  );
  const activeStats = activeMosque ? getMosqueStats(activeMosque.id, needs, contributions) : null;
  const activeDistance =
    activeMosque && userLocation
      ? estimateDistances(userLocation, { lat: activeMosque.lat, lng: activeMosque.lng })
      : null;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl surface-card p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="primary" onClick={handleRequestGps} disabled={geoState === 'loading'}>
            <Crosshair className="h-4 w-4" />
            {geoState === 'loading' ? 'جاري التحديد...' : 'تحديد موقعي الفعلي'}
          </Button>
          <Button size="sm" variant="secondary" onClick={handleRecenter}>
            <Navigation className="h-4 w-4" />
            العودة لموقعي
          </Button>
          <select
            aria-label="اختيار موقع يدوي حسب المدينة"
            value={userLocation?.source === 'manual' ? userLocation.label : ''}
            onChange={(e) => {
              const city = e.target.value;
              if (!city) return;
              const center = SAUDI_CITY_CENTERS[city];
              if (!center) return;
              onLocationChange({ ...center, label: city, source: 'manual' });
              mapRef.current?.flyTo({ center: [center.lng, center.lat], zoom: 9.2 });
              setGeoMsg(`تم ضبط الموقع يدويًا على ${city}.`);
            }}
            className="rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-1.5 text-xs font-medium text-[var(--ammar-ink)]"
          >
            <option value="">اختر المدينة يدويًا...</option>
            {Object.keys(SAUDI_CITY_CENTERS).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {webglReady && (
            <Button
              size="sm"
              variant={pickMode ? 'gold' : 'outline'}
              onClick={() => setPickMode((v) => !v)}
            >
              <MapPin className="h-4 w-4" />
              {pickMode ? 'انقر على الخريطة الآن' : 'تحديد من الخريطة'}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={showUrgentOnly ? 'danger' : 'outline'}
            onClick={() => setShowUrgentOnly((v) => !v)}
          >
            <Flame className="h-4 w-4" />
            {showUrgentOnly ? 'الكل' : 'العاجلة فقط'}
          </Button>
          {webglReady && (
            <Button size="sm" variant={map3D ? 'gold' : 'outline'} onClick={() => setMap3D((v) => !v)}>
              <Box className="h-4 w-4" />
              {map3D ? 'وضع 2D' : 'خريطة 3D'}
            </Button>
          )}
        </div>
      </div>

      {geoMsg && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--ammar-border-strong)] bg-[var(--ammar-surface-alt)] px-3.5 py-2 text-xs text-[var(--ammar-ink)]">
          <span>{geoMsg}</span>
          <span className="text-[11px] text-[var(--ammar-ink-muted)]">
            خريطة متجهة محلية تعمل دون إنترنت · المسافات التقديرية عبر الطرق تقريبية
          </span>
        </div>
      )}

      {/* Map Canvas or SVG Fallback */}
      <div className={`relative w-full overflow-hidden rounded-3xl border border-[var(--ammar-border)] ${heightClass}`}>
        {webglReady ? (
          <div ref={containerRef} className="h-full w-full" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--ammar-surface-alt)] p-4">
            <svg viewBox="0 0 500 380" className="h-full w-full max-w-2xl">
              <rect width="500" height="380" rx="20" fill="var(--ammar-bg)" />
              <path
                d="M110,95 L180,65 L270,95 L385,155 L425,215 L360,295 L235,320 L175,260 L130,175 Z"
                fill="rgba(35,78,63,0.12)"
                stroke="#234E3F"
                strokeWidth="2"
              />
              {filteredMosques.map((m) => {
                const x = ((m.lng - 34) / 18) * 380 + 60;
                const y = (1 - (m.lat - 16) / 16) * 300 + 40;
                const st = getMosqueStats(m.id, needs, contributions);
                return (
                  <g
                    key={m.id}
                    onClick={() => {
                      setActiveMosqueId(m.id);
                      onSelectMosque?.(m.id);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={m.id === activeMosqueId ? 8 : 5.5}
                      fill={st.urgentCount > 0 ? '#B44338' : '#234E3F'}
                      stroke="#FFFCF5"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}
            </svg>
            <p className="mt-1 text-xs text-[var(--ammar-ink-muted)]">
              وضع الخريطة التفاعلية المبسط (SVG محلي دون WebGL)
            </p>
          </div>
        )}

        {/* Quick City Jump Chips */}
        {!compact && (
          <div className="pointer-events-auto absolute right-3 top-3 flex flex-wrap gap-1.5 max-w-[75%]">
            {Object.entries(SAUDI_CITY_CENTERS).map(([city, center]) => (
              <button
                key={city}
                type="button"
                onClick={() => mapRef.current?.flyTo({ center: [center.lng, center.lat], zoom: 10.2 })}
                className="rounded-full border border-[var(--ammar-border)] bg-[var(--ammar-glass)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ammar-ink)] backdrop-blur-md hover:border-[var(--ammar-gold)] cursor-pointer transition"
              >
                {city}
              </button>
            ))}
          </div>
        )}

        {/* Offline / Illustrative Badge */}
        <div className="pointer-events-none absolute bottom-3 right-3 max-w-[calc(100%-1.5rem)] flex items-center gap-2 rounded-full bg-[var(--ammar-glass)] px-3 py-1 text-[11px] font-medium text-[var(--ammar-ink)] backdrop-blur-md border border-[var(--ammar-border)]">
          <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--ammar-gold)]" />
          <span className="truncate">بيانات جغرافية محلية · إحداثيات استعراضية غير متحققة ميدانيًا</span>
        </div>

        {/* Selected Mosque Floating Glass Card */}
        {activeMosque && activeStats && (
          <div className="absolute bottom-3 left-3 z-10 w-[calc(100%-1.5rem)] sm:w-80 rounded-3xl glass-panel p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-[var(--ammar-ink)]">{activeMosque.name}</h4>
                <p className="text-xs text-[var(--ammar-ink-muted)]">
                  {activeMosque.city} · حي {activeMosque.district}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {onToggleFavorite && (
                  <button
                    type="button"
                    aria-label="حفظ المسجد في المفضلة"
                    onClick={() => onToggleFavorite(activeMosque.id)}
                    className="rounded-xl p-1.5 hover:bg-[var(--ammar-surface-alt)] transition"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favorites.includes(activeMosque.id)
                          ? 'fill-[#B44338] text-[#B44338]'
                          : 'text-[var(--ammar-ink-muted)]'
                      }`}
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveMosqueId(null)}
                  className="rounded-xl px-2 py-1 text-xs text-[var(--ammar-ink-muted)] hover:bg-[var(--ammar-surface-alt)]"
                >
                  إغلاق
                </button>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-xl bg-[var(--ammar-surface-alt)] px-2.5 py-1.5">
                <span className="text-[var(--ammar-ink-muted)]">الإعمار الممول</span>
                <div className="font-bold text-[var(--ammar-ink)]">
                  {activeStats.fundingPct}% ({formatCurrency(activeStats.totalRaised)})
                </div>
              </div>
              <div className="rounded-xl bg-[var(--ammar-surface-alt)] px-2.5 py-1.5">
                <span className="text-[var(--ammar-ink-muted)]">احتياجات عاجلة</span>
                <div className="font-bold text-[#B44338] dark:text-[#F48B80]">
                  {activeStats.urgentCount} احتياج
                </div>
              </div>
            </div>

            {activeDistance && (
              <div className="mt-2 rounded-xl border border-[var(--ammar-border)] px-2.5 py-1.5 text-[11px] text-[var(--ammar-ink-muted)]">
                المسافة المباشرة:{' '}
                <strong className="text-[var(--ammar-ink)]">{activeDistance.directKm.toFixed(1)} كم</strong>
                {' · '}
                عبر الطرق (تقديري):{' '}
                <strong className="text-[var(--ammar-ink)]">~{activeDistance.approxRoadKm.toFixed(1)} كم</strong>
              </div>
            )}

            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                className="flex-1"
                onClick={() => navigate(`/mosques/${activeMosque.id}`)}
              >
                <Compass className="h-3.5 w-3.5" />
                صفحة المسجد
              </Button>
              <Button
                size="sm"
                variant="gold"
                onClick={() => navigate(`/studio?mosque=${activeMosque.id}`)}
              >
                عرض 3D
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
