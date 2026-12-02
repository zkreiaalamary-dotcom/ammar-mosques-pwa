import type { LightingPreset, MosqueZoneId, Need } from '@/db/schema';
import { ZONE_LABELS } from '@/db/seed';

interface BlueprintProps {
  needs: Need[];
  selectedZone: MosqueZoneId | null;
  onSelectZone: (zone: MosqueZoneId) => void;
  lighting: LightingPreset;
  interiorMode: boolean;
  visualState: 'before' | 'live' | 'after';
}

const SVG_ZONES: Array<{
  id: MosqueZoneId;
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
  lx: number;
  ly: number;
}> = [
  { id: 'men', x: 165, y: 68, w: 270, h: 174, rx: 14, lx: 300, ly: 96 },
  { id: 'carpet', x: 196, y: 108, w: 208, h: 118, rx: 8, lx: 300, ly: 214 },
  { id: 'dome', x: 266, y: 120, w: 68, h: 68, rx: 34, lx: 300, ly: 146 },
  { id: 'lights', x: 286, y: 158, w: 28, h: 24, rx: 12, lx: 300, ly: 174 },
  { id: 'books', x: 170, y: 84, w: 34, h: 105, rx: 6, lx: 187, ly: 138 },
  { id: 'ac', x: 396, y: 84, w: 28, h: 105, rx: 6, lx: 410, ly: 138 },
  { id: 'speaker', x: 245, y: 60, w: 110, h: 20, rx: 6, lx: 300, ly: 74 },
  { id: 'women', x: 48, y: 90, w: 105, h: 150, rx: 12, lx: 100, ly: 168 },
  { id: 'wudu', x: 448, y: 90, w: 105, h: 150, rx: 12, lx: 500, ly: 168 },
  { id: 'windows', x: 429, y: 112, w: 14, h: 105, rx: 4, lx: 436, ly: 232 },
  { id: 'entrance', x: 255, y: 248, w: 90, h: 28, rx: 8, lx: 300, ly: 266 },
  { id: 'minaret', x: 58, y: 252, w: 54, h: 48, rx: 24, lx: 85, ly: 280 },
  { id: 'court', x: 145, y: 286, w: 310, h: 102, rx: 16, lx: 300, ly: 342 },
  { id: 'water', x: 468, y: 292, w: 72, h: 52, rx: 10, lx: 504, ly: 322 },
];

export function MosqueBlueprint2D({
  needs,
  selectedZone,
  onSelectZone,
  lighting,
  visualState,
}: BlueprintProps) {
  const bgMap: Record<LightingPreset, string> = {
    morning: '#F5EFE3',
    day: '#F8F4EC',
    sunset: '#EFE0CD',
    night: '#16221D',
  };
  const isDark = lighting === 'night';

  const getZoneStatus = (zone: MosqueZoneId) => {
    const zNeeds = needs.filter((n) => n.zone === zone && n.published);
    if (visualState === 'after') return { color: '#246A4D', count: zNeeds.length, urgent: false };
    if (visualState === 'before' && zNeeds.length > 0) return { color: '#B44338', count: zNeeds.length, urgent: true };
    const open = zNeeds.filter((n) => n.executionStage === 'open');
    if (open.some((n) => n.priority === 'critical' || n.priority === 'high')) {
      return { color: '#B44338', count: open.length, urgent: true };
    }
    if (open.length > 0) return { color: '#C2A26B', count: open.length, urgent: false };
    if (zNeeds.length > 0) return { color: '#246A4D', count: 0, urgent: false };
    return { color: '#3A6B58', count: 0, urgent: false };
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-3xl border border-[var(--ammar-border)] flex items-center justify-center p-3"
      style={{ backgroundColor: bgMap[lighting] }}
    >
      <svg viewBox="0 0 600 410" className="h-full w-full max-h-[460px] select-none">
        {/* Architectural grid */}
        <defs>
          <pattern id="archGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke={isDark ? 'rgba(194,162,107,0.12)' : 'rgba(35,78,63,0.08)'}
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="600" height="410" rx="20" fill="url(#archGrid)" />

        {/* Qibla direction arrow */}
        <g transform="translate(300, 34)">
          <text
            textAnchor="middle"
            fill={isDark ? '#E5CFA9' : '#234E3F'}
            fontSize="13"
            fontWeight="700"
            fontFamily="IBM Plex Sans Arabic, sans-serif"
          >
            ▲ اتجاه القبلة والمحراب
          </text>
        </g>

        {/* Outer plinth */}
        <rect
          x="36"
          y="54"
          width="528"
          height="346"
          rx="22"
          fill={isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,252,245,0.75)'}
          stroke={isDark ? '#C2A26B' : '#234E3F'}
          strokeOpacity="0.35"
          strokeWidth="2"
        />

        {SVG_ZONES.map((z) => {
          const st = getZoneStatus(z.id);
          const isSelected = selectedZone === z.id;
          return (
            <g
              key={z.id}
              onClick={() => onSelectZone(z.id)}
              className="cursor-pointer transition-opacity hover:opacity-90"
            >
              <rect
                x={z.x}
                y={z.y}
                width={z.w}
                height={z.h}
                rx={z.rx ?? 8}
                fill={isSelected ? 'rgba(194,162,107,0.34)' : isDark ? 'rgba(35,78,63,0.42)' : 'rgba(35,78,63,0.12)'}
                stroke={isSelected ? '#C2A26B' : st.color}
                strokeWidth={isSelected ? 3 : 1.75}
              />
              <text
                x={z.lx}
                y={z.ly}
                textAnchor="middle"
                fill={isDark ? '#FFFCF5' : '#26221C'}
                fontSize="10.5"
                fontWeight="700"
                fontFamily="IBM Plex Sans Arabic, sans-serif"
              >
                {ZONE_LABELS[z.id]}
              </text>
              {st.count > 0 && (
                <g transform={`translate(${z.x + z.w - 10}, ${z.y + 10})`}>
                  <circle r="10" fill={st.color} />
                  <text
                    y="4"
                    textAnchor="middle"
                    fill="#FFFCF5"
                    fontSize="10"
                    fontWeight="700"
                  >
                    {st.count}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-[var(--ammar-glass)] px-3 py-1 text-[11px] font-medium text-[var(--ammar-ink)] backdrop-blur-md border border-[var(--ammar-border)]">
        المخطط المعماري التفاعلي ثنائي الأبعاد (بديل موفر للموارد)
      </div>
    </div>
  );
}
