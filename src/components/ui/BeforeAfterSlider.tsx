import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { assetUrl } from '@/utils/assets';

export function BeforeAfterSlider({
  beforeSrc = 'images/interior-before.webp',
  afterSrc = 'images/interior-after.webp',
  beforeLabel = 'قبل الإعمار',
  afterLabel = 'بعد الإعمار',
  heightClass = 'h-64 sm:h-80',
}: {
  beforeSrc?: string;
  afterSrc?: string;
  beforeLabel?: string;
  afterLabel?: string;
  heightClass?: string;
}) {
  const [percent, setPercent] = useState(52);
  const resolvedBefore = assetUrl(beforeSrc);
  const resolvedAfter = assetUrl(afterSrc);

  return (
    <div className={`relative w-full overflow-hidden rounded-3xl border border-[var(--ammar-border)] select-none ${heightClass}`}>
      <img
        src={resolvedAfter}
        alt={afterLabel}
        className="absolute inset-0 h-full w-full object-cover"
        draggable={false}
      />
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 0 0 ${100 - percent}%)` }}
      >
        <img
          src={resolvedBefore}
          alt={beforeLabel}
          className="h-full w-full object-cover"
          draggable={false}
        />
      </div>

      {/* Labels */}
      <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#234E3F]/85 px-3 py-1 text-xs font-semibold text-[#FFFCF5] backdrop-blur-md">
        {afterLabel}
      </span>

      {/* Divider line */}
      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#FFFCF5] shadow-[0_0_12px_rgba(0,0,0,0.45)]"
        style={{ left: `${100 - percent}%` }}
      >
        <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#FFFCF5] bg-[#234E3F] text-[#FFFCF5] shadow-lg">
          <MoveHorizontal className="h-4 w-4" />
        </div>
      </div>

      {/* Range overlay */}
      <input
        type="range"
        min={5}
        max={95}
        value={percent}
        onChange={(e) => setPercent(Number(e.target.value))}
        aria-label="مقارنة قبل وبعد الإعمار"
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
