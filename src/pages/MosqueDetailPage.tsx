import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  GitCompare,
  Heart,
  MapPin,
  MessageSquare,
  Share2,
  Star,
  Wrench,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import type { MosqueZoneId, Need } from '@/db/schema';
import { ZONE_LABELS } from '@/db/seed';
import { SaudiMosque3D } from '@/components/three/SaudiMosque3D';
import { BeforeAfterSlider } from '@/components/ui/BeforeAfterSlider';
import { CategoryIcon } from '@/components/ui/CategoryIcons';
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
} from '@/components/ui/Primitives';
import { getMosqueStats, getNeedRaisedAmount, useAmmarStore } from '@/store/useAmmarStore';
import { estimateDistances } from '@/utils/geo';
import { assetUrl } from '@/utils/assets';
import { formatCurrency, formatDate, formatDateTime, mosqueImageUrl } from '@/utils/formatters';

export function MosqueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    mosques,
    needs,
    contributions,
    maintenance,
    reviews,
    messages,
    settings,
    activeUserId,
    profiles,
    recordMosqueView,
    toggleFavoriteMosque,
    toggleCompareMosque,
    addReview,
    sendInternalMessage,
  } = useAmmarStore();

  const mosque = mosques.find((m) => m.id === id);

  useEffect(() => {
    if (mosque) recordMosqueView(mosque.id);
  }, [mosque?.id]);

  const [selectedZone, setSelectedZone] = useState<MosqueZoneId | null>(null);
  const [interior3D, setInterior3D] = useState(false);
  const [contributeNeed, setContributeNeed] = useState<Need | null>(null);
  const [inKindNeed, setInKindNeed] = useState<Need | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  const [ratingInput, setRatingInput] = useState(5);
  const [reviewInput, setReviewInput] = useState('');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');

  const profile = profiles[activeUserId] ?? {
    favorites: [],
    savedNeeds: [],
    viewedMosques: [],
    compareMosques: [],
  };

  if (!mosque) {
    return (
      <EmptyState
        title="لم يتم العثور على المسجد"
        description="قد يكون المعرّف غير صحيح أو أُزيل من البيانات التجريبية."
        action={<Button onClick={() => navigate('/explore')}>العودة للاستكشاف</Button>}
      />
    );
  }

  const mosqueNeeds = useMemo(
    () => needs.filter((n) => n.mosqueId === mosque.id && n.published),
    [needs, mosque.id],
  );
  const currentNeeds = mosqueNeeds.filter((n) => n.executionStage !== 'completed');
  const completedNeeds = mosqueNeeds.filter((n) => n.executionStage === 'completed');
  const mosqueContribs = useMemo(
    () => contributions.filter((c) => c.mosqueId === mosque.id && c.status === 'succeeded'),
    [contributions, mosque.id],
  );
  const mosqueMaint = useMemo(
    () => maintenance.filter((t) => t.mosqueId === mosque.id),
    [maintenance, mosque.id],
  );
  const mosqueReviews = useMemo(
    () => reviews.filter((r) => r.mosqueId === mosque.id),
    [reviews, mosque.id],
  );
  const mosqueMessages = useMemo(
    () => messages.filter((m) => m.mosqueId === mosque.id),
    [messages, mosque.id],
  );

  const stats = getMosqueStats(mosque.id, needs, contributions);
  const dist = settings.manualLocation
    ? estimateDistances(settings.manualLocation, { lat: mosque.lat, lng: mosque.lng })
    : null;
  const isFav = profile.favorites.includes(mosque.id);
  const isCompare = profile.compareMosques.includes(mosque.id);

  const galleryImages = [
    mosqueImageUrl(mosque.imageKey),
    assetUrl('images/interior-after.webp'),
    assetUrl('images/interior-before.webp'),
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 relative h-64 lg:h-auto min-h-[260px]">
            <img
              src={galleryImages[0]}
              alt={mosque.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute bottom-3 right-3 flex gap-1.5">
              {galleryImages.map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt={`${mosque.name} ${idx + 1}`}
                  className="h-11 w-14 rounded-xl border-2 border-white/80 object-cover shadow"
                />
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-[var(--ammar-gold)]">
                    {mosque.region} · بيانات عرض تجريبية
                  </span>
                  <h1 className="font-display-ar text-2xl sm:text-3xl font-bold text-[var(--ammar-ink)]">
                    {mosque.name}
                  </h1>
                  <p className="flex items-center gap-1.5 text-xs text-[var(--ammar-ink-muted)] mt-0.5">
                    <MapPin className="h-3.5 w-3.5 text-[var(--ammar-gold)]" />
                    <span>
                      {mosque.city} · حي {mosque.district} · إحداثيات ({mosque.lat.toFixed(3)}, {mosque.lng.toFixed(3)})
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => toggleFavoriteMosque(mosque.id)}>
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-[#B44338] text-[#B44338]' : ''}`} />
                    {isFav ? 'مفضل' : 'حفظ'}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => toggleCompareMosque(mosque.id)}>
                    <GitCompare className={`h-4 w-4 ${isCompare ? 'text-[var(--ammar-gold)]' : ''}`} />
                    مقارنة
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setShareOpen(true)}>
                    <Share2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[var(--ammar-ink-muted)]">{mosque.description}</p>

              {dist && (
                <div className="inline-flex rounded-xl bg-[var(--ammar-surface-alt)] px-3 py-1.5 text-xs text-[var(--ammar-ink)]">
                  المسافة المباشرة: <strong className="mx-1">{dist.directKm.toFixed(1)} كم</strong>
                  · تقديريًا عبر الطرق: <strong className="mr-1">~{dist.approxRoadKm.toFixed(1)} كم</strong>
                </div>
              )}

              {/* Facilities Chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {mosque.facilities.map((f) => (
                  <span
                    key={f}
                    className="rounded-full border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-1 text-[11px] font-semibold text-[var(--ammar-ink)]"
                  >
                    {f}
                  </span>
                ))}
                <span className="rounded-full border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-1 text-[11px] font-semibold">
                  سعة {mosque.capacity} مصلٍ
                </span>
                <span className="rounded-full border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-1 text-[11px] font-semibold">
                  تأسس {mosque.builtYearHijri} هـ
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[var(--ammar-border)]">
              <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3">
                <div className="text-[11px] text-[var(--ammar-ink-muted)]">نسبة الإعمار</div>
                <div className="text-lg font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                  {stats.fundingPct}%
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3">
                <div className="text-[11px] text-[var(--ammar-ink-muted)]">الاحتياجات المفتوحة</div>
                <div className="text-lg font-bold text-[var(--ammar-ink)]">{currentNeeds.length}</div>
              </div>
              <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3">
                <div className="text-[11px] text-[var(--ammar-ink-muted)]">المكتملة</div>
                <div className="text-lg font-bold text-[#246A4D] dark:text-[#8EE0B9]">
                  {completedNeeds.length}
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--ammar-surface-alt)] p-3">
                <div className="text-[11px] text-[var(--ammar-ink-muted)]">إجمالي المساهمات</div>
                <div className="text-base font-bold text-[var(--ammar-ink)]">
                  {formatCurrency(stats.totalRaised)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Interactive 3D Mosque Explorer coupled to this Mosque */}
      <Card className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--ammar-ink)]">استكشاف أجزاء المسجد ثلاثي الأبعاد</h2>
            <p className="text-xs text-[var(--ammar-ink-muted)]">
              اضغط على أي مرفق لمعرفة حالته وتطوّر الإعمار المرتبط به
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant={interior3D ? 'gold' : 'outline'} onClick={() => setInterior3D((v) => !v)}>
              {interior3D ? 'عرض الخارج' : 'استكشاف الداخل'}
            </Button>
            <Button size="sm" variant="primary" onClick={() => navigate(`/studio?mosque=${mosque.id}`)}>
              وضع الاستوديو الكامل
            </Button>
          </div>
        </div>

        <SaudiMosque3D
          mosqueName={mosque.name}
          needs={mosqueNeeds}
          selectedZone={selectedZone}
          onSelectZone={(z) => setSelectedZone(z)}
          lighting={settings.theme === 'dark' ? 'night' : 'day'}
          interiorMode={interior3D}
          showHotspots
          visualState="live"
          cinematicTour={false}
          quality={settings.quality}
          motionEnabled={settings.motion}
          heightClass="h-[380px] sm:h-[440px]"
        />
        {selectedZone && (
          <div className="rounded-2xl bg-[var(--ammar-surface-alt)] px-4 py-2.5 text-xs flex items-center justify-between">
            <span>
              المنطقة المختارة: <strong>{ZONE_LABELS[selectedZone]}</strong> (عدد الاحتياجات المرتبطة:{' '}
              {mosqueNeeds.filter((n) => n.zone === selectedZone).length})
            </span>
            <button
              type="button"
              onClick={() => setSelectedZone(null)}
              className="text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)] font-bold cursor-pointer"
            >
              عرض كل المناطق
            </button>
          </div>
        )}
      </Card>

      {/* Rich Tabbed Workspace */}
      <Tabs.Root defaultValue="needs" className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 rounded-2xl surface-card p-1.5">
          {[
            ['needs', `الاحتياجات الحالية (${currentNeeds.length})`],
            ['completed', `الإنجازات (${completedNeeds.length})`],
            ['maintenance', `سجل الصيانة (${mosqueMaint.length})`],
            ['contributions', `المساهمات (${mosqueContribs.length})`],
            ['beforeafter', 'قبل وبعد'],
            ['community', `التقييمات والتواصل (${mosqueReviews.length})`],
          ].map(([val, label]) => (
            <Tabs.Trigger
              key={val}
              value={val}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--ammar-ink-muted)] data-[state=active]:bg-[var(--ammar-primary)] data-[state=active]:text-white transition cursor-pointer"
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="needs" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentNeeds
            .filter((n) => !selectedZone || n.zone === selectedZone)
            .map((need) => {
              const raised = getNeedRaisedAmount(need.id, contributions);
              return (
                <Card key={need.id} className="p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ammar-surface-alt)] text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                          <CategoryIcon category={need.category} className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-[var(--ammar-ink)]">{need.title}</div>
                          <div className="text-[11px] text-[var(--ammar-ink-muted)]">
                            {need.category} · {ZONE_LABELS[need.zone]}
                          </div>
                        </div>
                      </div>
                      <PriorityBadge priority={need.priority} />
                    </div>
                    <p className="text-xs text-[var(--ammar-ink-muted)] line-clamp-2">{need.description}</p>
                    <ExecutionBadge stage={need.executionStage} />
                    <div className="flex justify-between text-xs">
                      <span>المساهمات: {formatCurrency(raised)}</span>
                      <strong>{formatCurrency(need.cost)}</strong>
                    </div>
                    <ProgressBar value={raised} max={need.cost} />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={() => setContributeNeed(need)}>
                      مساهمة
                    </Button>
                    {settings.enableInKind && (
                      <Button size="sm" variant="gold" onClick={() => setInKindNeed(need)}>
                        عيني
                      </Button>
                    )}
                    <Button size="sm" variant="secondary" onClick={() => navigate(`/needs/${need.id}`)}>
                      الأثر
                    </Button>
                  </div>
                </Card>
              );
            })}
        </Tabs.Content>

        <Tabs.Content value="completed" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {completedNeeds.length === 0 ? (
            <EmptyState
              title="لا توجد احتياجات مكتملة التنفيذ بعد"
              description="عند إكمال أي احتياج من لوحة مدير المسجد سيظهر هنا مع جواز الأثر."
            />
          ) : (
            completedNeeds.map((n) => (
              <Card key={n.id} className="p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#246A4D] dark:text-[#8EE0B9]">
                    <CheckCircle2 className="h-4 w-4" />
                    {n.title}
                  </span>
                  <ExecutionBadge stage={n.executionStage} />
                </div>
                <p className="text-xs text-[var(--ammar-ink-muted)]">{n.description}</p>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span>القيمة المكتملة: {formatCurrency(n.cost)}</span>
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/needs/${n.id}`)}>
                    فتح جواز الأثر
                  </Button>
                </div>
              </Card>
            ))
          )}
        </Tabs.Content>

        <Tabs.Content value="maintenance" className="space-y-3">
          {mosqueMaint.map((t) => (
            <Card key={t.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--ammar-surface-alt)] text-[var(--ammar-gold)]">
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--ammar-ink)]">{t.title}</div>
                  <div className="text-xs text-[var(--ammar-ink-muted)]">
                    المنطقة: {ZONE_LABELS[t.zone]} · الموعد القادم: {formatDate(t.dueDate)}
                  </div>
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  t.status === 'done'
                    ? 'bg-[#246A4D]/15 text-[#246A4D]'
                    : 'bg-[#C2A26B]/20 text-[#7A5922] dark:text-[#E5CFA9]'
                }`}
              >
                {t.status === 'done' ? 'مكتملة' : t.status === 'in_progress' ? 'قيد التنفيذ' : 'مجدولة'}
              </span>
            </Card>
          ))}
        </Tabs.Content>

        <Tabs.Content value="contributions" className="space-y-2.5">
          {mosqueContribs.map((c) => {
            const n = needs.find((item) => item.id === c.needId);
            return (
              <Card key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-[var(--ammar-ink)]">{c.donorDisplayName}</span>
                  <span className="mx-2 text-[var(--ammar-ink-muted)]">ساهم في</span>
                  <span className="font-semibold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                    {n?.title ?? c.needId}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[var(--ammar-ink-muted)]">{formatDateTime(c.createdAt)}</span>
                  <strong className="text-sm text-[var(--ammar-ink)]">{formatCurrency(c.amount)}</strong>
                </div>
              </Card>
            );
          })}
        </Tabs.Content>

        <Tabs.Content value="beforeafter">
          <Card className="p-5 space-y-3">
            <h3 className="text-base font-bold text-[var(--ammar-ink)]">توثيق التحول البصري للمصلى</h3>
            <BeforeAfterSlider heightClass="h-72 sm:h-96" />
          </Card>
        </Tabs.Content>

        <Tabs.Content value="community" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Reviews */}
          <Card className="p-5 space-y-4">
            <h3 className="text-base font-bold text-[var(--ammar-ink)]">التقييمات التجريبية</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addReview(mosque.id, ratingInput, reviewInput);
                setReviewInput('');
              }}
              className="space-y-2.5 rounded-2xl bg-[var(--ammar-surface-alt)] p-3.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">أضف تقييمك التجريبي:</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingInput(star)}
                      className="cursor-pointer"
                      aria-label={`${star} نجوم`}
                    >
                      <Star
                        className={`h-4 w-4 ${
                          star <= ratingInput ? 'fill-[#C2A26B] text-[#C2A26B]' : 'text-[var(--ammar-ink-soft)]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                value={reviewInput}
                onChange={(e) => setReviewInput(e.target.value)}
                placeholder="اكتب ملاحظتك أو انطباعك عن مرافق المسجد..."
                className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] p-2.5 text-xs text-[var(--ammar-ink)]"
              />
              <Button size="sm" type="submit">
                نشر التقييم
              </Button>
            </form>

            <div className="space-y-2.5">
              {mosqueReviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-[var(--ammar-border)] p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <strong>{r.authorName}</strong>
                    <span className="text-[#C2A26B] font-bold">{'★'.repeat(r.rating)}</span>
                  </div>
                  <p className="text-[var(--ammar-ink-muted)]">{r.comment}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Internal Demo Messaging with Manager */}
          <Card className="p-5 space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--ammar-ink)]">
              <MessageSquare className="h-4 w-4 text-[var(--ammar-gold)]" />
              التواصل الداخلي التجريبي مع مدير المسجد
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendInternalMessage(mosque.id, msgSubject, msgBody);
                setMsgSubject('');
                setMsgBody('');
              }}
              className="space-y-2.5 rounded-2xl bg-[var(--ammar-surface-alt)] p-3.5"
            >
              <input
                type="text"
                value={msgSubject}
                onChange={(e) => setMsgSubject(e.target.value)}
                placeholder="موضوع الرسالة..."
                className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] px-3 py-2 text-xs text-[var(--ammar-ink)]"
              />
              <textarea
                rows={2}
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="رسالتك إلى مدير المسجد (تصل فورًا في لوحته)..."
                className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] p-2.5 text-xs text-[var(--ammar-ink)]"
              />
              <Button size="sm" type="submit">
                إرسال رسالة داخلية
              </Button>
            </form>

            <div className="space-y-2.5">
              {mosqueMessages.map((msg) => (
                <div key={msg.id} className="rounded-2xl border border-[var(--ammar-border)] p-3 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <strong>{msg.subject}</strong>
                    <span className="text-[var(--ammar-ink-muted)]">{msg.senderName}</span>
                  </div>
                  <p className="text-[var(--ammar-ink-muted)]">{msg.body}</p>
                  {msg.reply && (
                    <div className="rounded-xl bg-[var(--ammar-surface-alt)] p-2.5 border-r-2 border-[var(--ammar-gold)]">
                      <span className="font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                        رد مدير المسجد:
                      </span>{' '}
                      {msg.reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </Tabs.Content>
      </Tabs.Root>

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
      <ShareModal
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={mosque.name}
        summary={`${mosque.name} — ${mosque.city} (${mosque.district}) · نسبة الإعمار ${stats.fundingPct}%`}
        urlPath={`/mosques/${mosque.id}`}
      />
    </div>
  );
}
