import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CalendarClock,
  Download,
  Heart,
  QrCode,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeUserAchievements,
  useAmmarStore,
} from '@/store/useAmmarStore';
import {
  exportContributionReceiptPdf,
  exportReservationProofPdf,
  generateQrDataUrl,
} from '@/utils/exporters';
import { formatCountdown, formatCurrency, formatDateTime } from '@/utils/formatters';
import { Button, Card, EmptyState, Modal } from '@/components/ui/Primitives';

export function JourneyPage() {
  const navigate = useNavigate();
  const {
    users,
    activeUserId,
    activeRole,
    mosques,
    needs,
    contributions,
    reservations,
    recurring,
    profiles,
    switchRole,
    topUpDemoWallet,
    extendReservation,
    cancelReservation,
    cancelRecurringPledge,
  } = useAmmarStore();

  const [qrModalCode, setQrModalCode] = useState<{ title: string; payload: string } | null>(null);
  const [qrImage, setQrImage] = useState('');

  useEffect(() => {
    if (!qrModalCode) return;
    void generateQrDataUrl(qrModalCode.payload).then(setQrImage);
  }, [qrModalCode]);

  const activeUser = users.find((u) => u.id === activeUserId) ?? users[1];
  const profile = profiles[activeUserId] ?? {
    favorites: [],
    savedNeeds: [],
    viewedMosques: [],
    compareMosques: [],
  };

  const myContributions = useMemo(
    () => contributions.filter((c) => c.userId === activeUserId && c.status === 'succeeded'),
    [contributions, activeUserId],
  );
  const myReservations = useMemo(
    () => reservations.filter((r) => r.userId === activeUserId),
    [reservations, activeUserId],
  );
  const myRecurring = useMemo(
    () => recurring.filter((r) => r.userId === activeUserId),
    [recurring, activeUserId],
  );
  const achievements = useMemo(
    () => computeUserAchievements(activeUserId, contributions, reservations, needs),
    [activeUserId, contributions, reservations, needs],
  );

  const chartData = useMemo(() => {
    const grouped = new Map<string, number>();
    [...myContributions].reverse().forEach((c) => {
      const label = c.createdAt.slice(5, 10);
      grouped.set(label, (grouped.get(label) ?? 0) + c.amount);
    });
    return Array.from(grouped.entries()).map(([date, amount]) => ({ date, amount }));
  }, [myContributions]);

  const totalSpent = myContributions.reduce((s, c) => s + c.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display-ar text-2xl sm:text-3xl font-bold text-[var(--ammar-ink)]">
            رحلة العطاء والإنجازات
          </h1>
          <p className="text-xs text-[var(--ammar-ink-muted)]">
            محفظتك الافتراضية، مساهماتك، حجوزاتك العينية برمز QR، وشارات الأثر المتجددة
          </p>
        </div>

        {activeRole === 'visitor' && (
          <Button variant="gold" onClick={() => switchRole('donor', 'donor')}>
            تفعيل حساب المتبرع (سارة العتيبي)
          </Button>
        )}
      </div>

      {/* Wallet & Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--ammar-ink-muted)]">
            <span>الرصيد الافتراضي المتاح</span>
            <Wallet className="h-4 w-4 text-[var(--ammar-gold)]" />
          </div>
          <div className="text-2xl font-bold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
            {formatCurrency(activeUser.walletBalance)}
          </div>
          <Button size="sm" variant="secondary" onClick={() => topUpDemoWallet(5000)}>
            + شحن 5,000 ر.س افتراضي
          </Button>
        </Card>

        <Card className="p-5 space-y-1">
          <div className="text-xs text-[var(--ammar-ink-muted)]">إجمالي مساهماتك التجريبية</div>
          <div className="text-2xl font-bold text-[var(--ammar-ink)]">{formatCurrency(totalSpent)}</div>
          <p className="text-xs text-[var(--ammar-ink-muted)]">{myContributions.length} عملية موثقة</p>
        </Card>

        <Card className="p-5 space-y-1">
          <div className="text-xs text-[var(--ammar-ink-muted)]">الحجوزات العينية</div>
          <div className="text-2xl font-bold text-[var(--ammar-ink)]">{myReservations.length}</div>
          <p className="text-xs text-[var(--ammar-ink-muted)]">
            مستلم: {myReservations.filter((r) => r.status === 'received').length}
          </p>
        </Card>

        <Card className="p-5 space-y-1">
          <div className="text-xs text-[var(--ammar-ink-muted)]">الإنجازات المفتوحة</div>
          <div className="text-2xl font-bold text-[#C2A26B]">
            {achievements.filter((a) => a.unlocked).length} / {achievements.length}
          </div>
          <p className="text-xs text-[var(--ammar-ink-muted)]">شارات تفاعلية مرتبطة بأفعالك</p>
        </Card>
      </div>

      {/* Achievements Center */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-[var(--ammar-gold)]" />
          <h2 className="text-lg font-bold text-[var(--ammar-ink)]">مركز الإنجازات والشارات</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {achievements.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-2xl border p-4 text-xs space-y-2 transition ${
                badge.unlocked
                  ? 'border-[#C2A26B] bg-[#C2A26B]/14'
                  : 'border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] opacity-70'
              }`}
            >
              <div className="flex items-center justify-between">
                <Award className={`h-5 w-5 ${badge.unlocked ? 'text-[#C2A26B]' : 'text-[var(--ammar-ink-soft)]'}`} />
                <span className="font-bold">{badge.progressText}</span>
              </div>
              <div className="font-bold text-sm text-[var(--ammar-ink)]">{badge.title}</div>
              <p className="text-[11px] text-[var(--ammar-ink-muted)]">{badge.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Contribution Timeline Chart */}
      {chartData.length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-bold text-[var(--ammar-ink)]">مسار مساهماتك بمرور الوقت</h2>
          <div className="h-56 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="ammarArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#234E3F" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#234E3F" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#8A8375" fontSize={11} />
                <YAxis stroke="#8A8375" fontSize={11} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#234E3F"
                  strokeWidth={2.5}
                  fill="url(#ammarArea)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Contributions & In-Kind Reservations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <h2 className="text-base font-bold text-[var(--ammar-ink)]">سجل المساهمات وإيصالات PDF</h2>
          {myContributions.length === 0 ? (
            <EmptyState
              title="لا توجد مساهمات بعد"
              description="اختر احتياجًا في أي مسجد لتنفيذ أول مساهمة تجريبية."
              action={<Button onClick={() => navigate('/explore')}>استكشاف الاحتياجات</Button>}
            />
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {myContributions.map((c) => {
                const need = needs.find((n) => n.id === c.needId);
                const mosque = mosques.find((m) => m.id === c.mosqueId);
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--ammar-ink)]">{need?.title ?? c.needId}</div>
                        <div className="text-[11px] text-[var(--ammar-ink-muted)]">
                          {mosque?.name} · {c.receiptNo} · {formatDateTime(c.createdAt)}
                        </div>
                      </div>
                      <strong className="text-sm text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                        {formatCurrency(c.amount)}
                      </strong>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="gold"
                        onClick={() => void exportContributionReceiptPdf(c, need, mosque)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        إيصال PDF
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => navigate(`/needs/${c.needId}`)}>
                        جواز الأثر
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Recurring Pledges */}
          {myRecurring.length > 0 && (
            <div className="pt-3 border-t border-[var(--ammar-border)] space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-[var(--ammar-ink)]">
                <RefreshCw className="h-3.5 w-3.5 text-[var(--ammar-gold)]" />
                المساهمات الدورية التجريبية
              </h3>
              {myRecurring.map((rec) => {
                const need = needs.find((n) => n.id === rec.needId);
                return (
                  <div key={rec.id} className="flex items-center justify-between rounded-xl bg-[var(--ammar-surface-alt)] px-3 py-2 text-xs">
                    <span>
                      {need?.title} — <strong>{formatCurrency(rec.amount)}</strong> شهريًا
                    </span>
                    {rec.active ? (
                      <button
                        type="button"
                        onClick={() => cancelRecurringPledge(rec.id)}
                        className="text-[#B44338] font-bold cursor-pointer"
                      >
                        إيقاف
                      </button>
                    ) : (
                      <span className="text-[var(--ammar-ink-muted)]">متوقفة</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Active In-Kind Reservations */}
        <Card className="p-5 space-y-4">
          <h2 className="text-base font-bold text-[var(--ammar-ink)]">حجوزاتي العينية</h2>
          {myReservations.length === 0 ? (
            <EmptyState
              title="لا توجد حجوزات عينية"
              description="يمكنك حجز بند عيني من صفحة أي احتياج والحصول على رمز QR ومتابعة التسليم."
            />
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {myReservations.map((r) => {
                const need = needs.find((n) => n.id === r.needId);
                const mosque = mosques.find((m) => m.id === r.mosqueId);
                return (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--ammar-ink)]">
                          {r.code} · {need?.title ?? r.needId}
                        </div>
                        <div className="text-[11px] text-[var(--ammar-ink-muted)]">
                          {mosque?.name} · الكمية: {r.quantity} · الحالة: <strong>{r.status}</strong>
                        </div>
                      </div>
                      {(r.status === 'active' || r.status === 'extended') && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#C2A26B]/20 px-2 py-0.5 text-[10px] font-bold">
                          <CalendarClock className="h-3 w-3" />
                          {formatCountdown(r.expiresAt)}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setQrModalCode({ title: r.code, payload: r.qrPayload })}
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        عرض QR
                      </Button>
                      {(r.status === 'active' || r.status === 'extended') && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => extendReservation(r.id)}>
                            تمديد 48 ساعة
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => cancelReservation(r.id)}>
                            إلغاء الحجز
                          </Button>
                        </>
                      )}
                      {r.status === 'received' && (
                        <Button
                          size="sm"
                          variant="gold"
                          onClick={() => void exportReservationProofPdf(r, need, mosque)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          شهادة الاستلام
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Favorites */}
          <div className="pt-3 border-t border-[var(--ammar-border)] space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-[var(--ammar-ink)]">
              <Heart className="h-3.5 w-3.5 text-[#B44338]" />
              المساجد المفضلة ({profile.favorites.length})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {profile.favorites.map((fid) => {
                const fm = mosques.find((m) => m.id === fid);
                if (!fm) return null;
                return (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => navigate(`/mosques/${fid}`)}
                    className="rounded-full border border-[var(--ammar-border)] bg-[var(--ammar-surface)] px-3 py-1 text-xs font-semibold hover:border-[var(--ammar-gold)] cursor-pointer"
                  >
                    {fm.name} ({fm.city})
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      <Modal
        open={Boolean(qrModalCode)}
        onOpenChange={(v) => !v && setQrModalCode(null)}
        title={`رمز QR للحجز ${qrModalCode?.title ?? ''}`}
      >
        <div className="text-center space-y-3">
          {qrImage && <img src={qrImage} alt="رمز QR" className="mx-auto h-52 w-52 rounded-2xl border p-2 bg-white" />}
          <p className="text-xs text-[var(--ammar-ink-muted)]">
            يعرض هذا الرمز لمدير المسجد عند التسليم لتأكيد الاستلام وإصدار الشهادة.
          </p>
        </div>
      </Modal>
    </div>
  );
}
