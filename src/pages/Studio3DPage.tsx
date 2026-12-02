import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Eye,
  Layers,
  MoonStar,
  Play,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { ZONE_LABELS } from '@/db/seed';
import type { LightingPreset, MosqueZoneId, Need } from '@/db/schema';
import { MOSQUE_ZONE_SPECS } from '@/components/three/mosqueZones';
import { SaudiMosque3D } from '@/components/three/SaudiMosque3D';
import { ContributeModal } from '@/components/modals/ContributeModal';
import { InKindModal } from '@/components/modals/InKindModal';
import { Button, Card, ExecutionBadge, PriorityBadge, ProgressBar } from '@/components/ui/Primitives';
import { getNeedRaisedAmount, useAmmarStore } from '@/store/useAmmarStore';
import { formatCurrency } from '@/utils/formatters';

export function Studio3DPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { mosques, needs, contributions, settings, updateSettings } = useAmmarStore();

  const [mosqueId, setMosqueId] = useState(params.get('mosque') ?? 'm01');
  const [selectedZone, setSelectedZone] = useState<MosqueZoneId | null>(
    (params.get('zone') as MosqueZoneId | null) ?? null,
  );
  const [lighting, setLighting] = useState<LightingPreset>(
    settings.theme === 'dark' ? 'night' : 'morning',
  );
  const [interiorMode, setInteriorMode] = useState(Boolean(params.get('zone')));
  const [showHotspots, setShowHotspots] = useState(true);
  const [visualState, setVisualState] = useState<'before' | 'live' | 'after'>('live');
  const [useSimulator, setUseSimulator] = useState(false);
  const [simRatio, setSimRatio] = useState(0.5);
  const [cinematicTour, setCinematicTour] = useState(false);

  const [contributeNeed, setContributeNeed] = useState<Need | null>(null);
  const [inKindNeed, setInKindNeed] = useState<Need | null>(null);

  const mosque = mosques.find((m) => m.id === mosqueId) ?? mosques[0];
  const mosqueNeeds = useMemo(
    () => needs.filter((n) => n.mosqueId === mosque.id && n.published),
    [needs, mosque.id],
  );

  const zoneNeeds = useMemo(
    () => (selectedZone ? mosqueNeeds.filter((n) => n.zone === selectedZone) : []),
    [mosqueNeeds, selectedZone],
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display-ar text-2xl sm:text-3xl font-bold text-[var(--ammar-ink)]">
            استوديو المسجد التفاعلي ثلاثي الأبعاد
          </h1>
          <p className="text-xs text-[var(--ammar-ink-muted)]">
            استكشف المرافق من الداخل والخارج، شاهد خريطة الاحتياجات، وجرب التحول البصري قبل وبعد الإنجاز
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="اختيار المسجد"
            value={mosqueId}
            onChange={(e) => {
              setMosqueId(e.target.value);
              setSelectedZone(null);
            }}
            className="rounded-2xl border border-[var(--ammar-border-strong)] bg-[var(--ammar-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ammar-ink)]"
          >
            {mosques.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.city}
              </option>
            ))}
          </select>

          <Button
            size="sm"
            variant={settings.quality === '2d' ? 'gold' : 'outline'}
            onClick={() => updateSettings({ quality: settings.quality === '2d' ? 'auto' : '2d' })}
          >
            <Box className="h-4 w-4" />
            {settings.quality === '2d' ? 'تشغيل وضع 3D' : 'البديل المعماري 2D'}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate(`/mosques/${mosque.id}`)}>
            صفحة المسجد
          </Button>
        </div>
      </div>

      {/* Studio Controls Strip */}
      <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={interiorMode ? 'gold' : 'primary'}
            onClick={() => setInteriorMode((v) => !v)}
          >
            <Layers className="h-4 w-4" />
            {interiorMode ? 'إغلاق السقف (خارجي)' : 'مقطع داخلي للمصلى'}
          </Button>
          <Button
            size="sm"
            variant={showHotspots ? 'secondary' : 'outline'}
            onClick={() => setShowHotspots((v) => !v)}
          >
            <Eye className="h-4 w-4" />
            {showHotspots ? 'إخفاء النقاط' : 'إظهار خريطة الاحتياجات'}
          </Button>
          <Button
            size="sm"
            variant={cinematicTour ? 'danger' : 'outline'}
            onClick={() => setCinematicTour((v) => !v)}
          >
            <Play className="h-4 w-4" />
            {cinematicTour ? 'إيقاف الاستعراض' : 'الاستعراض السينمائي'}
          </Button>
        </div>

        {/* Before / Live / After Mode */}
        <div className="flex items-center gap-1 rounded-2xl bg-[var(--ammar-surface-alt)] p-1 text-xs">
          {(
            [
              ['before', 'حالة ما قبل الإعمار'],
              ['live', 'البيانات الحية'],
              ['after', 'بعد اكتمال الإعمار'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setUseSimulator(false);
                setVisualState(mode);
              }}
              className={`rounded-xl px-3 py-1.5 font-semibold transition cursor-pointer ${
                !useSimulator && visualState === mode
                  ? 'bg-[var(--ammar-primary)] text-white'
                  : 'text-[var(--ammar-ink-muted)] hover:text-[var(--ammar-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Lighting Presets */}
        <div className="flex items-center gap-1">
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
              onClick={() => setLighting(preset)}
              className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                lighting === preset
                  ? 'bg-[#C2A26B] text-[#1A1611]'
                  : 'bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink-muted)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </Card>

      {/* Reconstruction Simulator Slider */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="h-4 w-4 text-[var(--ammar-gold)]" />
          <div>
            <div className="text-xs font-bold text-[var(--ammar-ink)]">محاكاة إعمار المسجد التدريجية</div>
            <div className="text-[11px] text-[var(--ammar-ink-muted)]">
              اسحب المؤشر لمعاينة تحول المكيفات والسجاد والمصاحف والإضاءة والوضوء مع تقدم التنفيذ
            </div>
          </div>
        </div>
        <div className="flex flex-1 min-w-[240px] max-w-md items-center gap-3">
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(simRatio * 100)}
            onChange={(e) => {
              setUseSimulator(true);
              setSimRatio(Number(e.target.value) / 100);
            }}
            aria-label="نسبة محاكاة إعمار المسجد"
            className="w-full accent-[var(--ammar-primary)]"
          />
          <span className="w-12 text-left text-xs font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
            {Math.round(simRatio * 100)}%
          </span>
        </div>
      </Card>

      {/* Main 3D Viewport + Side Zone Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <SaudiMosque3D
            mosqueName={mosque.name}
            needs={mosqueNeeds}
            selectedZone={selectedZone}
            onSelectZone={(z) => {
              setSelectedZone(z);
              if (MOSQUE_ZONE_SPECS[z].interior) setInteriorMode(true);
            }}
            lighting={lighting}
            interiorMode={interiorMode}
            showHotspots={showHotspots}
            visualState={visualState}
            simulationRatio={useSimulator ? simRatio : undefined}
            cinematicTour={cinematicTour}
            onEndCinematicTour={() => setCinematicTour(false)}
            quality={settings.quality}
            motionEnabled={settings.motion}
            heightClass="h-[480px] sm:h-[560px]"
          />
        </div>

        <Card className="lg:col-span-4 p-5 flex flex-col gap-4 max-h-[560px] overflow-y-auto">
          <div>
            <h2 className="text-base font-bold text-[var(--ammar-ink)]">
              {selectedZone ? ZONE_LABELS[selectedZone] : 'أجزاء المسجد التفاعلية'}
            </h2>
            <p className="mt-1 text-xs text-[var(--ammar-ink-muted)]">
              {selectedZone
                ? MOSQUE_ZONE_SPECS[selectedZone].description
                : 'اضغط على أي جزء أو نقطة داخل النموذج لعرض الاحتياجات المرتبطة به.'}
            </p>
          </div>

          {/* Quick Zone Selector Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(MOSQUE_ZONE_SPECS) as MosqueZoneId[]).map((z) => {
              const count = mosqueNeeds.filter((n) => n.zone === z && n.executionStage === 'open').length;
              return (
                <button
                  key={z}
                  type="button"
                  onClick={() => {
                    setSelectedZone(z);
                    if (MOSQUE_ZONE_SPECS[z].interior) setInteriorMode(true);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    selectedZone === z
                      ? 'border-[var(--ammar-gold)] bg-[#C2A26B] text-[#1A1611]'
                      : 'border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink)]'
                  }`}
                >
                  {ZONE_LABELS[z]} {count > 0 ? `(${count})` : ''}
                </button>
              );
            })}
          </div>

          {/* Selected Zone Needs */}
          <div className="space-y-3 pt-2 border-t border-[var(--ammar-border)]">
            {(selectedZone ? zoneNeeds : mosqueNeeds.slice(0, 4)).map((n) => {
              const raised = getNeedRaisedAmount(n.id, contributions);
              return (
                <div
                  key={n.id}
                  className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[var(--ammar-ink)]">{n.title}</div>
                      <div className="text-[11px] text-[var(--ammar-ink-muted)]">
                        {n.category} · {formatCurrency(n.cost)}
                      </div>
                    </div>
                    <PriorityBadge priority={n.priority} />
                  </div>
                  <ExecutionBadge stage={n.executionStage} />
                  <ProgressBar value={raised} max={n.cost} />
                  <div className="flex gap-1.5 pt-1">
                    {n.executionStage === 'open' && (
                      <>
                        <Button size="sm" className="flex-1" onClick={() => setContributeNeed(n)}>
                          مساهمة
                        </Button>
                        <Button size="sm" variant="gold" onClick={() => setInKindNeed(n)}>
                          عيني
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="secondary" onClick={() => navigate(`/needs/${n.id}`)}>
                      التفاصيل
                    </Button>
                  </div>
                </div>
              );
            })}
            {selectedZone && zoneNeeds.length === 0 && (
              <p className="rounded-2xl bg-[var(--ammar-surface-alt)] p-4 text-center text-xs text-[var(--ammar-ink-muted)]">
                لا توجد احتياجات مفتوحة حاليًا في {ZONE_LABELS[selectedZone]} لهذا المسجد.
              </p>
            )}
          </div>
        </Card>
      </div>

      <ContributeModal
        open={Boolean(contributeNeed)}
        onOpenChange={(v) => !v && setContributeNeed(null)}
        need={contributeNeed}
        mosque={mosque}
      />
      <InKindModal
        open={Boolean(inKindNeed)}
        onOpenChange={(v) => !v && setInKindNeed(null)}
        need={inKindNeed}
        mosque={mosque}
      />
    </div>
  );
}
