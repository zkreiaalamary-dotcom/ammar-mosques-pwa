import { Box, CheckCircle2, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Need } from '@/db/schema';
import { formatDateTime } from '@/utils/formatters';
import { BeforeAfterSlider } from '../ui/BeforeAfterSlider';
import { Button } from '../ui/Primitives';

const MILESTONES: Array<{ key: string; title: string }> = [
  { key: 'submitted', title: 'تقديم الاحتياج ورصد الحالة' },
  { key: 'approved', title: 'الاعتماد والنشر' },
  { key: 'contributed', title: 'المساهمات المجتمعية' },
  { key: 'funded', title: 'اكتمال التمويل' },
  { key: 'purchased', title: 'إتمام الشراء' },
  { key: 'received', title: 'الاستلام في المسجد' },
  { key: 'installed', title: 'التركيب والتشغيل' },
  { key: 'completed', title: 'اكتمال التنفيذ وظهور الأثر' },
];

export function ImpactPassportTimeline({ need }: { need: Need }) {
  const navigate = useNavigate();

  const reachedSet = new Set<string>(need.timeline.map((t) => t.stage));
  const entryMap = new Map<string, Need['timeline'][number]>();
  for (const item of need.timeline) {
    entryMap.set(item.stage, item);
  }

  return (
    <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ammar-gold)]">
            جواز الأثر الرقمي
          </span>
          <h3 className="text-lg font-bold text-[var(--ammar-ink)]">رحلة الإعمار من الرصد حتى الأثر</h3>
        </div>
        <Button
          size="sm"
          variant="gold"
          onClick={() => navigate(`/studio?mosque=${need.mosqueId}&zone=${need.zone}`)}
        >
          <Box className="h-4 w-4" />
          اعرض الأثر في 3D
        </Button>
      </div>

      {/* Interactive Vertical Timeline */}
      <div className="relative space-y-3 pr-5 before:absolute before:right-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--ammar-border-strong)]">
        {MILESTONES.map((step) => {
          const hit = entryMap.get(step.key);
          const done = reachedSet.has(step.key);
          return (
            <div key={step.key} className="relative flex items-start gap-3">
              <div
                className={`absolute -right-[19px] top-1 flex h-5 w-5 items-center justify-center rounded-full border ${
                  done
                    ? 'border-[#246A4D] bg-[#246A4D] text-white'
                    : 'border-[var(--ammar-border-strong)] bg-[var(--ammar-surface)] text-[var(--ammar-ink-soft)]'
                }`}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3 w-3" />}
              </div>
              <div
                className={`flex-1 rounded-2xl border p-3 transition ${
                  done
                    ? 'border-[var(--ammar-border-strong)] bg-[var(--ammar-surface-alt)]'
                    : 'border-dashed border-[var(--ammar-border)] opacity-65'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--ammar-ink)]">
                    {hit?.label ?? step.title}
                  </span>
                  {hit && (
                    <span className="text-[11px] text-[var(--ammar-ink-muted)]">
                      {formatDateTime(hit.at)} · {hit.actor}
                    </span>
                  )}
                </div>
                {hit?.note && (
                  <p className="mt-1 text-xs text-[var(--ammar-ink-muted)]">{hit.note}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Before / After visual comparison */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--ammar-ink)]">
          <span>مقارنة التوثيق البصري (قبل وبعد)</span>
          <span className="text-[var(--ammar-ink-muted)]">
            {need.executionStage === 'completed'
              ? 'مكتمل التنفيذ — اسحب للمعاينة'
              : 'معاينة توثيقية مستهدفة بعد الاكتمال'}
          </span>
        </div>
        <BeforeAfterSlider
          beforeSrc={need.photo || '/images/interior-before.webp'}
          afterSrc={need.afterPhoto || '/images/interior-after.webp'}
          heightClass="h-56 sm:h-72"
        />
      </div>
    </div>
  );
}
