import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  CheckCircle2,
  ClipboardList,
  MessageSquare,
  PackageCheck,
  Plus,
  Send,
  Trash2,
  Wrench,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import type { ExecutionStage, MosqueZoneId, PriorityLevel } from '@/db/schema';
import { CATEGORY_CONFIG, PRIORITY_LABELS, ZONE_LABELS } from '@/db/seed';
import { SaudiMosque3D } from '@/components/three/SaudiMosque3D';
import {
  Button,
  Card,
  ExecutionBadge,
  PriorityBadge,
  ProgressBar,
  ReviewBadge,
} from '@/components/ui/Primitives';
import { getMosqueStats, getNeedRaisedAmount, useAmmarStore } from '@/store/useAmmarStore';
import { formatCurrency, formatDate } from '@/utils/formatters';

export function ManagerDashboardPage() {
  const {
    activeRole,
    activeUserId,
    users,
    mosques,
    needs,
    contributions,
    reservations,
    inventory,
    maintenance,
    messages,
    drafts,
    settings,
    switchRole,
    saveNeed,
    deleteOrUnpublishNeed,
    advanceNeedExecution,
    saveDraftNeed,
    clearDraftNeed,
    confirmReservationReceipt,
    addInventoryItem,
    adjustInventoryQty,
    saveMaintenanceTask,
    toggleMaintenanceTask,
    updateMosqueInfo,
    replyInternalMessage,
    sendThankYouToDonor,
    pushToast,
  } = useAmmarStore();

  const currentManager = users.find((u) => u.id === activeUserId && u.role === 'manager') ?? users[2];
  const [selectedMosqueId, setSelectedMosqueId] = useState(currentManager?.mosqueId ?? 'm01');
  const mosque = mosques.find((m) => m.id === selectedMosqueId) ?? mosques[0];

  const existingDraft = drafts[mosque.id];

  // Add / Edit Need Form State (auto-saves draft)
  const [editingNeedId, setEditingNeedId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState(existingDraft?.title ?? '');
  const [description, setDescription] = useState(existingDraft?.description ?? '');
  const [category, setCategory] = useState(existingDraft?.category ?? 'مكيفات');
  const [zone, setZone] = useState<MosqueZoneId>(existingDraft?.zone ?? 'ac');
  const [quantity, setQuantity] = useState(existingDraft?.quantity ?? 1);
  const [cost, setCost] = useState(existingDraft?.cost ?? 2400);
  const [priority, setPriority] = useState<PriorityLevel>(existingDraft?.priority ?? 'high');
  const [photo, setPhoto] = useState(existingDraft?.photo ?? '');

  // Inventory form
  const [invTitle, setInvTitle] = useState('');
  const [invQty, setInvQty] = useState(10);
  const [invMin, setInvMin] = useState(5);

  // Maintenance form
  const [mntTitle, setMntTitle] = useState('');
  const [mntZone, setMntZone] = useState<MosqueZoneId>('ac');
  const [mntDue, setMntDue] = useState('2026-12-15');

  // Mosque Info form
  const [mosqueDesc, setMosqueDesc] = useState(mosque.description);
  const [mosqueCap, setMosqueCap] = useState(mosque.capacity);
  useEffect(() => {
    setMosqueDesc(mosque.description);
    setMosqueCap(mosque.capacity);
  }, [mosque.id]);

  // Reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Auto-save draft whenever need form changes (when not editing existing)
  useEffect(() => {
    if (editingNeedId) return;
    if (!title && !description) return;
    saveDraftNeed({
      id: 'draft',
      mosqueId: mosque.id,
      title,
      description,
      category,
      zone,
      quantity,
      cost,
      priority,
      photo,
      updatedAt: new Date().toISOString(),
    });
  }, [mosque.id, editingNeedId, title, description, category, zone, quantity, cost, priority, photo]);

  const mosqueNeeds = useMemo(() => needs.filter((n) => n.mosqueId === mosque.id), [needs, mosque.id]);
  const mosqueReservations = useMemo(
    () => reservations.filter((r) => r.mosqueId === mosque.id),
    [reservations, mosque.id],
  );
  const mosqueContribs = useMemo(
    () => contributions.filter((c) => c.mosqueId === mosque.id && c.status === 'succeeded'),
    [contributions, mosque.id],
  );
  const mosqueInventory = useMemo(
    () => inventory.filter((i) => i.mosqueId === mosque.id),
    [inventory, mosque.id],
  );
  const mosqueMaint = useMemo(
    () => maintenance.filter((t) => t.mosqueId === mosque.id),
    [maintenance, mosque.id],
  );
  const mosqueMessages = useMemo(
    () => messages.filter((m) => m.mosqueId === mosque.id),
    [messages, mosque.id],
  );
  const stats = getMosqueStats(mosque.id, needs, contributions);

  const handleLocalPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitNeed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      pushToast({ title: 'يرجى إدخال اسم الاحتياج', tone: 'warning' });
      return;
    }
    saveNeed({
      id: editingNeedId,
      mosqueId: mosque.id,
      title: title.trim(),
      description: description.trim() || `توفير ${title.trim()} في ${ZONE_LABELS[zone]}.`,
      category,
      zone,
      quantity,
      cost,
      priority,
      photo,
    });
    pushToast({
      title: editingNeedId ? 'تم تحديث الاحتياج' : 'تم رفع الاحتياج للاعتماد',
      description: 'يظهر الآن في قائمة مراجعة السوبر أدمن.',
      tone: 'success',
    });
    setEditingNeedId(undefined);
    setTitle('');
    setDescription('');
    setPhoto('');
    clearDraftNeed(mosque.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display-ar text-2xl sm:text-3xl font-bold text-[var(--ammar-ink)]">
            لوحة مدير المسجد
          </h1>
          <p className="text-xs text-[var(--ammar-ink-muted)]">
            إدارة احتياجات المسجد، توثيق الاستلام، المخزون، الصيانة الذكية، والنموذج ثلاثي الأبعاد
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeRole !== 'manager' && (
            <Button size="sm" variant="gold" onClick={() => switchRole('manager', 'manager')}>
              تفعيل دور مدير المسجد
            </Button>
          )}
          <select
            aria-label="المسجد المُدار"
            value={selectedMosqueId}
            onChange={(e) => setSelectedMosqueId(e.target.value)}
            className="rounded-2xl border border-[var(--ammar-border-strong)] bg-[var(--ammar-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ammar-ink)]"
          >
            {mosques.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.city}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-xs text-[var(--ammar-ink-muted)]">الاحتياجات المسجلة</div>
          <div className="mt-1 text-2xl font-bold">{mosqueNeeds.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--ammar-ink-muted)]">نسبة التمويل المنشور</div>
          <div className="mt-1 text-2xl font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
            {stats.fundingPct}%
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--ammar-ink-muted)]">الحجوزات العينية النشطة</div>
          <div className="mt-1 text-2xl font-bold">
            {mosqueReservations.filter((r) => r.status === 'active' || r.status === 'extended').length}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--ammar-ink-muted)]">مهام الصيانة المفتوحة</div>
          <div className="mt-1 text-2xl font-bold">
            {mosqueMaint.filter((t) => t.status !== 'done').length}
          </div>
        </Card>
      </div>

      <Tabs.Root defaultValue="needs" className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 rounded-2xl surface-card p-1.5">
          {[
            ['needs', 'إدارة الاحتياجات 3D'],
            ['reservations', `الحجوزات العينية (${mosqueReservations.length})`],
            ['contributions', `المساهمات (${mosqueContribs.length})`],
            ['inventory', `المخزون (${mosqueInventory.length})`],
            ['maintenance', `الصيانة (${mosqueMaint.length})`],
            ['messages', `الرسائل (${mosqueMessages.length})`],
            ['info', 'بيانات المسجد'],
          ].map(([val, label]) => (
            <Tabs.Trigger
              key={val}
              value={val}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-[var(--ammar-ink-muted)] data-[state=active]:bg-[var(--ammar-primary)] data-[state=active]:text-white transition cursor-pointer"
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* Tab 1: Needs + 3D Pin-drop */}
        <Tabs.Content value="needs" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold">
                  <Plus className="h-4 w-4 text-[var(--ammar-gold)]" />
                  {editingNeedId ? 'تعديل احتياج' : 'إضافة احتياج جديد'}
                </h2>
                {!editingNeedId && drafts[mosque.id] && (
                  <span className="rounded-full bg-[#C2A26B]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#7A5922] dark:text-[#E5CFA9]">
                    تم حفظ المسودة تلقائيًا
                  </span>
                )}
              </div>

              <form onSubmit={handleSubmitNeed} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold">اسم الاحتياج</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثال: استبدال مكيف سبليت في مصلى الرجال"
                    className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2 text-[var(--ammar-ink)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-semibold">التصنيف</label>
                    <select
                      value={category}
                      onChange={(e) => {
                        const cat = e.target.value;
                        setCategory(cat);
                        if (CATEGORY_CONFIG[cat]) setZone(CATEGORY_CONFIG[cat].zone);
                      }}
                      className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-2.5 py-2"
                    >
                      {Object.keys(CATEGORY_CONFIG).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold">الموقع داخل المسجد (3D)</label>
                    <select
                      value={zone}
                      onChange={(e) => setZone(e.target.value as MosqueZoneId)}
                      className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-2.5 py-2"
                    >
                      {(Object.keys(ZONE_LABELS) as MosqueZoneId[]).map((z) => (
                        <option key={z} value={z}>
                          {ZONE_LABELS[z]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block font-semibold">الكمية</label>
                    <input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-2.5 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">التكلفة (ر.س)</label>
                    <input
                      type="number"
                      min={50}
                      step={50}
                      value={cost}
                      onChange={(e) => setCost(Math.max(50, Number(e.target.value)))}
                      className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-2.5 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">الأولوية</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                      className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-2 py-2"
                    >
                      {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">الوصف والتفاصيل</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="وصف واضح للحالة والمواصفات المطلوبة..."
                    className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold">إرفاق صورة محلية (اختياري)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleLocalPhotoUpload(e, setPhoto)}
                    className="w-full text-[11px]"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <Button type="submit" className="flex-1">
                    {editingNeedId ? 'حفظ التعديلات' : 'إرسال للمراجعة والنشر'}
                  </Button>
                  {editingNeedId && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setEditingNeedId(undefined);
                        setTitle('');
                        setDescription('');
                      }}
                    >
                      إلغاء التعديل
                    </Button>
                  )}
                </div>
              </form>
            </Card>

            {/* 3D Interactive Zone Picker */}
            <Card className="lg:col-span-7 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-bold">
                  <Box className="h-4 w-4 text-[var(--ammar-gold)]" />
                  اختر موقع الاحتياج مباشرة بالنقر على النموذج ثلاثي الأبعاد
                </span>
                <span className="text-[var(--ammar-ink-muted)]">
                  المحدد: <strong className="text-[var(--ammar-ink)]">{ZONE_LABELS[zone]}</strong>
                </span>
              </div>
              <SaudiMosque3D
                mosqueName={mosque.name}
                needs={mosqueNeeds}
                selectedZone={zone}
                onSelectZone={(z) => setZone(z)}
                lighting={settings.theme === 'dark' ? 'night' : 'day'}
                interiorMode
                showHotspots
                visualState="live"
                cinematicTour={false}
                quality={settings.quality}
                motionEnabled={settings.motion}
                heightClass="h-[380px]"
              />
            </Card>
          </div>

          {/* Mosque Needs Table */}
          <Card className="p-5 space-y-3">
            <h3 className="text-base font-bold">قائمة احتياجات {mosque.name}</h3>
            <div className="space-y-3">
              {mosqueNeeds.map((n) => {
                const raised = getNeedRaisedAmount(n.id, contributions);
                return (
                  <div
                    key={n.id}
                    className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[var(--ammar-ink)]">{n.title}</span>
                        <PriorityBadge priority={n.priority} />
                        <ReviewBadge status={n.reviewStatus} />
                        <ExecutionBadge stage={n.executionStage} />
                      </div>
                      <p className="text-xs text-[var(--ammar-ink-muted)]">
                        {n.category} · {ZONE_LABELS[n.zone]} · التكلفة {formatCurrency(n.cost)} (تم جمع {formatCurrency(raised)})
                      </p>
                      <div className="max-w-md">
                        <ProgressBar value={raised} max={n.cost} showLabel={false} height="h-1.5" />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        aria-label={`تحديث مرحلة تنفيذ ${n.title}`}
                        value={n.executionStage}
                        onChange={(e) => advanceNeedExecution(n.id, e.target.value as ExecutionStage)}
                        className="rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="open">مفتوح</option>
                        <option value="funded">مكتمل التمويل</option>
                        <option value="purchased">تم الشراء</option>
                        <option value="received">تم الاستلام</option>
                        <option value="installed">تم التركيب</option>
                        <option value="completed">مكتمل التنفيذ</option>
                      </select>

                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditingNeedId(n.id);
                          setTitle(n.title);
                          setDescription(n.description);
                          setCategory(n.category);
                          setZone(n.zone);
                          setQuantity(n.quantity);
                          setCost(n.cost);
                          setPriority(n.priority);
                        }}
                      >
                        تعديل
                      </Button>

                      {n.published && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteOrUnpublishNeed(n.id, 'unpublish')}
                        >
                          إلغاء النشر
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => deleteOrUnpublishNeed(n.id, 'delete')}
                        aria-label="حذف الاحتياج"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </Tabs.Content>

        {/* Tab 2: In-Kind Reservations Desk */}
        <Tabs.Content value="reservations" className="space-y-3">
          {mosqueReservations.map((r) => {
            const need = needs.find((n) => n.id === r.needId);
            return (
              <Card key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <PackageCheck className="h-4 w-4 text-[var(--ammar-gold)]" />
                    <strong className="text-sm">{r.code}</strong>
                    <span className="rounded-full bg-[var(--ammar-surface-alt)] px-2 py-0.5 font-bold">
                      {r.status}
                    </span>
                  </div>
                  <p className="text-[var(--ammar-ink-muted)]">
                    المتبرع: {r.donorName} · البند: {need?.title} ({r.quantity} وحدة)
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(r.status === 'active' || r.status === 'extended') && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() =>
                        confirmReservationReceipt(r.id, {
                          thankYouNote: 'جزاكم الله خيرًا، تم استلام البنود العينية وتوثيقها في المسجد.',
                        })
                      }
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      تأكيد الاستلام وإصدار إثبات
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      sendThankYouToDonor(
                        mosque.id,
                        r.userId,
                        `نشكر ${r.donorName} على مبادرته الكريمة (${r.code}) في ${mosque.name}.`,
                      )
                    }
                  >
                    إرسال شكر تجريبي
                  </Button>
                </div>
              </Card>
            );
          })}
        </Tabs.Content>

        {/* Tab 3: Contributions & Thank You */}
        <Tabs.Content value="contributions" className="space-y-2.5">
          {mosqueContribs.map((c) => {
            const need = needs.find((n) => n.id === c.needId);
            return (
              <Card key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <strong>{c.donorDisplayName}</strong> · {need?.title} · <strong>{formatCurrency(c.amount)}</strong>
                </div>
                <Button
                  size="sm"
                  variant="gold"
                  onClick={() =>
                    sendThankYouToDonor(mosque.id, c.userId, `شكرًا لمساهمتك في ${need?.title ?? mosque.name}.`)
                  }
                >
                  إرسال رسالة شكر
                </Button>
              </Card>
            );
          })}
        </Tabs.Content>

        {/* Tab 4: Inventory Management */}
        <Tabs.Content value="inventory" className="space-y-4">
          <Card className="p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!invTitle.trim()) return;
                addInventoryItem({
                  mosqueId: mosque.id,
                  title: invTitle.trim(),
                  category: 'نظافة',
                  quantity: invQty,
                  minThreshold: invMin,
                  unit: 'وحدة',
                });
                setInvTitle('');
              }}
              className="flex flex-wrap gap-2 items-end text-xs"
            >
              <div className="flex-1 min-w-[180px]">
                <label className="mb-1 block font-semibold">إضافة صنف مخزون</label>
                <input
                  type="text"
                  value={invTitle}
                  onChange={(e) => setInvTitle(e.target.value)}
                  placeholder="مثال: عبوات معطر جو / كراتين مياه"
                  className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">الكمية</label>
                <input
                  type="number"
                  value={invQty}
                  onChange={(e) => setInvQty(Number(e.target.value))}
                  className="w-24 rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">الحد الأدنى</label>
                <input
                  type="number"
                  value={invMin}
                  onChange={(e) => setInvMin(Number(e.target.value))}
                  className="w-24 rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
                />
              </div>
              <Button type="submit" size="sm">
                إضافة للمخزون
              </Button>
            </form>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {mosqueInventory.map((item) => {
              const low = item.quantity < item.minThreshold;
              return (
                <Card key={item.id} className="p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-sm">{item.title}</strong>
                    {low && (
                      <span className="rounded-full bg-[#B44338]/15 px-2 py-0.5 text-[10px] font-bold text-[#B44338]">
                        نقص مخزون
                      </span>
                    )}
                  </div>
                  <p className="text-[var(--ammar-ink-muted)]">
                    الكمية المتوفرة: <strong className="text-[var(--ammar-ink)]">{item.quantity}</strong> {item.unit} (الحد الأدنى: {item.minThreshold})
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => adjustInventoryQty(item.id, 1)}>
                      +1
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => adjustInventoryQty(item.id, -1)}>
                      -1
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </Tabs.Content>

        {/* Tab 5: Smart Maintenance */}
        <Tabs.Content value="maintenance" className="space-y-4">
          <Card className="p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!mntTitle.trim()) return;
                saveMaintenanceTask({
                  mosqueId: mosque.id,
                  zone: mntZone,
                  title: mntTitle.trim(),
                  dueDate: mntDue,
                  frequency: 'monthly',
                  status: 'open',
                  notes: 'مهمة صيانة وقائية مجدولة.',
                });
                setMntTitle('');
              }}
              className="flex flex-wrap gap-2 items-end text-xs"
            >
              <div className="flex-1 min-w-[200px]">
                <label className="mb-1 block font-semibold">إنشاء مهمة صيانة</label>
                <input
                  type="text"
                  value={mntTitle}
                  onChange={(e) => setMntTitle(e.target.value)}
                  placeholder="مثال: فحص غاز المكيفات قبل الصيف"
                  className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">المنطقة</label>
                <select
                  value={mntZone}
                  onChange={(e) => setMntZone(e.target.value as MosqueZoneId)}
                  className="rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
                >
                  {(Object.keys(ZONE_LABELS) as MosqueZoneId[]).map((z) => (
                    <option key={z} value={z}>
                      {ZONE_LABELS[z]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">الموعد</label>
                <input
                  type="date"
                  value={mntDue}
                  onChange={(e) => setMntDue(e.target.value)}
                  className="rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
                />
              </div>
              <Button type="submit" size="sm">
                جدولة المهمة
              </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {mosqueMaint.map((t) => (
              <Card key={t.id} className="p-4 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <Wrench className="h-4 w-4 text-[var(--ammar-gold)]" />
                  <div>
                    <div className="font-bold text-sm">{t.title}</div>
                    <div className="text-[var(--ammar-ink-muted)]">
                      {ZONE_LABELS[t.zone]} · الموعد: {formatDate(t.dueDate)}
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={t.status === 'done' ? 'secondary' : 'primary'}
                  onClick={() => toggleMaintenanceTask(t.id)}
                >
                  {t.status === 'done' ? 'مكتملة ✓' : 'تحديد كمكتملة'}
                </Button>
              </Card>
            ))}
          </div>
        </Tabs.Content>

        {/* Tab 6: Internal Messages */}
        <Tabs.Content value="messages" className="space-y-3">
          {mosqueMessages.map((msg) => (
            <Card key={msg.id} className="p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <strong className="flex items-center gap-1.5 text-sm">
                  <MessageSquare className="h-4 w-4 text-[var(--ammar-gold)]" />
                  {msg.subject}
                </strong>
                <span className="text-[var(--ammar-ink-muted)]">{msg.senderName}</span>
              </div>
              <p className="text-[var(--ammar-ink-muted)]">{msg.body}</p>
              {msg.reply ? (
                <div className="rounded-xl bg-[var(--ammar-surface-alt)] p-2.5">
                  <strong>ردك:</strong> {msg.reply}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyDrafts[msg.id] ?? ''}
                    onChange={(e) => setReplyDrafts((p) => ({ ...p, [msg.id]: e.target.value }))}
                    placeholder="اكتب ردك للمرسل..."
                    className="flex-1 rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      replyInternalMessage(msg.id, replyDrafts[msg.id] ?? '');
                      setReplyDrafts((p) => ({ ...p, [msg.id]: '' }));
                    }}
                  >
                    <Send className="h-3.5 w-3.5" />
                    رد
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </Tabs.Content>

        {/* Tab 7: Mosque Info */}
        <Tabs.Content value="info">
          <Card className="p-5 space-y-3 max-w-2xl text-xs">
            <h3 className="flex items-center gap-2 text-base font-bold">
              <ClipboardList className="h-4 w-4 text-[var(--ammar-gold)]" />
              تحديث معلومات {mosque.name}
            </h3>
            <div>
              <label className="mb-1 block font-semibold">السعة التقديرية (مصلٍ)</label>
              <input
                type="number"
                value={mosqueCap}
                onChange={(e) => setMosqueCap(Number(e.target.value))}
                className="w-40 rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">الوصف العام للمسجد</label>
              <textarea
                rows={3}
                value={mosqueDesc}
                onChange={(e) => setMosqueDesc(e.target.value)}
                className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-3"
              />
            </div>
            <Button
              onClick={() =>
                updateMosqueInfo(mosque.id, { description: mosqueDesc, capacity: mosqueCap })
              }
            >
              حفظ بيانات المسجد
            </Button>
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
