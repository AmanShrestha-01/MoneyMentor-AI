import { DollarIcon, WalletIcon } from "@/components/icons";
import { brand } from "@/lib/brand";
import { formatMoney } from "@/lib/calculators";

// CSS-only 3D objects (D-024). All decorative: hidden from assistive tech, and they stop
// moving under prefers-reduced-motion (see .coin / .card-3d in globals.css).

const EDGE_LAYERS = [-3, -2, -1, 0, 1, 2, 3];

/** A coin with two faces and a stacked edge, so it has real thickness as it spins. */
export function Coin({ size = 64, green = false, delay = 0 }: { size?: number; green?: boolean; delay?: number }) {
  return (
    <span
      aria-hidden="true"
      className={`coin block ${green ? "coin-green" : ""}`}
      style={{ "--size": `${size}px`, animationDelay: `${delay}s` } as React.CSSProperties}
    >
      {EDGE_LAYERS.map((z) => (
        <span key={z} className="edge" style={{ transform: `translateZ(${z}px)` }} />
      ))}
      <span className="face" style={{ transform: "translateZ(4px)" }}>
        <DollarIcon />
      </span>
      <span className="face" style={{ transform: "rotateY(180deg) translateZ(4px)" }}>
        <DollarIcon />
      </span>
    </span>
  );
}

/** A floating glass "budget card": the month at a glance, drawn as a physical object. */
export function BudgetCard({ name, left, spentPct }: { name: string; left: number; spentPct: number }) {
  return (
    <div aria-hidden="true" className="scene">
      <div className="card-3d">
        <div className="budget-card shimmer flex aspect-[1.6] w-[300px] flex-col justify-between p-5 sm:w-[330px]">
          <div className="flex items-start justify-between">
            <span className="icon-tile orb-emerald size-10 rounded-xl">
              <WalletIcon className="size-5" />
            </span>
            <span className="text-right text-xs font-semibold tracking-wide text-white/85">
              {brand.productName}
              <br />
              <span className="font-normal text-white/70">Budget · sample</span>
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm text-white/80">{name}&apos;s month</span>
            <div className="flex items-end justify-between">
              <span className="text-3xl font-bold tracking-tight">{formatMoney(left)}</span>
              <span className="text-xs text-white/80">left · {spentPct}% spent</span>
            </div>
            <span className="h-1.5 overflow-hidden rounded-full bg-white/25">
              <span className="block h-full rounded-full bg-white/90" style={{ width: `${spentPct}%` }} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
