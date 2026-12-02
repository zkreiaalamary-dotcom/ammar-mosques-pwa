import { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, PackageCheck, Truck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { InKindReservation, Mosque, Need } from '@/db/schema';
import { useAmmarStore } from '@/store/useAmmarStore';
import { generateQrDataUrl } from '@/utils/exporters';
import { formatCountdown, formatCurrency } from '@/utils/formatters';
import { Button, Modal } from '../ui/Primitives';

export function InKindModal({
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
  const navigate = useNavigate();
  const { createReservation, activeRole, switchRole } = useAmmarStore();
  const [quantity, setQuantity] = useState(1);
  const [deliveryMethod, setDeliveryMethod] =
    useState<InKindReservation['deliveryMethod']>('self_dropoff');
  const [created, setCreated] = useState<InKindReservation | null>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && need) {
      setQuantity(1);
      setDeliveryMethod('self_dropoff');
      setCreated(null);
      setQrUrl('');
      setError('');
    }
  }, [open, need?.id]);

  useEffect(() => {
    if (!created) return;
    void generateQrDataUrl(created.qrPayload).then(setQrUrl);
  }, [created]);

  if (!need) return null;

  const handleReserve = () => {
    setError('');
    const res = createReservation({ needId: need.id, quantity, deliveryMethod });
    if (!res.ok || !res.reservation) {
      setError(res.error ?? 'تعذر إنشاء الحجز.');
      return;
    }
    setCreated(res.reservation);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={created ? 'تم تأكيد الحجز العيني التجريبي' : `تبرع عيني: ${need.title}`}
      subtitle={mosque ? `${mosque.name} — ${mosque.city}` : undefined}
    >
      {created ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#246A4D]/15 text-[#246A4D] dark:text-[#8EE0B9]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <div className="text-xs text-[var(--ammar-ink-muted)]">رمز الحجز العيني</div>
            <div className="mt-0.5 text-xl font-bold tracking-wider text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
              {created.code}
            </div>
          </div>

          {qrUrl && (
            <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-[var(--ammar-border)] bg-[#FFFCF5] p-3">
              <img src={qrUrl} alt={`رمز QR للحجز ${created.code}`} className="h-40 w-40" />
              <span className="mt-1.5 text-[11px] font-medium text-[#26221C]">
                يعرض هذا الرمز لمدير المسجد عند التسليم
              </span>
            </div>
          )}

          <div className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--ammar-surface-alt)] px-3 py-2 text-xs text-[var(--ammar-ink)]">
            <CalendarClock className="h-4 w-4 text-[var(--ammar-gold)]" />
            <span>المهلة المتبقية للحجز: {formatCountdown(created.expiresAt)}</span>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="primary"
              onClick={() => {
                onOpenChange(false);
                navigate('/journey');
              }}
            >
              إدارة الحجز وتمديده في رحلتي
            </Button>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              إغلاق
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {activeRole === 'visitor' && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#C2A26B]/45 bg-[#C2A26B]/15 p-3 text-xs">
              <span>بدّل إلى حساب المتبرع لربط الحجز بسجلك وإشعارات الاستلام.</span>
              <Button size="sm" variant="gold" onClick={() => switchRole('donor', 'donor')}>
                تفعيل المتبرع
              </Button>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ammar-ink)]">
              الكمية المراد حجزها (المطلوب إجمالاً: {need.quantity} {need.unitLabel})
            </label>
            <input
              type="number"
              min={1}
              max={Math.max(1, need.quantity)}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Math.min(need.quantity, Number(e.target.value))))}
              className="w-full rounded-2xl border border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] px-3.5 py-2.5 text-sm font-bold text-[var(--ammar-ink)]"
            />
            <p className="mt-1 text-[11px] text-[var(--ammar-ink-muted)]">
              القيمة التقديرية للكمية المختارة:{' '}
              <strong>
                {formatCurrency(Math.round((need.cost / Math.max(1, need.quantity)) * quantity))}
              </strong>
            </p>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[var(--ammar-ink)]">
              طريقة التوصيل التجريبية
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {[
                { id: 'self_dropoff', label: 'تسليم مباشر للمسجد', icon: PackageCheck },
                { id: 'mosque_pickup', label: 'استلام من مندوب المسجد', icon: Truck },
                { id: 'courier_demo', label: 'شركة توصيل محلية', icon: Truck },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = deliveryMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeliveryMethod(opt.id as InKindReservation['deliveryMethod'])}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition cursor-pointer ${
                      active
                        ? 'border-[var(--ammar-primary)] bg-[var(--ammar-primary)]/10 text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]'
                        : 'border-[var(--ammar-border)] bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink-muted)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="font-semibold">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-[#B44338]">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button variant="gold" onClick={handleReserve}>
              إنشاء حجز عيني برمز QR
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
