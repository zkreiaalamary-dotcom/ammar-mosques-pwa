import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, Flame, MapPin } from 'lucide-react';
import { SaudiAtlasMap } from '@/components/map/SaudiAtlasMap';
import { Button, Card, ProgressBar } from '@/components/ui/Primitives';
import { getMosqueStats, useAmmarStore } from '@/store/useAmmarStore';
import { estimateDistances } from '@/utils/geo';

export function MapAtlasPage() {
  const navigate = useNavigate();
  const {
    mosques,
    needs,
    contributions,
    settings,
    activeUserId,
    profiles,
    toggleFavoriteMosque,
    updateSettings,
  } = useAmmarStore();

  const [selectedCity, setSelectedCity] = useState('الكل');
  const [focusedMosqueId, setFocusedMosqueId] = useState<string | null>(null);
  const profile = profiles[activeUserId] ?? { favorites: [], savedNeeds: [], viewedMosques: [], compareMosques: [] };

  const citySummary = useMemo(() => {
    const map = new Map<string, { count: number; urgent: number; raised: number; cost: number }>();
    for (const m of mosques) {
      const st = getMosqueStats(m.id, needs, contributions);
      const cur = map.get(m.city) ?? { count: 0, urgent: 0, raised: 0, cost: 0 };
      map.set(m.city, {
        count: cur.count + 1,
        urgent: cur.urgent + st.urgentCount,
        raised: cur.raised + st.totalRaised,
        cost: cur.cost + st.totalCost,
      });
    }
    return Array.from(map.entries());
  }, [mosques, needs, contributions]);

  const listMosques = useMemo(() => {
    const base = selectedCity === 'الكل' ? mosques : mosques.filter((m) => m.city === selectedCity);
    if (!settings.manualLocation) return base;
    const loc = settings.manualLocation;
    return [...base].sort((a, b) => {
      const da = estimateDistances(loc, { lat: a.lat, lng: a.lng })?.directKm ?? 9999;
      const db = estimateDistances(loc, { lat: b.lat, lng: b.lng })?.directKm ?? 9999;
      return da - db;
    });
  }, [mosques, selectedCity, settings.manualLocation]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display-ar text-2xl sm:text-3xl font-bold text-[var(--ammar-ink)]">
            أطلس مساجد السعودية التفاعلي
          </h1>
          <p className="text-xs text-[var(--ammar-ink-muted)]">
            خريطة متجهة محلية تعمل دون اتصال بالإنترنت مع دعم تحديد الموقع الفعلي والوضع ثلاثي الأبعاد
          </p>
        </div>
        <Button variant="gold" onClick={() => navigate('/studio')}>
          الانتقال لاستوديو 3D
        </Button>
      </div>

      {/* Regional Statistics Bar */}
      <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedCity('الكل')}
          className={`shrink-0 rounded-2xl border px-4 py-2.5 text-right text-xs transition cursor-pointer ${
            selectedCity === 'الكل'
              ? 'border-[var(--ammar-primary)] bg-[var(--ammar-primary)] text-white'
              : 'surface-card text-[var(--ammar-ink)]'
          }`}
        >
          <div className="font-bold">جميع المدن</div>
          <div className="text-[11px] opacity-85">{mosques.length} مسجدًا</div>
        </button>
        {citySummary.map(([city, info]) => (
          <button
            key={city}
            type="button"
            onClick={() => setSelectedCity(city)}
            className={`shrink-0 rounded-2xl border px-4 py-2.5 text-right text-xs transition cursor-pointer ${
              selectedCity === city
                ? 'border-[var(--ammar-primary)] bg-[var(--ammar-primary)] text-white'
                : 'surface-card text-[var(--ammar-ink)]'
            }`}
          >
            <div className="font-bold">{city}</div>
            <div className="text-[11px] opacity-85">
              {info.count} مساجد · {info.urgent} عاجل
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <SaudiAtlasMap
            mosques={listMosques}
            needs={needs}
            contributions={contributions}
            theme={settings.theme}
            favorites={profile.favorites}
            onToggleFavorite={toggleFavoriteMosque}
            userLocation={settings.manualLocation}
            onLocationChange={(loc) => updateSettings({ manualLocation: loc })}
            selectedMosqueId={focusedMosqueId}
            onSelectMosque={setFocusedMosqueId}
            heightClass="h-[520px]"
          />
        </div>

        {/* Synchronized Sidebar Mosque List */}
        <Card className="lg:col-span-4 p-4 flex flex-col max-h-[580px]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--ammar-ink)]">
              القائمة المتزامنة ({listMosques.length})
            </h2>
            {settings.manualLocation && (
              <span className="text-[11px] font-semibold text-[var(--ammar-gold)]">مرتب حسب الأقرب</span>
            )}
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto pl-1">
            {listMosques.map((m) => {
              const st = getMosqueStats(m.id, needs, contributions);
              const dist = settings.manualLocation
                ? estimateDistances(settings.manualLocation, { lat: m.lat, lng: m.lng })
                : null;
              const active = focusedMosqueId === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => setFocusedMosqueId(m.id)}
                  className={`rounded-2xl border p-3 transition cursor-pointer ${
                    active
                      ? 'border-[var(--ammar-gold)] bg-[var(--ammar-surface-alt)]'
                      : 'border-[var(--ammar-border)] hover:border-[var(--ammar-border-strong)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[var(--ammar-ink)]">{m.name}</div>
                      <div className="text-[11px] text-[var(--ammar-ink-muted)]">
                        {m.city} · {m.district}
                      </div>
                    </div>
                    {st.urgentCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#B44338]/12 px-2 py-0.5 text-[10px] font-bold text-[#B44338]">
                        <Flame className="h-3 w-3" />
                        {st.urgentCount}
                      </span>
                    )}
                  </div>
                  {dist && (
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                      <MapPin className="h-3 w-3" />
                      <span>{dist.directKm.toFixed(1)} كم مباشرة</span>
                    </div>
                  )}
                  <div className="mt-2">
                    <ProgressBar value={st.totalRaised} max={st.totalCost} showLabel={false} height="h-1.5" />
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/mosques/${m.id}`);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)] hover:underline cursor-pointer"
                    >
                      <Compass className="h-3 w-3" />
                      صفحة المسجد
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
