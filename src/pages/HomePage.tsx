import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Box,
  Compass,
  Flame,
  Heart,
  MapPin,
  MoonStar,
  Play,
  Search,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Layers,
} from 'lucide-react';
import type { LightingPreset, MosqueZoneId, Need } from '@/db/schema';
import { ZONE_LABELS } from '@/db/seed';
import { SaudiMosque3D } from '@/components/three/SaudiMosque3D';
import { BeforeAfterSlider } from '@/components/ui/BeforeAfterSlider';
import { CategoryIcon } from '@/components/ui/CategoryIcons';
import { Button, Card, ExecutionBadge, PriorityBadge, ProgressBar } from '@/components/ui/Primitives';
import { ContributeModal } from '@/components/modals/ContributeModal';
import { InKindModal } from '@/components/modals/InKindModal';
import { getMosqueStats, getNeedRaisedAmount, useAmmarStore } from '@/store/useAmmarStore';
import { estimateDistances } from '@/utils/geo';
import { formatCurrency, formatNumber, mosqueImageUrl } from '@/utils/formatters';

export function HomePage() {
  const navigate = useNavigate();
  const {
    mosques,
    needs,
    contributions,
    categories,
    settings,
    activeUserId,
    profiles,
    toggleFavoriteMosque,
    updateSettings,
    setUiOverlay,
  } = useAmmarStore();

  const [heroMosqueId, setHeroMosqueId] = useState('m01');
  const [heroZone, setHeroZone] = useState<MosqueZoneId | null>(null);
  const [heroLighting, setHeroLighting] = useState<LightingPreset>(
    settings.theme === 'dark' ? 'night' : 'morning',
  );
  const [heroInterior, setHeroInterior] = useState(false);
  const [heroTour, setHeroTour] = useState(false);

  const [contributeNeed, setContributeNeed] = useState<Need | null>(null);
  const [inKindNeed, setInKindNeed] = useState<Need | null>(null);

  const heroMosque = mosques.find((m) => m.id === heroMosqueId) ?? mosques[0];
  const heroMosqueNeeds = useMemo(
    () => needs.filter((n) => n.mosqueId === heroMosque?.id && n.published),
    [needs, heroMosque?.id],
  );
  const profile = profiles[activeUserId] ?? {
    favorites: [],
    savedNeeds: [],
    viewedMosques: [],
    compareMosques: [],
  };

  // Live computed metrics from IndexedDB state
  const liveStats = useMemo(() => {
    const publishedNeeds = needs.filter((n) => n.published);
    const completed = publishedNeeds.filter((n) => n.executionStage === 'completed').length;
    const totalRaised = contributions
      .filter((c) => c.status === 'succeeded')
      .reduce((acc, c) => acc + c.amount, 0);
    return {
      mosques: mosques.filter((m) => m.active).length,
      needs: publishedNeeds.length,
      completed,
      totalRaised,
    };
  }, [mosques, needs, contributions]);

  // Urgent needs showcase
  const urgentNeeds = useMemo(() => {
    return needs
      .filter((n) => n.published && n.executionStage === 'open')
      .sort((a, b) => {
        const order = { critical: 0, high: 1, medium: 2, normal: 3 };
        return order[a.priority] - order[b.priority];
      })
      .slice(0, 6);
  }, [needs]);

  // Nearby mosques sorted by location if available, else featured cities
  const nearbyMosques = useMemo(() => {
    const loc = settings.manualLocation;
    const list = mosques.filter((m) => m.active);
    if (loc) {
      return [...list]
        .sort((a, b) => {
          const da = estimateDistances(loc, { lat: a.lat, lng: a.lng })?.directKm ?? 9999;
          const db = estimateDistances(loc, { lat: b.lat, lng: b.lng })?.directKm ?? 9999;
          return da - db;
        })
        .slice(0, 4);
    }
    return [mosques[0], mosques[6], mosques[10], mosques[15]].filter(Boolean);
  }, [mosques, settings.manualLocation]);

  // Personalized recommendations based on viewed/favorite mosques & contributions
  const recommendedNeeds = useMemo(() => {
    const favCities = new Set(
      mosques.filter((m) => profile.favorites.includes(m.id)).map((m) => m.city),
    );
    return needs
      .filter((n) => n.published && n.executionStage === 'open')
      .filter((n) => {
        const m = mosques.find((item) => item.id === n.mosqueId);
        return m ? favCities.has(m.city) : false;
      })
      .slice(0, 3);
  }, [needs, mosques, profile.favorites]);

  const selectedZoneNeed = useMemo(() => {
    if (!heroZone) return null;
    return heroMosqueNeeds.find((n) => n.zone === heroZone) ?? null;
  }, [heroZone, heroMosqueNeeds]);

  return (
    <div className="space-y-10">
      {/* Ramadan Seasonal Banner */}
      {settings.season === 'ramadan' && (
        <section className="relative overflow-hidden rounded-3xl border border-[#C2A26B]/50 bg-gradient-to-l from-[#1B3E32] via-[#234E3F] to-[#152F26] p-5 text-[#FFFCF5] shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C2A26B]/20 text-[#E5CFA9]">
                <MoonStar className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display-ar text-lg font-bold text-[#E5CFA9]">
                  وضع رمضان المبارك مُفعّل
                </h2>
                <p className="text-xs text-[#DCE9E3]">
                  إبراز احتياجات سقيا المياه والمصاحف والتبريد وتجهيزات الاعتكاف في المساجد (عرض موسمي).
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="gold" onClick={() => navigate('/explore?category=مياه')}>
                احتياجات السقيا والمصاحف
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-white/25 text-white hover:bg-white/10"
                onClick={() => updateSettings({ season: 'standard' })}
              >
                إيقاف الوضع الموسمي
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Sculptural Hero + Live 3D Interactive Mosque */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 min-w-0 flex flex-col justify-between space-y-6 surface-card rounded-3xl p-5 sm:p-8 arch-pattern">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--ammar-border-strong)] bg-[var(--ammar-surface-alt)] px-3 py-1 text-xs font-semibold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>تجربة معمارية 3D · تعمل دون إنترنت</span>
            </div>

            <h1 className="font-display-ar text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.45] text-[var(--ammar-ink)]">
              {settings.heroTitle}{' '}
              <span className="text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                {settings.heroHighlight}
              </span>
            </h1>

            <p className="text-sm leading-relaxed text-[var(--ammar-ink-muted)]">
              {settings.heroSubtitle}
            </p>

            {/* Quick Smart Search Trigger */}
            <button
              type="button"
              onClick={() => setUiOverlay('activeSearchOpen', true)}
              className="flex w-full items-center justify-between rounded-2xl border border-[var(--ammar-border-strong)] bg-[var(--ammar-surface-alt)] px-4 py-3 text-xs text-[var(--ammar-ink-muted)] hover:border-[var(--ammar-gold)] transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Search className="h-4 w-4 text-[var(--ammar-gold)]" />
                ابحث عن مسجد، حي، مكيفات، سقيا، مصاحف...
              </span>
              <span className="rounded-lg bg-[var(--ammar-surface)] px-2 py-0.5 text-[10px] font-bold">
                Ctrl+K
              </span>
            </button>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button size="lg" variant="primary" onClick={() => navigate('/explore')}>
                استكشف المساجد
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="gold" onClick={() => navigate('/studio')}>
                <Box className="h-4 w-4" />
                استوديو المسجد 3D
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate('/atlas')}>
                <Compass className="h-4 w-4" />
                أطلس الخريطة
              </Button>
            </div>
          </div>

          {/* Live IndexedDB Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 pt-4 border-t border-[var(--ammar-border)]">
            <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3">
              <div className="text-[11px] text-[var(--ammar-ink-muted)]">المساجد المسجلة</div>
              <div className="mt-0.5 text-lg font-bold text-[var(--ammar-ink)]">
                {formatNumber(liveStats.mosques)} مسجدًا
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3">
              <div className="text-[11px] text-[var(--ammar-ink-muted)]">إجمالي المساهمات</div>
              <div className="mt-0.5 text-lg font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                {formatCurrency(liveStats.totalRaised)}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3">
              <div className="text-[11px] text-[var(--ammar-ink-muted)]">الاحتياجات المنشورة</div>
              <div className="mt-0.5 text-lg font-bold text-[var(--ammar-ink)]">
                {formatNumber(liveStats.needs)} احتياج
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3">
              <div className="text-[11px] text-[var(--ammar-ink-muted)]">تم إعمارها وتنفيذها</div>
              <div className="mt-0.5 text-lg font-bold text-[#246A4D] dark:text-[#8EE0B9]">
                {formatNumber(liveStats.completed)} منجز
              </div>
            </div>
          </div>
        </div>

        {/* Interactive 3D Mosque Hero Viewport */}
        <div className="lg:col-span-7 min-w-0 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl surface-card px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <select
                aria-label="اختيار المسجد في المشهد ثلاثي الأبعاد"
                value={heroMosqueId}
                onChange={(e) => {
                  setHeroMosqueId(e.target.value);
                  setHeroZone(null);
                }}
                className="max-w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-1.5 text-xs font-bold text-[var(--ammar-ink)]"
              >
                {mosques.slice(0, 12).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.city}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                variant={heroInterior ? 'gold' : 'outline'}
                onClick={() => setHeroInterior((v) => !v)}
              >
                <Layers className="h-3.5 w-3.5" />
                {heroInterior ? 'المظهر الخارجي' : 'استكشاف الداخل'}
              </Button>
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  ['morning', Sunrise, 'الصباح'],
                  ['day', Sun, 'النهار'],
                  ['sunset', Sunset, 'الغروب'],
                  ['night', MoonStar, 'الليل'],
                ] as const
              ).map(([preset, Icon, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setHeroLighting(preset)}
                  title={label}
                  aria-label={`إضاءة ${label}`}
                  className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                    heroLighting === preset
                      ? 'bg-[var(--ammar-primary)] text-white'
                      : 'bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink-muted)] hover:text-[var(--ammar-ink)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
              <Button
                size="sm"
                variant={heroTour ? 'danger' : 'secondary'}
                onClick={() => setHeroTour((v) => !v)}
              >
                <Play className="h-3.5 w-3.5" />
                {heroTour ? 'إيقاف الجولة' : 'جولة سينمائية'}
              </Button>
            </div>
          </div>

          <div className="relative">
            <SaudiMosque3D
              mosqueName={heroMosque?.name ?? 'مسجد النور'}
              needs={heroMosqueNeeds}
              selectedZone={heroZone}
              onSelectZone={(z) => setHeroZone(z)}
              lighting={heroLighting}
              interiorMode={heroInterior}
              showHotspots
              visualState="live"
              cinematicTour={heroTour}
              onEndCinematicTour={() => setHeroTour(false)}
              quality={settings.quality}
              motionEnabled={settings.motion}
              heightClass="h-[400px] sm:h-[465px]"
            />

            {heroZone && (
              <div className="mt-3 rounded-2xl surface-card p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[var(--ammar-ink-muted)]">الجزء المحدد في النموذج:</div>
                  <div className="text-sm font-bold text-[var(--ammar-ink)]">
                    {ZONE_LABELS[heroZone]}
                    {selectedZoneNeed ? ` — ${selectedZoneNeed.title}` : ' (لا توجد أعطال مفتوحة حاليًا)'}
                  </div>
                </div>
                <div className="flex gap-2">
                  {selectedZoneNeed ? (
                    <>
                      <Button size="sm" variant="primary" onClick={() => setContributeNeed(selectedZoneNeed)}>
                        مساهمة فورية
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => navigate(`/needs/${selectedZoneNeed.id}`)}>
                        تفاصيل الاحتياج
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => navigate(`/mosques/${heroMosque.id}`)}>
                      فتح صفحة المسجد
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Categories Strip (17+ original categories) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[var(--ammar-ink)]">تصنيفات الاحتياجات</h2>
            <p className="text-xs text-[var(--ammar-ink-muted)]">
              جميع تصنيفات العناية بالمساجد ومرافقها مترابطة مع خريطة المسجد ثلاثية الأبعاد
            </p>
          </div>
          <Link to="/explore" className="text-xs font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)] hover:underline">
            عرض الكل
          </Link>
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
          {Object.keys(categories).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => navigate(`/explore?category=${encodeURIComponent(cat)}`)}
              className="flex shrink-0 items-center gap-2 rounded-2xl surface-card px-4 py-2.5 text-xs font-semibold text-[var(--ammar-ink)] hover:border-[var(--ammar-gold)] transition cursor-pointer"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--ammar-surface-alt)] text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                <CategoryIcon category={cat} className="h-4 w-4" />
              </span>
              <span>{cat}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Urgent Needs Showcase */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-[#B44338]" />
            <div>
              <h2 className="text-xl font-bold text-[var(--ammar-ink)]">الاحتياجات العاجلة</h2>
              <p className="text-xs text-[var(--ammar-ink-muted)]">
                احتياجات ذات أولوية قصوى تتحدث أرقامها فور كل مساهمة
              </p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={() => navigate('/explore?priority=critical')}>
            جميع العاجلة
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {urgentNeeds.map((need) => {
            const m = mosques.find((item) => item.id === need.mosqueId);
            const raised = getNeedRaisedAmount(need.id, contributions);
            return (
              <Card key={need.id} className="p-5 flex flex-col justify-between gap-4 hover:shadow-luxury">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--ammar-surface-alt)] text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                        <CategoryIcon category={need.category} className="h-5 w-5" />
                      </div>
                      <div>
                        <Link
                          to={`/needs/${need.id}`}
                          className="text-sm font-bold text-[var(--ammar-ink)] hover:text-[var(--ammar-primary)] dark:hover:text-[var(--ammar-gold)]"
                        >
                          {need.title}
                        </Link>
                        <p className="text-xs text-[var(--ammar-ink-muted)]">
                          {m?.name} · {m?.city} ({ZONE_LABELS[need.zone]})
                        </p>
                      </div>
                    </div>
                    <PriorityBadge priority={need.priority} />
                  </div>

                  <p className="line-clamp-2 text-xs text-[var(--ammar-ink-muted)]">{need.description}</p>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-[var(--ammar-ink-muted)]">
                        تم جمع: <strong className="text-[var(--ammar-ink)]">{formatCurrency(raised)}</strong>
                      </span>
                      <span className="font-bold text-[var(--ammar-ink)]">{formatCurrency(need.cost)}</span>
                    </div>
                    <ProgressBar value={raised} max={need.cost} />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button size="sm" className="flex-1" onClick={() => setContributeNeed(need)}>
                    مساهمة سريعة
                  </Button>
                  {settings.enableInKind && (
                    <Button size="sm" variant="gold" onClick={() => setInKindNeed(need)}>
                      عيني
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/needs/${need.id}`)}>
                    التفاصيل
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Nearby / Featured Mosques */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[var(--ammar-ink)]">
              {settings.manualLocation ? `المساجد الأقرب إلى ${settings.manualLocation.label}` : 'مساجد مختارة في المملكة'}
            </h2>
            <p className="text-xs text-[var(--ammar-ink-muted)]">
              بيانات استعراضية في مكة والمدينة والرياض وجدة والطائف والهدا والشرقية وأبها
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => navigate('/atlas')}>
            <MapPin className="h-4 w-4" />
            تحديد موقعي على الأطلس
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {nearbyMosques.map((m) => {
            const st = getMosqueStats(m.id, needs, contributions);
            const dist = settings.manualLocation
              ? estimateDistances(settings.manualLocation, { lat: m.lat, lng: m.lng })
              : null;
            const isFav = profile.favorites.includes(m.id);
            return (
              <Card key={m.id} className="overflow-hidden flex flex-col justify-between group">
                <div>
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={mosqueImageUrl(m.imageKey)}
                      alt={m.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <button
                      type="button"
                      aria-label="المفضلة"
                      onClick={() => toggleFavoriteMosque(m.id)}
                      className="absolute left-3 top-3 rounded-full bg-black/45 p-2 text-white backdrop-blur-md hover:bg-black/65 cursor-pointer"
                    >
                      <Heart className={`h-4 w-4 ${isFav ? 'fill-[#E56B5E] text-[#E56B5E]' : ''}`} />
                    </button>
                    {st.urgentCount > 0 && (
                      <span className="absolute right-3 top-3 rounded-full bg-[#B44338] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {st.urgentCount} عاجل
                      </span>
                    )}
                  </div>
                  <div className="p-4 space-y-2.5">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--ammar-ink)]">{m.name}</h3>
                      <p className="text-xs text-[var(--ammar-ink-muted)]">
                        {m.city} · حي {m.district}
                      </p>
                    </div>
                    {dist && (
                      <div className="text-[11px] font-medium text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                        يبعد {dist.directKm.toFixed(1)} كم مباشرة (~{dist.approxRoadKm.toFixed(1)} كم تقديريًا)
                      </div>
                    )}
                    <ProgressBar value={st.totalRaised} max={st.totalCost} />
                  </div>
                </div>
                <div className="px-4 pb-4 flex gap-2">
                  <Button size="sm" className="flex-1" onClick={() => navigate(`/mosques/${m.id}`)}>
                    استعراض المسجد
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/studio?mosque=${m.id}`)}>
                    3D
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Interactive Before & After Impact Showcase + Personalized Suggestions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7">
          <BeforeAfterSlider heightClass="h-64 sm:h-80" />
        </div>
        <div className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4">
          <span className="text-[11px] font-bold text-[var(--ammar-gold)]">
            أثرٌ يُرى ويتحقق في النموذج ثلاثي الأبعاد
          </span>
          <h2 className="font-display-ar text-2xl font-bold text-[var(--ammar-ink)]">
            من حالة الاحتياج إلى الإعمار الكامل
          </h2>
          <p className="text-xs leading-relaxed text-[var(--ammar-ink-muted)]">
            كل احتياج مكتمل في قاعدة البيانات المحلية يتحول تلقائيًا إلى تحسين بصري حيّ في نموذج المسجد ثلاثي الأبعاد وجواز الأثر الرقمي.
          </p>

          {recommendedNeeds.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[var(--ammar-border)]">
              <div className="text-xs font-bold text-[var(--ammar-ink)]">مقترحات مخصصة لنشاطك المحلي:</div>
              {recommendedNeeds.map((rn) => (
                <button
                  key={rn.id}
                  type="button"
                  onClick={() => navigate(`/needs/${rn.id}`)}
                  className="flex w-full items-center justify-between rounded-2xl bg-[var(--ammar-surface-alt)] px-3.5 py-2.5 text-right text-xs hover:brightness-95 cursor-pointer"
                >
                  <span className="font-semibold text-[var(--ammar-ink)]">{rn.title}</span>
                  <ExecutionBadge stage={rn.executionStage} />
                </button>
              ))}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button variant="primary" onClick={() => navigate('/studio')}>
              جرب محاكاة الإعمار 3D
            </Button>
            <Button variant="outline" onClick={() => navigate('/journey')}>
              رحلتي وإنجازاتي
            </Button>
          </div>
        </div>
      </section>

      <ContributeModal
        open={Boolean(contributeNeed)}
        onOpenChange={(v) => !v && setContributeNeed(null)}
        need={contributeNeed}
        mosque={mosques.find((m) => m.id === contributeNeed?.mosqueId)}
      />
      <InKindModal
        open={Boolean(inKindNeed)}
        onOpenChange={(v) => !v && setInKindNeed(null)}
        need={inKindNeed}
        mosque={mosques.find((m) => m.id === inKindNeed?.mosqueId)}
      />
    </div>
  );
}
