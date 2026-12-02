import {
  Wind,
  Droplets,
  Sparkles,
  Layers,
  BookOpen,
  Volume2,
  SprayCan,
  ScrollText,
  Wrench,
  Sofa,
  Zap,
  ShowerHead,
  SunMedium,
  DoorOpen,
  Paintbrush,
  Armchair,
  Compass,
  MoonStar,
} from 'lucide-react';

export function CategoryIcon({
  category,
  className = 'w-5 h-5',
}: {
  category: string;
  className?: string;
}) {
  switch (category) {
    case 'مكيفات':
      return <Wind className={className} />;
    case 'مياه':
      return <Droplets className={className} />;
    case 'عطور':
      return <Sparkles className={className} />;
    case 'سجاد':
      return <Layers className={className} />;
    case 'مصاحف وكتب':
      return <BookOpen className={className} />;
    case 'صوتيات':
      return <Volume2 className={className} />;
    case 'نظافة':
      return <SprayCan className={className} />;
    case 'مناديل':
      return <ScrollText className={className} />;
    case 'صيانة عامة':
      return <Wrench className={className} />;
    case 'فرش':
      return <Sofa className={className} />;
    case 'كهرباء':
      return <Zap className={className} />;
    case 'سباكة':
      return <ShowerHead className={className} />;
    case 'إضاءة':
      return <SunMedium className={className} />;
    case 'أبواب':
      return <DoorOpen className={className} />;
    case 'دهانات':
      return <Paintbrush className={className} />;
    case 'أثاث':
      return <Armchair className={className} />;
    case 'تجهيزات رمضان':
      return <MoonStar className={className} />;
    default:
      return <Compass className={className} />;
  }
}

export function AmmarLogo({
  size = 40,
  showWordmark = true,
  subtitle,
}: {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 sm:gap-3 select-none min-w-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient id="ammar-bg" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--ammar-primary, #234E3F)" />
            <stop offset="100%" stopColor="#152F26" />
          </linearGradient>
          <linearGradient id="ammar-gold" x1="28" y1="20" x2="92" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E5CFA9" />
            <stop offset="55%" stopColor="#C2A26B" />
            <stop offset="100%" stopColor="#A9874E" />
          </linearGradient>
        </defs>
        <rect width="120" height="120" rx="28" fill="url(#ammar-bg)" />
        <rect
          x="6"
          y="6"
          width="108"
          height="108"
          rx="23"
          stroke="url(#ammar-gold)"
          strokeOpacity="0.38"
          strokeWidth="1.5"
        />
        <path
          d="M32 92V56C32 39 44 26 60 21C76 26 88 39 88 56V92"
          stroke="url(#ammar-gold)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M44 92V61C44 49.5 51 41 60 37.5C69 41 76 49.5 76 61V92"
          stroke="#FFFCF5"
          strokeOpacity="0.9"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M60 13V21" stroke="url(#ammar-gold)" strokeWidth="2.5" strokeLinecap="round" />
        <path
          d="M63.5 50.5C60.5 51.3 58.3 54 58.3 57.2C58.3 60.8 61.2 63.7 64.8 63.7C66.4 63.7 67.8 63.1 68.9 62.2C67.4 64.9 64.5 66.7 61.2 66.7C56.3 66.7 52.3 62.7 52.3 57.8C52.3 53.1 56 49.2 60.7 48.9C61.8 48.8 62.8 49.5 63.5 50.5Z"
          fill="url(#ammar-gold)"
        />
        <path d="M24 92H96" stroke="url(#ammar-gold)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="60" cy="79" r="3.2" fill="url(#ammar-gold)" />
      </svg>
      {showWordmark && (
        <div className="leading-tight min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="font-display-ar text-lg sm:text-xl font-bold tracking-tight text-[var(--ammar-ink)]">
              عمّار
            </span>
            <span className="rounded-full border border-[var(--ammar-border-strong)] bg-[var(--ammar-surface-alt)] px-1.5 sm:px-2 py-0.5 text-[10px] font-semibold text-[var(--ammar-primary)] dark:text-[var(--ammar-gold)]">
              3D
            </span>
          </div>
          <p className="hidden xl:block text-[11px] font-medium text-[var(--ammar-ink-muted)] truncate">
            {subtitle ?? 'مساجد السعودية · عرض تجريبي'}
          </p>
        </div>
      )}
    </div>
  );
}
