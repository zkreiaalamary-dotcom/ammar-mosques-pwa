import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  GitCompare,
  Heart,
  LayoutGrid,
  List,
  Map as MapIcon,
  Search,
  Share2,
} from 'lucide-react';
import { PRIORITY_LABELS } from '@/db/seed';
import type { PriorityLevel } from '@/db/schema';
import { SaudiAtlasMap } from '@/components/map/SaudiAtlasMap';
import { SaudiMosque3D } from '@/components/three/SaudiMosque3D';
import { ShareModal } from '@/components/modals/ShareModal';
import { Button, Card, EmptyState, ProgressBar } from '@/components/ui/Primitives';
import { getMosqueStats, useAmmarStore } from '@/store/useAmmarStore';
import { scoreArabicMatch } from '@/utils/arabicSearch';
import { estimateDistances } from '@/utils/geo';
import { formatCurrency, mosqueImageUrl } from '@/utils/formatters';

type ViewMode = 'grid' | 'list' | 'map' | '3d';

export function ExplorePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const {
    mosques,
    needs,
    contributions,
    categories,
    settings,
    activeUserId,
    profiles,
    toggleFavoriteMosque,
    toggleCompareMosque,
    updateSettings,
    setUiOverlay,
  } = useAmmarStore();

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [selectedCity, setSelectedCity] = useState('الكل');
  const [selectedCategory, setSelectedCategory] = useState(params.get('category') ?? 'الكل');
  const [selectedPriority, setSelectedPriority] = useState<string>(params.get('priority') ?? 'الكل');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'nearest' | 'urgent' | 'progress'>('default');
  const [shareTargetId, setShareTargetId] = useState<string | null>(null);
  const [studioMosqueId, setStudioMosqueId] = useState('m01');

  const profile = profiles[activeUserId] ?? {
    favorites: [],
    savedNeeds: [],
    viewedMosques: [],
    compareMosques: [],
  };

  const cities = useMemo(
    () => ['الكل', ...Array.from(new Set(mosques.map((m) => m.city)))],
    [mosques],
  );

  const filteredMosques = useMemo(() => {
    let list = mosques.filter((m) => m.active);

    if (selectedCity !== 'الكل') {
      list = list.filter((m) => m.city === selectedCity);
    }

    if (onlyFavorites) {
      list = list.filter((m) => profile.favorites.includes(m.id));
    }

    if (selectedCategory !== 'الكل') {
      list = list.filter((m) =>
        needs.some((n) => n.mosqueId === m.id && n.published && n.category === selectedCategory),
      );
    }

    if (selectedPriority !== 'الكل') {
      list = list.filter((m) =>
        needs.some(
          (n) =>
            n.mosqueId === m.id &&
            n.published &&
            n.executionStage === 'open' &&
            n.priority === (selectedPriority as PriorityLevel),
        ),
      );
    }

    if (query.trim()) {
      list = list
        .map((m) => {
          const mNeeds = needs
            .filter((n) => n.mosqueId === m.id && n.published)
            .map((n) => `${n.title} ${n.category}`)
            .join(' ');
          return {
            m,
            score: scoreArabicMatch(query, [m.name, m.city, m.district, m.description, mNeeds]),
          };
        })
        .filter((x) => x.score > 12)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.m);
    }

    if (sortBy === 'nearest' && settings.manualLocation) {
      const loc = settings.manualLocation;
      list = [...list].sort((a, b) => {
        const da = estimateDistances(loc, { lat: a.lat, lng: a.lng })?.directKm ?? 9999;
        const db = estimateDistances(loc, { lat: b.lat, lng: b.lng })?.directKm ?? 9999;
        return da - db;
      });
    } else if (sortBy === 'urgent') {
      list = [...list].sort(
        (a, b) =>
          getMosqueStats(b.id, needs, contributions).urgentCount -
          getMosqueStats(a.id, needs, contributions).urgentCount,
      );
    } else if (sortBy === 'progress') {
      list = [...list].sort(
        (a, b) =>
          getMosqueStats(b.id, needs, contributions).fundingPct -
          getMosqueStats(a.id, needs, contributions).fundingPct,
      );
    }

    return list;
  }, [
    mosques,
    needs,
    contributions,
    selectedCity,
    selectedCategory,
    selectedPriority,
    onlyFavorites,
    query,
    sortBy,
    profile.favorites,
    settings.manualLocation,
  ]);

  const recentlyViewed = useMemo(
    () =>
      profile.viewedMosques
        .map((id) => mosques.find((m) => m.id === id))
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
        .slice(0, 5),
    [profile.viewedMosques, mosques],
  );

  const shareMosque = mosques.find((m) => m.id === shareTargetId);

  return (
    <div className="space-y-6">
      {/* Header & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display-ar text-2xl sm:text-3xl font-bold text-[var(--ammar-ink)]">
            استكشاف مساجد المملكة
          </h1>
          <p className="text-xs text-[var(--ammar-ink-muted)]">
            عرض {filteredMosques.length} من أصل {mosques.length} مسجدًا تجريبيًا · ابحث أو قارن أو استعرض بالنموذج ثلاثي الأبعاد
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] p-1">
            {(
              [
                ['grid', LayoutGrid, 'شبكة'],
                ['list', List, 'قائمة'],
                ['map', MapIcon, 'خريطة'],
                ['3d', Box, 'عرض 3D'],
              ] as const
            ).map(([mode, Icon, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  viewMode === mode
                    ? 'bg-[var(--ammar-primary)] text-white'
                    : 'text-[var(--ammar-ink-muted)] hover:text-[var(--ammar-ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {profile.compareMosques.length > 0 && (
            <Button size="sm" variant="gold" onClick={() => setUiOverlay('compareDrawerOpen', true)}>
              <GitCompare className="h-4 w-4" />
              مقارنة ({profile.compareMosques.length})
            </Button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[var(--ammar-ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالمسجد أو الحي أو نوع الاحتياج..."
              className="w-full rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] py-2.5 pr-9 pl-3 text-xs text-[var(--ammar-ink)]"
            />
          </div>

          <select
            aria-label="تصفية حسب المدينة"
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2.5 text-xs font-semibold text-[var(--ammar-ink)]"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                المدينة: {c}
              </option>
            ))}
          </select>

          <select
            aria-label="تصفية حسب التصنيف"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2.5 text-xs font-semibold text-[var(--ammar-ink)]"
          >
            <option value="الكل">التصنيف: الكل</option>
            {Object.keys(categories).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="تصفية حسب الأولوية"
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2.5 text-xs font-semibold text-[var(--ammar-ink)]"
          >
            <option value="الكل">الأولوية: الكل</option>
            {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
                onlyFavorites
                  ? 'border-[#B44338] bg-[#B44338]/12 text-[#B44338]'
                  : 'border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink-muted)]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
              المفضلة ({profile.favorites.length})
            </button>

            <select
              aria-label="ترتيب المساجد"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-full border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-1 text-xs font-semibold text-[var(--ammar-ink)]"
            >
              <option value="default">الترتيب الافتراضي</option>
              <option value="urgent">الأكثر احتياجات عاجلة</option>
              <option value="progress">الأعلى تمويلاً</option>
              <option value="nearest">الأقرب لموقعي</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCity('الكل');
              setSelectedCategory('الكل');
              setSelectedPriority('الكل');
              setOnlyFavorites(false);
              setSortBy('default');
            }}
            className="text-xs font-semibold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)] hover:underline cursor-pointer"
          >
            مسح الفلاتر
          </button>
        </div>
      </Card>

      {/* Recently Viewed Chips */}
      {recentlyViewed.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-[var(--ammar-ink-muted)]">شاهدتها مؤخرًا:</span>
          {recentlyViewed.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => navigate(`/mosques/${m.id}`)}
              className="rounded-full border border-[var(--ammar-border)] bg-[var(--ammar-surface)] px-3 py-1 text-xs font-medium text-[var(--ammar-ink)] hover:border-[var(--ammar-gold)] cursor-pointer"
            >
              {m.name} ({m.city})
            </button>
          ))}
        </div>
      )}

      {/* View Content */}
      {viewMode === 'map' ? (
        <SaudiAtlasMap
          mosques={filteredMosques}
          needs={needs}
          contributions={contributions}
          theme={settings.theme}
          favorites={profile.favorites}
          onToggleFavorite={toggleFavoriteMosque}
          userLocation={settings.manualLocation}
          onLocationChange={(loc) => updateSettings({ manualLocation: loc })}
        />
      ) : viewMode === '3d' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="اختر مسجدًا للاستكشاف ثلاثي الأبعاد"
              value={studioMosqueId}
              onChange={(e) => setStudioMosqueId(e.target.value)}
              className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ammar-ink)]"
            >
              {filteredMosques.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.city}
                </option>
              ))}
            </select>
            <Button size="sm" variant="gold" onClick={() => navigate(`/studio?mosque=${studioMosqueId}`)}>
              فتح الاستوديو الكامل
            </Button>
          </div>
          <SaudiMosque3D
            mosqueName={mosques.find((m) => m.id === studioMosqueId)?.name ?? 'المسجد'}
            needs={needs.filter((n) => n.mosqueId === studioMosqueId && n.published)}
            selectedZone={null}
            onSelectZone={() => navigate(`/studio?mosque=${studioMosqueId}`)}
            lighting={settings.theme === 'dark' ? 'night' : 'day'}
            interiorMode={false}
            showHotspots
            visualState="live"
            cinematicTour={false}
            quality={settings.quality}
            motionEnabled={settings.motion}
            heightClass="h-[500px]"
          />
        </div>
      ) : filteredMosques.length === 0 ? (
        <EmptyState
          title="لا توجد مساجد مطابقة للبحث الحالي"
          description="جرب توسيع نطاق المدينة أو مسح بعض الفلاتر لعرض جميع المساجد."
        />
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'space-y-3'
          }
        >
          {filteredMosques.map((m) => {
            const st = getMosqueStats(m.id, needs, contributions);
            const isFav = profile.favorites.includes(m.id);
            const isCompare = profile.compareMosques.includes(m.id);
            const dist = settings.manualLocation
              ? estimateDistances(settings.manualLocation, { lat: m.lat, lng: m.lng })
              : null;

            return (
              <Card
                key={m.id}
                className={`overflow-hidden ${
                  viewMode === 'list' ? 'flex flex-col sm:flex-row' : 'flex flex-col justify-between'
                }`}
              >
                <div className={viewMode === 'list' ? 'sm:w-56 shrink-0 relative' : 'relative h-44'}>
                  <img
                    src={mosqueImageUrl(m.imageKey)}
                    alt={m.name}
                    className="h-full w-full object-cover"
                  />
                  {st.urgentCount > 0 && (
                    <span className="absolute right-3 top-3 rounded-full bg-[#B44338] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      {st.urgentCount} عاجل
                    </span>
                  )}
                </div>

                <div className="flex-1 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[var(--ammar-ink)]">{m.name}</h3>
                        <p className="text-xs text-[var(--ammar-ink-muted)]">
                          {m.city} · حي {m.district} · سعة {m.capacity} مصلٍ
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="حفظ في المفضلة"
                          onClick={() => toggleFavoriteMosque(m.id)}
                          className="rounded-xl p-1.5 hover:bg-[var(--ammar-surface-alt)] cursor-pointer"
                        >
                          <Heart className={`h-4 w-4 ${isFav ? 'fill-[#B44338] text-[#B44338]' : 'text-[var(--ammar-ink-muted)]'}`} />
                        </button>
                        <button
                          type="button"
                          aria-label="إضافة للمقارنة"
                          onClick={() => toggleCompareMosque(m.id)}
                          className={`rounded-xl p-1.5 hover:bg-[var(--ammar-surface-alt)] cursor-pointer ${
                            isCompare ? 'text-[var(--ammar-gold)]' : 'text-[var(--ammar-ink-muted)]'
                          }`}
                        >
                          <GitCompare className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="مشاركة"
                          onClick={() => setShareTargetId(m.id)}
                          className="rounded-xl p-1.5 text-[var(--ammar-ink-muted)] hover:bg-[var(--ammar-surface-alt)] cursor-pointer"
                        >
                          <Share2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {dist && (
                      <p className="text-[11px] font-semibold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                        المسافة المباشرة: {dist.directKm.toFixed(1)} كم (~{dist.approxRoadKm.toFixed(1)} كم عبر الطرق تقديريًا)
                      </p>
                    )}

                    <div className="flex items-center justify-between text-xs text-[var(--ammar-ink-muted)]">
                      <span>الاحتياجات: {st.totalNeeds} (منجز: {st.completedCount})</span>
                      <span className="font-bold text-[var(--ammar-ink)]">{formatCurrency(st.totalRaised)}</span>
                    </div>
                    <ProgressBar value={st.totalRaised} max={st.totalCost} />
                  </div>

                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={() => navigate(`/mosques/${m.id}`)}>
                      صفحة المسجد
                    </Button>
                    <Button size="sm" variant="gold" onClick={() => navigate(`/studio?mosque=${m.id}`)}>
                      نموذج 3D
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ShareModal
        open={Boolean(shareMosque)}
        onOpenChange={(v) => !v && setShareTargetId(null)}
        title={shareMosque?.name ?? ''}
        summary={
          shareMosque
            ? `${shareMosque.name} في حي ${shareMosque.district} — ${shareMosque.city} (بيانات عرض تجريبية في عمّار)`
            : ''
        }
        urlPath={shareMosque ? `/mosques/${shareMosque.id}` : '/'}
      />
    </div>
  );
}
