import { useId } from "react";
import { balanceSeries, chartPaths, donutSegments, type SpendItem } from "@/lib/finance-visuals";

// Server-rendered SVG charts. The line draws itself and the donut segments grow in
// (CSS only); with reduced motion they simply appear. Each chart has a text alternative.

const W = 560;
const H = 150;

/** The month's balance, day by day, on the emerald money surface. */
export function BalanceChart({ income, spending, label }: { income: number; spending: SpendItem[]; label: string }) {
  const gradientId = useId();
  const series = balanceSeries(income, spending);
  const { line, area, lastX, lastY } = chartPaths(series, W, H);
  return (
    <figure className="relative m-0">
      <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-36 w-full overflow-visible sm:h-40">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--mint)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--mint)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="white" strokeOpacity="0.08" strokeDasharray="4 6" />
        ))}
        <path d={area} fill={`url(#${gradientId})`} className="fade-late" />
        <path d={line} pathLength={1} fill="none" stroke="var(--mint)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="draw" />
      </svg>
      <span
        aria-hidden="true"
        className="live-dot fade-late absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-deep bg-mint"
        style={{ left: `${(lastX / W) * 100}%`, top: `${(lastY / H) * 100}%` }}
      />
    </figure>
  );
}

const R = 52;
const C = 2 * Math.PI * R;

/** Where the money went, as a donut. Colors come from the --cat-* tokens. */
export function SpendingDonut({
  items,
  total,
  label,
}: {
  items: { kind: string; amount: number }[];
  total: string;
  label: string;
}) {
  const segments = donutSegments(items.map((i) => i.amount), C, 3);
  return (
    <div className="relative grid size-40 flex-none place-items-center">
      <svg role="img" aria-label={label} viewBox="0 0 140 140" className="absolute inset-0 -rotate-90 drop-shadow-[0_10px_18px_rgb(6_78_59/0.18)]">
        <circle cx="70" cy="70" r={R} fill="none" stroke="var(--muted)" strokeWidth="14" />
        {items.map((item, i) => (
          <circle
            key={item.kind}
            cx="70"
            cy="70"
            r={R}
            fill="none"
            stroke={`var(--cat-${item.kind})`}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={segments[i].dash}
            strokeDashoffset={segments[i].offset}
            className="donut-seg"
            style={{ animationDelay: `${i * 90}ms` }}
          />
        ))}
      </svg>
      <span aria-hidden="true" className="flex flex-col items-center leading-tight">
        <span className="text-xs text-muted-foreground">Spent</span>
        <span className="text-xl font-bold tracking-tight">{total}</span>
      </span>
    </div>
  );
}
