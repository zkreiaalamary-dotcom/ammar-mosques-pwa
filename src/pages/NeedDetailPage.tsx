import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  HeartHandshake,
  MapPin,
  Package,
  Share2,
  Users,
} from 'lucide-react';
import { ZONE_LABELS } from '@/db/seed';
import { NeedMini3D } from '@/components/three/NeedMini3D';
import { ImpactPassportTimeline } from '@/components/impact/ImpactPassportTimeline';
import { ContributeModal } from '@/components/modals/ContributeModal';
import { InKindModal } from '@/components/modals/InKindModal';
import { ShareModal } from '@/components/modals/ShareModal';
import {
  Button,
  Card,
  EmptyState,
  ExecutionBadge,
  PriorityBadge,
  ProgressBar,
  ReviewBadge,
} from '@/components/ui/Primitives';
import { getNeedRaisedAmount, useAmmarStore } from '@/store/useAmmarStore';
import { formatCurrency, formatDateTime } from '@/utils/formatters';

export function NeedDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    needs,
    mosques,
    contributions,
    reservations,
    settings,
    activeUserId,
    profiles,
    toggleSavedNeed,
  } = useAmmarStore();

  const [contribOpen, setContribOpen] = useState(false);
  const [inKindOpen, setInKindOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const need = needs.find((n) => n.id === id);
  const mosque = mosques.find((m) => m.id === need?.mosqueId);
  const profile = profiles[activeUserId] ?? {
    favorites: [],
    savedNeeds: [],
    viewedMosques: [],
    compareMosques: [],
  };

  const needContribs = useMemo(
    () => contributions.filter((c) => c.needId === need?.id && c.status === 'succeeded'),
    [contributions, need?.id],
  );
  const needReservations = useMemo(
    () => reservations.filter((r) => r.needId === need?.id),
    [reservations, need?.id],
  );

  if (!need) {
    return (
      <EmptyState
        title="لم يتم العثور على الاحتياج"
        description="قد يكون محذوفًا أو لم يُعتمد بعد."
        action={<Button onClick={() => navigate('/explore')}>تصفح الاحتياجات</Button>}
      />
    );
  }

  const raised = getNeedRaisedAmount(need.id, contributions);
  const remaining = Math.max(0, need.cost - raised);
  const isSaved = profile.savedNeeds.includes(need.id);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(mosque ? `/mosques/${mosque.id}` : '/explore')}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)] hover:underline cursor-pointer"
      >
        <ArrowRight className="h-4 w-4" />
        العودة إلى {mosque?.name ?? 'الاستكشاف'}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={need.priority} />
                  <ExecutionBadge stage={need.executionStage} />
                  <ReviewBadge status={need.reviewStatus} />
                </div>
                <h1 className="font-display-ar text-2xl sm:text-3xl font-bold text-[var(--ammar-ink)] pt-1">
                  {need.title}
                </h1>
                <p className="flex items-center gap-1.5 text-xs text-[var(--ammar-ink-muted)]">
                  <MapPin className="h-3.5 w-3.5 text-[var(--ammar-gold)]" />
                  <span>
                    {mosque?.name} ({mosque?.city}) · الموقع داخل المسجد: <strong>{ZONE_LABELS[need.zone]}</strong>
                  </span>
                </p>
              </div>

              <div className="flex gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => toggleSavedNeed(need.id)}>
                  <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-[var(--ammar-gold)] text-[var(--ammar-gold)]' : ''}`} />
                  {isSaved ? 'محفوظ' : 'حفظ'}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setShareOpen(true)}>
                  <Share2 className="h-4 w-4" />
                  مشاركة
                </Button>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[var(--ammar-ink-muted)]">{need.description}</p>

            {/* Key Numbers */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3 text-xs">
                <span className="text-[var(--ammar-ink-muted)]">التكلفة التجريبية</span>
                <div className="mt-0.5 text-base font-bold text-[var(--ammar-ink)]">
                  {formatCurrency(need.cost)}
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3 text-xs">
                <span className="text-[var(--ammar-ink-muted)]">تمت المساهمة به</span>
                <div className="mt-0.5 text-base font-bold text-[#246A4D] dark:text-[#8EE0B9]">
                  {formatCurrency(raised)}
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3 text-xs">
                <span className="text-[var(--ammar-ink-muted)]">المتبقي</span>
                <div className="mt-0.5 text-base font-bold text-[var(--ammar-ink)]">
                  {formatCurrency(remaining)}
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3 text-xs">
                <span className="text-[var(--ammar-ink-muted)]">الكمية / المساهمون</span>
                <div className="mt-0.5 text-base font-bold text-[var(--ammar-ink)]">
                  {need.quantity} {need.unitLabel} · {needContribs.length}
                </div>
              </div>
            </div>

            <ProgressBar value={raised} max={need.cost} height="h-3" />

            <div className="flex flex-wrap gap-2.5 pt-2">
              <Button size="lg" className="flex-1" onClick={() => setContribOpen(true)} disabled={remaining === 0}>
                <HeartHandshake className="h-5 w-5" />
                {remaining === 0 ? 'اكتمل التمويل بحمد الله' : 'مساهمة كاملة أو جزئية'}
              </Button>
              {settings.enableInKind && (
                <Button size="lg" variant="gold" onClick={() => setInKindOpen(true)}>
                  <Package className="h-5 w-5" />
                  تبرع عيني
                </Button>
              )}
            </div>
          </Card>

          <ImpactPassportTimeline need={need} />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <Card className="p-5 space-y-3">
            <h2 className="text-base font-bold text-[var(--ammar-ink)]">نموذج ثلاثي الأبعاد مصغر للبند</h2>
            <NeedMini3D category={need.category} quality={settings.quality} />
            <p className="text-xs text-[var(--ammar-ink-muted)]">
              التصنيف: <strong>{need.category}</strong> · تاريخ الرصد: {formatDateTime(need.createdAt)}
            </p>
          </Card>

          {/* Contributors & In-kind Proofs */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--ammar-ink)]">
                <Users className="h-4 w-4 text-[var(--ammar-gold)]" />
                سجل المساهمات وإثباتات الاستلام
              </h3>
              <span className="text-xs text-[var(--ammar-ink-muted)]">{needContribs.length} عملية</span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {needContribs.map((c) => (
                <div key={c.id} className="rounded-2xl bg-[var(--ammar-surface-alt)] px-3.5 py-2.5 text-xs flex justify-between items-center">
                  <div>
                    <div className="font-bold text-[var(--ammar-ink)]">{c.donorDisplayName}</div>
                    <div className="text-[11px] text-[var(--ammar-ink-muted)]">
                      {c.receiptNo} {c.giftTo ? `· إهداء: ${c.giftTo}` : ''}
                    </div>
                  </div>
                  <strong className="text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                    {formatCurrency(c.amount)}
                  </strong>
                </div>
              ))}
              {needReservations.map((r) => (
                <div key={r.id} className="rounded-2xl border border-[#C2A26B]/35 bg-[#C2A26B]/10 px-3.5 py-2.5 text-xs flex justify-between items-center">
                  <div>
                    <div className="font-bold text-[var(--ammar-ink)]">حجز عيني: {r.code}</div>
                    <div className="text-[11px] text-[var(--ammar-ink-muted)]">
                      {r.donorName} · {r.quantity} وحدة · {r.status === 'received' ? `إثبات ${r.receiptProofNo}` : 'بانتظار الاستلام'}
                    </div>
                  </div>
                  <span className="font-semibold">{r.status === 'received' ? 'مستلم' : 'نشط'}</span>
                </div>
              ))}
              {needContribs.length === 0 && needReservations.length === 0 && (
                <p className="py-4 text-center text-xs text-[var(--ammar-ink-muted)]">
                  كن أول المبادرين بالمساهمة التجريبية في هذا الاحتياج.
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <ContributeModal open={contribOpen} onOpenChange={setContribOpen} need={need} mosque={mosque} />
      <InKindModal open={inKindOpen} onOpenChange={setInKindOpen} need={need} mosque={mosque} />
      <ShareModal
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={need.title}
        summary={`${need.title} — ${mosque?.name ?? ''} (${formatCurrency(need.cost)})`}
        urlPath={`/needs/${need.id}`}
      />
    </div>
  );
}
