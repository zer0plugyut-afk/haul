import { useMemo, useRef, useState } from "react";

export type ChartLine = {
  id: string;
  color: string;
  data: number[];
  dashed?: boolean;
  width?: number;
};

export function LineChart({
  times,
  lines,
  height = 300,
  format,
  onHover,
}: {
  times: string[];
  lines: ChartLine[];
  height?: number;
  format: (v: number) => string;
  onHover?: (i: number | null) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const pad = { t: 12, r: 12, b: 24, l: 8 };
  const width = 800;
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;

  const stats = useMemo(() => {
    const vals = lines.flatMap((l) => l.data).filter((n) => Number.isFinite(n));
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    return { min, max, span };
  }, [lines]);

  const x = (i: number) => pad.l + (i / Math.max(times.length - 1, 1)) * innerW;
  const y = (v: number) => pad.t + (1 - (v - stats.min) / stats.span) * innerH;

  const path = (data: number[]) =>
    data
      .map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
      .join(" ");

  const onMove = (e: React.PointerEvent) => {
    const rec = wrap.current?.getBoundingClientRect();
    if (!rec) return;
    const px = ((e.clientX - rec.left) / rec.width) * width;
    const i = Math.round(((px - pad.l) / innerW) * (times.length - 1));
    const clamped = Math.max(0, Math.min(times.length - 1, i));
    setHover(clamped);
    onHover?.(clamped);
  };

  const hx = hover != null ? x(hover) : null;

  return (
    <div
      ref={wrap}
      className="relative w-full"
      onPointerMove={onMove}
      onPointerLeave={() => {
        setHover(null);
        onHover?.(null);
      }}
    >
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full overflow-visible" role="img">
        {[0, 0.5, 1].map((t) => {
          const yy = pad.t + innerH * t;
          const val = stats.max - stats.span * t;
          return (
            <g key={t}>
              <line x1={pad.l} x2={width - pad.r} y1={yy} y2={yy} stroke="var(--line)" strokeWidth="1" />
              <text x={width - pad.r} y={yy - 4} textAnchor="end" fontSize="10" fill="var(--muted-foreground)" fontFamily="IBM Plex Mono, monospace">
                {format(val)}
              </text>
            </g>
          );
        })}
        {lines.map((l) =>
          l.data?.length ? (
            <path
              key={l.id}
              d={path(l.data)}
              fill="none"
              stroke={l.color}
              strokeWidth={l.width ?? 1.5}
              strokeDasharray={l.dashed ? "5 5" : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null,
        )}
        {hx != null && (
          <g>
            <line x1={hx} x2={hx} y1={pad.t} y2={height - pad.b} stroke="var(--muted-foreground)" strokeOpacity="0.4" />
            {lines.map((l) =>
              l.data[hover!] != null ? (
                <circle key={l.id} cx={hx} cy={y(l.data[hover!]!)} r="3.5" fill={l.color} stroke="#fff" strokeWidth="1.5" />
              ) : null,
            )}
          </g>
        )}
        <text x={pad.l} y={height - 4} fontSize="10" fill="var(--muted-foreground)">
          {times[0]}
        </text>
        <text x={width - pad.r} y={height - 4} textAnchor="end" fontSize="10" fill="var(--muted-foreground)">
          {times[times.length - 1]}
        </text>
      </svg>
    </div>
  );
}
