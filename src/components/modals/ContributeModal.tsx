import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Gift,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { Contribution, Mosque, Need } from '@/db/schema';
import { getNeedRaisedAmount, useAmmarStore } from '@/store/useAmmarStore';
import { exportContributionReceiptPdf } from '@/utils/exporters';
import { formatCurrency } from '@/utils/formatters';
import { Button, Modal, ProgressBar } from '../ui/Primitives';

export function ContributeModal({
  open,
  onOpenChange,
  need,
  mosque,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  need: Need | null;
  mosque: Mosque | undefined;
}) {
  const {
    users,
    activeUserId,
    activeRole,
    contributions,
    submitContribution,
    topUpDemoWallet,
    switchRole,
  } = useAmmarStore();

  const activeUser = users.find((u) => u.id === activeUserId) ?? users[1];
  const raised = need ? getNeedRaisedAmount(need.id, contributions) : 0;
  const remaining = need ? Math.max(0, need.cost - raised) : 0;

  const [amount, setAmount] = useState<number>(200);
  const [anonymous, setAnonymous] = useState(false);
  const [giftTo, setGiftTo] = useState('');
  const [recurringMonthly, setRecurringMonthly] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdContrib, setCreatedContrib] = useState<Contribution | null>(null);

  useEffect(() => {
    if (open && need) {
      setAmount(remaining > 0 ? Math.min(remaining, Math.max(100, Math.round(remaining / 2))) : 100);
      setAnonymous(false);
      setGiftTo('');
      setRecurringMonthly(false);
      setSimulateFailure(false);
      setErrorMsg('');
      setCreatedContrib(null);
    }
  }, [open, need?.id]);

  if (!need) return null;

  const handleConfirm = () => {
    setErrorMsg('');
    const res = submitContribution({
      needId: need.id,
      amount,
      anonymous,
      giftTo,
      recurringMonthly,
      simulateFailure,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? 'تعذر إتمام العملية التجريبية.');
      return;
    }
    if (res.contribution) {
      setCreatedContrib(res.contribution);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={createdContrib ? 'تمت المساهمة التجريبية بنجاح' : `المساهمة في: ${need.title}`}
      subtitle={mosque ? `${mosque.name} — ${mosque.city} (بيئة محاكاة محلية غير مالية)` : undefined}
    >
      {createdContrib ? (
        <div className="space-y-5 py-2 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#246A4D]/15 text-[#246A4D] dark:text-[#8EE0B9]">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-[var(--ammar-ink)]">جزاكم الله خيرًا</h3>
            <p className="mt-1 text-sm text-[var(--ammar-ink-muted)]">
              تم توثيق مساهمتك الافتراضية بمبلغ{' '}
              <strong className="text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
                {formatCurrency(createdContrib.amount)}
              </strong>{' '}
              وتحديث تقدم الاحتياج وسجل الأثر والإشعارات فورًا.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-4 text-right text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[var(--ammar-ink-muted)]">رقم الإيصال التجريبي:</span>
              <span className="font-bold text-[var(--ammar-ink)]">{createdContrib.receiptNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ammar-ink-muted)]">الاسم الظاهر:</span>
              <span className="font-semibold text-[var(--ammar-ink)]">{createdContrib.donorDisplayName}</span>
            </div>
            {createdContrib.giftTo && (
              <div className="flex justify-between">
                <span className="text-[var(--ammar-ink-muted)]">الإهداء:</span>
                <span className="font-semibold text-[var(--ammar-ink)]">{createdContrib.giftTo}</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <Button
              variant="gold"
              onClick={() => void exportContributionReceiptPdf(createdContrib, need, mosque)}
            >
              <Download className="h-4 w-4" />
              تحميل إيصال PDF تجريبي
            </Button>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              متابعة الاستكشاف
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Need funding summary */}
          <div className="rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] p-3.5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-[var(--ammar-ink-muted)]">
                المتبقي للاكتمال: <strong className="text-[var(--ammar-ink)]">{formatCurrency(remaining)}</strong>
              </span>
              <span className="text-[var(--ammar-ink-muted)]">
                التكلفة التقديرية: <strong>{formatCurrency(need.cost)}</strong>
              </span>
            </div>
            <ProgressBar value={raised} max={need.cost} />
          </div>

          {activeRole !== 'donor' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C2A26B]/45 bg-[#C2A26B]/15 p-3 text-xs">
              <span>
                أنت حاليًا على دور <strong>{activeRole === 'visitor' ? 'زائر' : activeRole === 'manager' ? 'مدير مسجد' : 'سوبر أدمن'}</strong>. بدّل إلى حساب المتبرع لتنفيذ المساهمة الافتراضية.
              </span>
              <Button size="sm" variant="gold" onClick={() => switchRole('donor', 'donor')}>
                تفعيل حساب المتبرع
              </Button>
            </div>
          )}

          {/* Wallet Info */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--ammar-border)] px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-[var(--ammar-gold)]" />
              <span>رصيد المحفظة الافتراضية:</span>
              <strong className="text-sm text-[var(--ammar-ink)]">
                {formatCurrency(activeUser.walletBalance)}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => topUpDemoWallet(2500)}
              className="rounded-xl bg-[var(--ammar-surface-alt)] px-2.5 py-1 font-semibold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)] hover:brightness-95 cursor-pointer"
            >
              + شحن 2,500 ر.س افتراضي
            </button>
          </div>

          {/* Preset amount buttons */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[var(--ammar-ink)]">
              اختر مبلغ المساهمة الافتراضية
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[100, 250, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`rounded-2xl border py-2 text-xs font-bold transition cursor-pointer ${
                    amount === preset
                      ? 'border-[var(--ammar-primary)] bg-[var(--ammar-primary)] text-white'
                      : 'border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink)]'
                  }`}
                >
                  {preset} ر.س
                </button>
              ))}
              <button
                type="button"
                disabled={remaining <= 0}
                onClick={() => setAmount(remaining)}
                className={`rounded-2xl border py-2 text-xs font-bold transition cursor-pointer ${
                  amount === remaining && remaining > 0
                    ? 'border-[#C2A26B] bg-[#C2A26B] text-[#1A1611]'
                    : 'border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink)]'
                }`}
              >
                كامل المتبقي
              </button>
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="number"
                min={10}
                step={10}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                aria-label="مبلغ مخصص"
                className="w-full rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3.5 py-2.5 text-sm font-bold text-[var(--ammar-ink)]"
              />
              <span className="text-xs font-semibold text-[var(--ammar-ink-muted)]">ر.س</span>
            </div>
          </div>

          {/* Gift & Options */}
          <div className="space-y-2.5">
            <div className="relative">
              <Gift className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[var(--ammar-gold)]" />
              <input
                type="text"
                value={giftTo}
                onChange={(e) => setGiftTo(e.target.value)}
                placeholder="إهداء المساهمة (اختياري، مثال: عن الوالدين)"
                className="w-full rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] py-2.5 pr-9 pl-3 text-xs text-[var(--ammar-ink)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2 rounded-2xl border border-[var(--ammar-border)] p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="h-4 w-4 accent-[var(--ammar-primary)]"
                />
                <span>إظهار الاسم كـ «فاعل خير»</span>
              </label>
              <label className="flex items-center gap-2 rounded-2xl border border-[var(--ammar-border)] p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recurringMonthly}
                  onChange={(e) => setRecurringMonthly(e.target.checked)}
                  className="h-4 w-4 accent-[var(--ammar-primary)]"
                />
                <RefreshCw className="h-3.5 w-3.5 text-[var(--ammar-gold)]" />
                <span>مساهمة شهرية متكررة</span>
              </label>
            </div>

            {/* Failure Simulation Toggle for QA Testing */}
            <label className="flex items-center justify-between gap-2 rounded-2xl border border-dashed border-[#B44338]/40 bg-[#B44338]/5 px-3 py-2 text-[11px] text-[var(--ammar-ink-muted)] cursor-pointer">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-[#B44338]" />
                محاكاة فشل العملية (لأغراض اختبار معالجة الأخطاء)
              </span>
              <input
                type="checkbox"
                data-testid="simulate-failure-checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
                className="h-4 w-4 accent-[#B44338]"
              />
            </label>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#B44338]/35 bg-[#B44338]/10 px-3.5 py-2.5 text-xs font-medium text-[#A53429] dark:text-[#F48B80]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="flex items-center gap-1 text-[11px] text-[var(--ammar-ink-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--ammar-gold)]" />
              بدون خصم مالي حقيقي
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                إلغاء
              </Button>
              <Button variant="primary" onClick={handleConfirm} disabled={activeRole === 'visitor'}>
                تأكيد المساهمة التجريبية
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
