import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SaudiAtlasMap } from '@/components/map/SaudiAtlasMap';
import {
  Button,
  Card,
  ExecutionBadge,
  PriorityBadge,
  ReviewBadge,
} from '@/components/ui/Primitives';
import { getNeedRaisedAmount, useAmmarStore } from '@/store/useAmmarStore';
import { scoreArabicMatch } from '@/utils/arabicSearch';
import {
  exportAdminSummaryPdf,
  exportRowsToCsv,
  exportWorkbookExcel,
} from '@/utils/exporters';
import { formatCurrency, formatDateTime } from '@/utils/formatters';

export function AdminDashboardPage() {
  const {
    activeRole,
    users,
    mosques,
    needs,
    contributions,
    reservations,
    categories,
    inventory,
    events,
    settings,
    switchRole,
    moderateNeed,
    addMosque,
    updateUserAccount,
    addCategory,
    broadcastNotification,
    updateSettings,
    resetDemoData,
  } = useAmmarStore();

  const [search, setSearch] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newMosqueName, setNewMosqueName] = useState('');
  const [newMosqueCity, setNewMosqueCity] = useState('الرياض');
  const [newMosqueDistrict, setNewMosqueDistrict] = useState('الملقا');

  const pendingNeeds = useMemo(
    () => needs.filter((n) => n.reviewStatus === 'pending'),
    [needs],
  );
  const completedNeeds = useMemo(
    () => needs.filter((n) => n.executionStage === 'completed'),
    [needs],
  );
  const totalContributed = useMemo(
    () => contributions.filter((c) => c.status === 'succeeded').reduce((s, c) => s + c.amount, 0),
    [contributions],
  );

  // Chart 1: Funding by City
  const cityChartData = useMemo(() => {
    const map = new Map<string, number>();
    contributions
      .filter((c) => c.status === 'succeeded')
      .forEach((c) => {
        const m = mosques.find((item) => item.id === c.mosqueId);
        if (!m) return;
        map.set(m.city, (map.get(m.city) ?? 0) + c.amount);
      });
    return Array.from(map.entries()).map(([city, total]) => ({ city, total }));
  }, [contributions, mosques]);

  // Chart 2: Needs by Category (top 6)
  const categoryChartData = useMemo(() => {
    const map = new Map<string, number>();
    needs.forEach((n) => map.set(n.category, (map.get(n.category) ?? 0) + 1));
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [needs]);

  const filteredNeeds = useMemo(() => {
    if (!search.trim()) return needs.slice(0, 40);
    return needs
      .filter((n) => {
        const m = mosques.find((item) => item.id === n.mosqueId);
        return scoreArabicMatch(search, [n.title, n.category, m?.name ?? '', m?.city ?? '']) > 12;
      })
      .slice(0, 40);
  }, [needs, mosques, search]);

  const ownerAdmin = users.find((u) => u.role === 'admin');
  const PIE_COLORS = ['#234E3F', '#3A6B58', '#C2A26B', '#8A8375', '#2B5E78', '#B44338'];

  const handleExportCsv = () => {
    exportRowsToCsv(
      `ammar-needs-${new Date().toISOString().slice(0, 10)}.csv`,
      ['المعرف', 'الاحتياج', 'المسجد', 'المدينة', 'التصنيف', 'التكلفة', 'المجمع', 'الحالة'],
      needs.map((n) => {
        const m = mosques.find((item) => item.id === n.mosqueId);
        return [
          n.id,
          n.title,
          m?.name ?? '',
          m?.city ?? '',
          n.category,
          n.cost,
          getNeedRaisedAmount(n.id, contributions),
          n.executionStage,
        ];
      }),
    );
  };

  const handleExportExcel = () => {
    exportWorkbookExcel(`ammar-export-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      {
        name: 'المساجد',
        rows: mosques.map((m) => ({
          المعرف: m.id,
          المسجد: m.name,
          المدينة: m.city,
          الحي: m.district,
          السعة: m.capacity,
          نشط: m.active,
        })),
      },
      {
        name: 'الاحتياجات',
        rows: needs.map((n) => ({
          المعرف: n.id,
          الاحتياج: n.title,
          التصنيف: n.category,
          التكلفة: n.cost,
          المراجعة: n.reviewStatus,
          التنفيذ: n.executionStage,
        })),
      },
      {
        name: 'المساهمات',
        rows: contributions.map((c) => ({
          الإيصال: c.receiptNo,
          المساهم: c.donorDisplayName,
          المبلغ: c.amount,
          التاريخ: c.createdAt,
        })),
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--ammar-gold)]" />
            <h1 className="font-display-ar text-2xl sm:text-3xl font-bold text-[var(--ammar-ink)]">
              لوحة السوبر أدمن
            </h1>
          </div>
          <p className="text-xs text-[var(--ammar-ink-muted)]">
            حساب المالك التجريبي: <strong>{ownerAdmin?.name}</strong> ({ownerAdmin?.email}) · تحكم كامل بالبيانات المحلية
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeRole !== 'admin' && (
            <Button size="sm" variant="gold" onClick={() => switchRole('admin', 'admin')}>
              تفعيل صلاحية السوبر أدمن
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              void exportAdminSummaryPdf({
                mosqueCount: mosques.length,
                needCount: needs.length,
                completedCount: completedNeeds.length,
                totalContributed,
                activeReservations: reservations.filter((r) => r.status === 'active').length,
              })
            }
          >
            <FileText className="h-4 w-4" />
            تقرير PDF
          </Button>
          <Button size="sm" variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            CSV
          </Button>
          <Button size="sm" variant="secondary" onClick={handleExportExcel}>
            <FileSpreadsheet className="h-4 w-4" />
            Excel
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="p-4">
          <div className="text-xs text-[var(--ammar-ink-muted)]">المساجد</div>
          <div className="mt-1 text-2xl font-bold">{mosques.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--ammar-ink-muted)]">الاحتياجات</div>
          <div className="mt-1 text-2xl font-bold">{needs.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--ammar-ink-muted)]">بانتظار الاعتماد</div>
          <div className="mt-1 text-2xl font-bold text-[#C2A26B]">{pendingNeeds.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--ammar-ink-muted)]">إجمالي المساهمات</div>
          <div className="mt-1 text-xl font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
            {formatCurrency(totalContributed)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--ammar-ink-muted)]">المكتملة</div>
          <div className="mt-1 text-2xl font-bold text-[#246A4D] dark:text-[#8EE0B9]">
            {completedNeeds.length}
          </div>
        </Card>
      </div>

      {/* Charts + Admin Map */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold">توزيع المساهمات الافتراضية حسب المدينة</h2>
          <div className="h-60 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cityChartData}>
                <XAxis dataKey="city" stroke="#8A8375" fontSize={11} />
                <YAxis stroke="#8A8375" fontSize={11} />
                <Tooltip />
                <Bar dataKey="total" fill="#234E3F" radius={[8, 8, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold">أعلى تصنيفات الاحتياجات</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={46}
                    outerRadius={82}
                    isAnimationActive={false}
                  >
                    {categoryChartData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 text-xs">
              {categoryChartData.map((entry, idx) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between rounded-xl bg-[var(--ammar-surface-alt)] px-3 py-1.5"
                >
                  <span className="flex items-center gap-2 font-semibold text-[var(--ammar-ink)]">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {entry.name}
                  </span>
                  <strong className="text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                    {entry.count}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Moderation Queue Highlight */}
      {pendingNeeds.length > 0 && (
        <Card className="p-5 space-y-3 border-[#C2A26B]/50">
          <h2 className="text-base font-bold text-[var(--ammar-ink)]">
            طابور المراجعة والاعتماد ({pendingNeeds.length})
          </h2>
          <div className="space-y-2.5">
            {pendingNeeds.map((n) => {
              const m = mosques.find((item) => item.id === n.mosqueId);
              return (
                <div
                  key={n.id}
                  className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-sm">{n.title}</strong>
                      <PriorityBadge priority={n.priority} />
                    </div>
                    <p className="text-[var(--ammar-ink-muted)]">
                      {m?.name} ({m?.city}) · {n.category} · {formatCurrency(n.cost)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" onClick={() => moderateNeed(n.id, 'approved')}>
                      <Check className="h-3.5 w-3.5" />
                      اعتماد ونشر
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => moderateNeed(n.id, 'rejected')}>
                      <X className="h-3.5 w-3.5" />
                      رفض
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Comprehensive Management Tabs */}
      <Tabs.Root defaultValue="needs" className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 rounded-2xl surface-card p-1.5">
          {[
            ['needs', 'الاحتياجات'],
            ['mosques', 'المساجد'],
            ['users', 'المستخدمون'],
            ['map', 'الخريطة الإدارية'],
            ['categories', 'التصنيفات والمخزون'],
            ['content', 'الصفحة الرئيسية والإشعارات'],
            ['audit', 'سجل الأحداث'],
          ].map(([val, label]) => (
            <Tabs.Trigger
              key={val}
              value={val}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--ammar-ink-muted)] data-[state=active]:bg-[var(--ammar-primary)] data-[state=active]:text-white cursor-pointer"
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="needs" className="space-y-3">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-[var(--ammar-ink-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث شامل في الاحتياجات..."
              className="w-full rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface)] py-2 pr-9 pl-3 text-xs"
            />
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredNeeds.map((n) => {
              const m = mosques.find((item) => item.id === n.mosqueId);
              return (
                <Card key={n.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{n.title}</strong>
                    <span className="text-[var(--ammar-ink-muted)]">({m?.name})</span>
                    <ReviewBadge status={n.reviewStatus} />
                    <ExecutionBadge stage={n.executionStage} />
                  </div>
                  <div className="flex gap-1.5">
                    {n.reviewStatus !== 'approved' && (
                      <Button size="sm" onClick={() => moderateNeed(n.id, 'approved')}>
                        اعتماد
                      </Button>
                    )}
                    {n.reviewStatus !== 'rejected' && (
                      <Button size="sm" variant="outline" onClick={() => moderateNeed(n.id, 'rejected')}>
                        تعليق/رفض
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </Tabs.Content>

        <Tabs.Content value="mosques" className="space-y-4">
          <Card className="p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newMosqueName.trim()) return;
                addMosque({
                  name: newMosqueName.trim(),
                  city: newMosqueCity,
                  region: `منطقة ${newMosqueCity}`,
                  district: newMosqueDistrict,
                  lat: 24.75,
                  lng: 46.65,
                  imageKey: 'najdi',
                  beforeImageKey: 'interior-before',
                  afterImageKey: 'interior-after',
                  capacity: 320,
                  builtYearHijri: 1442,
                  facilities: ['مصلى الرجال', 'مصلى النساء', 'منطقة الوضوء'],
                  description: 'مسجد تجريبي مضاف من لوحة السوبر أدمن.',
                  hasWomenSection: true,
                  hasParking: true,
                  wuduStations: 10,
                  active: true,
                });
                setNewMosqueName('');
              }}
              className="flex flex-wrap gap-2 items-end text-xs"
            >
              <div className="flex-1 min-w-[180px]">
                <label className="mb-1 block font-semibold">إضافة مسجد جديد</label>
                <input
                  type="text"
                  value={newMosqueName}
                  onChange={(e) => setNewMosqueName(e.target.value)}
                  placeholder="اسم المسجد"
                  className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
                />
              </div>
              <input
                type="text"
                value={newMosqueCity}
                onChange={(e) => setNewMosqueCity(e.target.value)}
                placeholder="المدينة"
                className="w-32 rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
              />
              <input
                type="text"
                value={newMosqueDistrict}
                onChange={(e) => setNewMosqueDistrict(e.target.value)}
                placeholder="الحي"
                className="w-32 rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
                إضافة
              </Button>
            </form>
          </Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {mosques.map((m) => (
              <Card key={m.id} className="p-3.5 text-xs flex justify-between items-center">
                <div>
                  <div className="font-bold">{m.name}</div>
                  <div className="text-[var(--ammar-ink-muted)]">
                    {m.city} · {m.district}
                  </div>
                </div>
                <span className="font-semibold text-[#246A4D]">{m.active ? 'نشط' : 'متوقف'}</span>
              </Card>
            ))}
          </div>
        </Tabs.Content>

        <Tabs.Content value="users" className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {users.map((u) => (
            <Card key={u.id} className="p-4 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-sm">{u.name}</div>
                <div className="text-[var(--ammar-ink-muted)]">
                  {u.email} · الدور: {u.role} · الرصيد: {formatCurrency(u.walletBalance)}
                </div>
              </div>
              <Button
                size="sm"
                variant={u.active ? 'secondary' : 'primary'}
                onClick={() => updateUserAccount(u.id, { active: !u.active })}
              >
                {u.active ? 'تعطيل مؤقت' : 'تفعيل'}
              </Button>
            </Card>
          ))}
        </Tabs.Content>

        <Tabs.Content value="map">
          <SaudiAtlasMap
            mosques={mosques}
            needs={needs}
            contributions={contributions}
            theme={settings.theme}
            favorites={[]}
            userLocation={settings.manualLocation}
            onLocationChange={(loc) => updateSettings({ manualLocation: loc })}
            heightClass="h-[480px]"
            compact
          />
        </Tabs.Content>

        <Tabs.Content value="categories" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-4 space-y-3 text-xs">
            <h3 className="font-bold text-sm">إدارة التصنيفات</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addCategory(newCatName, [newCatName]);
                setNewCatName('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="اسم تصنيف جديد..."
                className="flex-1 rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
              />
              <Button type="submit" size="sm">
                إضافة تصنيف
              </Button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(categories).map((cat) => (
                <span key={cat} className="rounded-full bg-[var(--ammar-surface-alt)] px-3 py-1 font-semibold">
                  {cat}
                </span>
              ))}
            </div>
          </Card>

          <Card className="p-4 space-y-2 text-xs max-h-72 overflow-y-auto">
            <h3 className="font-bold text-sm">ملخص المخزون على مستوى المساجد ({inventory.length})</h3>
            {inventory.slice(0, 15).map((item) => (
              <div key={item.id} className="flex justify-between border-b border-[var(--ammar-border)] pb-1">
                <span>{item.title} ({item.mosqueId})</span>
                <strong>{item.quantity} {item.unit}</strong>
              </div>
            ))}
          </Card>
        </Tabs.Content>

        <Tabs.Content value="content" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold">التحكم بمحتوى الرئيسية والهوية والميزات التجريبية</h3>
            <div>
              <label className="mb-1 block font-semibold">عنوان الصفحة الرئيسية</label>
              <input
                type="text"
                value={settings.heroTitle}
                onChange={(e) => updateSettings({ heroTitle: e.target.value })}
                className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">الكلمة المميزة</label>
              <input
                type="text"
                value={settings.heroHighlight}
                onChange={(e) => updateSettings({ heroHighlight: e.target.value })}
                className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button size="sm" variant="danger" onClick={() => void resetDemoData()}>
                <RotateCcw className="h-3.5 w-3.5" />
                استعادة البيانات الافتراضية
              </Button>
            </div>
          </Card>

          <Card className="p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold">بث إشعار داخلي لجميع المستخدمين</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!notifTitle.trim()) return;
                broadcastNotification(notifTitle.trim(), notifBody.trim());
                setNotifTitle('');
                setNotifBody('');
              }}
              className="space-y-2"
            >
              <input
                type="text"
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="عنوان الإشعار..."
                className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3 py-2"
              />
              <textarea
                rows={2}
                value={notifBody}
                onChange={(e) => setNotifBody(e.target.value)}
                placeholder="نص الإشعار..."
                className="w-full rounded-xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-2.5"
              />
              <Button type="submit" size="sm">
                إرسال الإشعار الآن
              </Button>
            </form>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="audit" className="space-y-2 max-h-96 overflow-y-auto">
          {events.map((ev) => (
            <Card key={ev.id} className="p-3.5 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="rounded bg-[var(--ammar-surface-alt)] px-2 py-0.5 font-mono text-[10px] ml-2">
                  {ev.action}
                </span>
                <strong>{ev.summary}</strong>
              </div>
              <span className="text-[var(--ammar-ink-muted)]">
                {ev.actorName} · {formatDateTime(ev.createdAt)}
              </span>
            </Card>
          ))}
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
