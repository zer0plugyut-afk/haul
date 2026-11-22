import { TokenLogo, UsdcLogo } from "./StockLogo";
import { Mark } from "./Logo";

const STOCKS = ["NVDAc", "AAPLc", "MSFTc", "GOOGLc", "TSLAc"] as const;

/** Positions in a 900×420 viewBox: stocks on the left, haul in the center, USDC on the right. */
const HUB = { x: 450, y: 210 };
const USDC = { x: 780, y: 210 };
const STOCK_POS = [
  { x: 110, y: 52 },
  { x: 70, y: 131 },
  { x: 56, y: 210 },
  { x: 70, y: 289 },
  { x: 110, y: 368 },
];

function pathTo(from: { x: number; y: number }, to: { x: number; y: number }) {
  const midX = (from.x + to.x) / 2;
  return `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
}

/**
 * WrenAI-style connection diagram: official B20 logos flow into a haul, with USDC arriving from the other side.
 * CSS-only motion (beams + hub ripple); reduced motion disables it.
 * On small screens the frame is taller (aspect 3/4) and the SVG stretches so logos do not overlap.
 */
export function HaulFlow({ className = "" }: { className?: string }) {
  return (
    <div className={`relative w-full aspect-[3/4] sm:aspect-[900/420] ${className}`}>
      <svg
        className="haul-flow absolute inset-0 h-full w-full"
        viewBox="0 0 900 420"
        preserveAspectRatio="none"
        role="img"
        aria-label="Stock tokens and USDC flowing into a haul"
      >
        {STOCK_POS.map((p, i) => {
          const d = pathTo(p, { x: HUB.x - 58, y: HUB.y });
          return (
            <g key={STOCKS[i]}>
              <path d={d} className="haul-flow-line" />
              <path d={d} className="haul-flow-beam" style={{ animationDelay: `${i * 0.35}s` }} />
            </g>
          );
        })}
        {(() => {
          const d = pathTo({ x: USDC.x - 36, y: USDC.y }, { x: HUB.x + 58, y: HUB.y });
          return (
            <g>
              <path d={d} className="haul-flow-line" />
              <path d={d} className="haul-flow-beam" style={{ animationDelay: "1.6s" }} />
            </g>
          );
        })()}
        <circle cx={HUB.x} cy={HUB.y} r="62" className="haul-flow-hub-ring" />
        <circle cx={HUB.x} cy={HUB.y} r="58" fill="#fff" stroke="var(--border)" strokeWidth="1.5" />
      </svg>

      {STOCK_POS.map((p, i) => (
        <div
          key={STOCKS[i]}
          className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 sm:gap-1"
          style={{ left: `${(p.x / 900) * 100}%`, top: `${(p.y / 420) * 100}%` }}
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-[0_8px_24px_rgba(12,18,34,0.08)] ring-1 ring-[var(--border)] sm:h-14 sm:w-14">
            <TokenLogo symbol={STOCKS[i]} size={28} className="!ring-0 sm:hidden" />
            <TokenLogo symbol={STOCKS[i]} size={36} className="!ring-0 hidden sm:block" />
          </span>
          <span className="num text-[9px] text-[var(--muted-foreground)] sm:text-[10px]">{STOCKS[i]}</span>
        </div>
      ))}

      <div
        className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 sm:gap-1.5"
        style={{ left: `${(HUB.x / 900) * 100}%`, top: `${(HUB.y / 420) * 100}%` }}
      >
        <span className="grid h-16 w-16 place-items-center rounded-[1.15rem] bg-white shadow-[0_16px_40px_rgba(0,82,255,0.16)] ring-1 ring-[var(--border)] sm:h-24 sm:w-24 sm:rounded-[1.4rem]">
          <span className="scale-75 sm:scale-100">
            <Mark size={52} />
          </span>
        </span>
        <span className="brand-word text-xs text-[var(--foreground)] sm:text-sm">Haul</span>
      </div>

      <div
        className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 sm:gap-1"
        style={{ left: `${(USDC.x / 900) * 100}%`, top: `${(USDC.y / 420) * 100}%` }}
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-[0_8px_24px_rgba(12,18,34,0.08)] ring-1 ring-[var(--border)] sm:h-14 sm:w-14">
          <UsdcLogo size={28} className="!ring-0 sm:hidden" />
          <UsdcLogo size={36} className="!ring-0 hidden sm:block" />
        </span>
        <span className="num text-[9px] text-[var(--muted-foreground)] sm:text-[10px]">USDC</span>
      </div>
    </div>
  );
}
