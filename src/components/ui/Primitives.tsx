import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Sparkles } from 'lucide-react';
import type { PriorityLevel, ExecutionStage, ReviewStatus } from '@/db/schema';
import { EXECUTION_STAGE_LABELS, PRIORITY_LABELS } from '@/db/seed';

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'gold' | 'ghost' | 'danger' | 'outline';
    size?: 'sm' | 'md' | 'lg';
  }
>(({ className, variant = 'primary', size = 'md', children, ...props }, ref) => {
  const variants = {
    primary:
      'bg-[var(--ammar-primary)] text-[#FFFCF5] hover:bg-[var(--ammar-primary-hover)] shadow-sm active:scale-[0.98]',
    secondary:
      'bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink)] hover:brightness-95 border border-[var(--ammar-border)] active:scale-[0.98]',
    gold: 'bg-gradient-to-l from-[#C2A26B] to-[#A9874E] text-[#1A1611] font-semibold hover:brightness-105 shadow-sm active:scale-[0.98]',
    outline:
      'border border-[var(--ammar-border-strong)] text-[var(--ammar-ink)] bg-transparent hover:bg-[var(--ammar-surface-alt)] active:scale-[0.98]',
    ghost: 'bg-transparent text-[var(--ammar-ink-muted)] hover:bg-[var(--ammar-surface-alt)] hover:text-[var(--ammar-ink)]',
    danger: 'bg-[#B44338] text-white hover:bg-[#99362C] active:scale-[0.98]',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-xl gap-1.5',
    md: 'px-4 py-2.5 text-sm rounded-2xl gap-2',
    lg: 'px-6 py-3.5 text-base rounded-2xl gap-2.5',
  };
  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none cursor-pointer whitespace-nowrap',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
Button.displayName = 'Button';

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'surface-card rounded-3xl transition-shadow duration-200',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const styles: Record<PriorityLevel, string> = {
    critical: 'bg-[#B44338]/12 text-[#A53429] dark:text-[#F48B80] border-[#B44338]/30',
    high: 'bg-[#C2A26B]/18 text-[#7C5B23] dark:text-[#E5CFA9] border-[#C2A26B]/40',
    medium: 'bg-[#3A6B58]/14 text-[#234E3F] dark:text-[#9FD1BC] border-[#3A6B58]/30',
    normal: 'bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink-muted)] border-[var(--ammar-border)]',
  };
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', styles[priority])}>
      {priority === 'critical' && <span className="h-1.5 w-1.5 rounded-full bg-[#B44338] animate-pulse" />}
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

export function ExecutionBadge({ stage }: { stage: ExecutionStage }) {
  const styles: Record<ExecutionStage, string> = {
    open: 'bg-[var(--ammar-surface-alt)] text-[var(--ammar-ink-muted)] border-[var(--ammar-border)]',
    funded: 'bg-[#C2A26B]/20 text-[#7A5922] dark:text-[#E5CFA9] border-[#C2A26B]/40',
    purchased: 'bg-[#2B5E78]/15 text-[#2B5E78] dark:text-[#8BC3DE] border-[#2B5E78]/30',
    received: 'bg-[#3A6B58]/15 text-[#234E3F] dark:text-[#9FD1BC] border-[#3A6B58]/30',
    installed: 'bg-[#3A6B58]/22 text-[#1B3E32] dark:text-[#B8DFCE] border-[#3A6B58]/40',
    completed: 'bg-[#246A4D]/18 text-[#1B573E] dark:text-[#8EE0B9] border-[#246A4D]/35',
  };
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', styles[stage])}>
      {EXECUTION_STAGE_LABELS[stage]}
    </span>
  );
}

export function ReviewBadge({ status }: { status: ReviewStatus }) {
  const map: Record<ReviewStatus, { label: string; cls: string }> = {
    approved: {
      label: 'معتمد ومنشور',
      cls: 'bg-[#246A4D]/15 text-[#1B573E] dark:text-[#8EE0B9] border-[#246A4D]/30',
    },
    pending: {
      label: 'قيد المراجعة',
      cls: 'bg-[#C2A26B]/20 text-[#7A5922] dark:text-[#E5CFA9] border-[#C2A26B]/40',
    },
    rejected: {
      label: 'مرفوض',
      cls: 'bg-[#B44338]/12 text-[#A53429] dark:text-[#F48B80] border-[#B44338]/30',
    },
  };
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', map[status].cls)}>
      {map[status].label}
    </span>
  );
}

export function ProgressBar({
  value,
  max,
  showLabel = true,
  height = 'h-2.5',
}: {
  value: number;
  max: number;
  showLabel?: boolean;
  height?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="w-full">
      <div className={cn('w-full overflow-hidden rounded-full bg-[var(--ammar-surface-alt)]', height)}>
        <div
          className="h-full rounded-full bg-gradient-to-l from-[#C2A26B] via-[#3A6B58] to-[var(--ammar-primary)] transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-[var(--ammar-ink-muted)]">
          <span>اكتمال التمويل</span>
          <span className="font-bold text-[var(--ammar-ink)]">{pct}%</span>
        </div>
      )}
    </div>
  );
}

export function Modal({
  open,
  onOpenChange,
  title,
  subtitle,
  maxWidth = 'max-w-xl',
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm animate-fadeIn" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[94vw] -translate-x-1/2 -translate-y-1/2 rounded-3xl surface-card p-6 max-h-[90vh] overflow-y-auto focus:outline-none',
            maxWidth,
          )}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-bold text-[var(--ammar-ink)]">{title}</Dialog.Title>
              {subtitle && (
                <Dialog.Description className="mt-0.5 text-xs text-[var(--ammar-ink-muted)]">
                  {subtitle}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="إغلاق النافذة"
                className="rounded-xl p-2 text-[var(--ammar-ink-muted)] hover:bg-[var(--ammar-surface-alt)] hover:text-[var(--ammar-ink)] transition"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function DemoDisclaimerPill({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-[#C2A26B]/35 bg-[#C2A26B]/12 text-[#7A5922] dark:text-[#E5CFA9]',
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs',
      )}
      title="بيانات ومعاملات استعراضية محلية بالكامل"
    >
      <Sparkles className="h-3.5 w-3.5 shrink-0" />
      <span>{compact ? 'بيئة تجريبية محلية' : 'معاملات وبيانات عرض تجريبية محلية — غير مالية'}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface-card rounded-3xl p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ammar-surface-alt)] text-[var(--ammar-gold)]">
        <Sparkles className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-[var(--ammar-ink)]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[var(--ammar-ink-muted)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
