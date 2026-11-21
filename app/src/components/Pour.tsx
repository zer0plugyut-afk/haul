import { useEffect, useRef } from "react";
import { iconSrc } from "../lib/api";

type Coin = {
  x: number;
  y: number;
  px: number;
  py: number;
  r: number;
  img: HTMLImageElement | null;
  symbol: string;
};

const SYMBOLS = ["NVDAc", "AAPLc", "TSLAc", "MSFTc", "GOOGLc", "AMZNc", "METAc", "NFLXc", "AVGO", "SPYc"];
const BLUE = "#0052FF";

function loadIcons() {
  return SYMBOLS.map((symbol) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = iconSrc(symbol.endsWith("c") ? symbol : symbol + "c");
    return { symbol: symbol.endsWith("c") ? symbol : `${symbol}c`, img };
  });
}

/** Original Verlet pour: coins fall into a blue tote, settle, and yield to the cursor. */
export function Pour({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const icons = loadIcons();
    const coins: Coin[] = [];
    const mouse = { x: -9999, y: -9999, down: false };
    let bag = { x: 0, y: 0, w: 0, h: 0, r: 28 };
    let raf = 0;
    let spawnAt = 0;
    let dpr = 1;

    const resize = () => {
      const rec = canvas.parentElement?.getBoundingClientRect() ?? canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, rec.width * dpr);
      canvas.height = Math.max(1, rec.height * dpr);
      canvas.style.width = `${rec.width}px`;
      canvas.style.height = `${rec.height}px`;
      const w = rec.width;
      const h = rec.height;
      bag.w = Math.min(420, w * 0.62);
      bag.h = Math.min(280, h * 0.5);
      bag.x = w / 2;
      bag.y = h * 0.62;
      bag.r = 32;
    };

    const spawn = (now: number) => {
      if (coins.length >= 22 || now < spawnAt) return;
      spawnAt = now + 140;
      const rec = canvas.getBoundingClientRect();
      const icon = icons[coins.length % icons.length]!;
      const r = 16 + Math.random() * 8;
      const x = bag.x + (Math.random() - 0.5) * bag.w * 0.55;
      const y = -20 - Math.random() * 40;
      coins.push({ x, y, px: x + (Math.random() - 0.5) * 2, py: y - 4, r, img: icon.img, symbol: icon.symbol });
      void rec;
    };

    const step = () => {
      const rec = canvas.getBoundingClientRect();
      const g = 0.22;
      const damp = 0.988;
      for (const c of coins) {
        const vx = (c.x - c.px) * damp;
        const vy = (c.y - c.py) * damp + g;
        c.px = c.x;
        c.py = c.y;
        c.x += vx;
        c.y += vy;

        const dx = c.x - mouse.x;
        const dy = c.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        const influence = 90;
        if (dist < influence && dist > 0.01) {
          const f = ((influence - dist) / influence) * 2.4;
          c.x += (dx / dist) * f;
          c.y += (dy / dist) * f;
        }
      }

      // coin-coin
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i < coins.length; i++) {
          for (let j = i + 1; j < coins.length; j++) {
            const a = coins[i]!;
            const b = coins[j]!;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 0.0001;
            const min = a.r + b.r;
            if (d < min) {
              const o = (min - d) / 2;
              const nx = dx / d;
              const ny = dy / d;
              a.x -= nx * o;
              a.y -= ny * o;
              b.x += nx * o;
              b.y += ny * o;
            }
          }
        }
      }

      // bag collision: inner rounded rectangle, open top
      const left = bag.x - bag.w / 2 + 10;
      const right = bag.x + bag.w / 2 - 10;
      const top = bag.y - bag.h / 2 + 8;
      const bottom = bag.y + bag.h / 2 - 12;
      for (const c of coins) {
        if (c.y + c.r > top) {
          if (c.x - c.r < left) c.x = left + c.r;
          if (c.x + c.r > right) c.x = right - c.r;
          if (c.y + c.r > bottom) {
            c.y = bottom - c.r;
            c.py = c.y + (c.y - c.py) * 0.2;
          }
        } else {
          // still above the rim: keep them drifting inward slightly
          if (c.x < left + 20) c.x += 0.15;
          if (c.x > right - 20) c.x -= 0.15;
        }
        if (c.y > rec.height + 80) {
          c.y = -30;
          c.py = c.y - 4;
          c.x = bag.x + (Math.random() - 0.5) * bag.w * 0.5;
          c.px = c.x;
        }
      }
    };

    const drawBag = () => {
      const x = bag.x * dpr;
      const y = bag.y * dpr;
      const w = bag.w * dpr;
      const h = bag.h * dpr;
      const r = bag.r * dpr;
      ctx.save();
      // handles
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 7 * dpr;
      ctx.lineCap = "round";
      const handleY = y - h / 2;
      ctx.beginPath();
      ctx.arc(x - w * 0.22, handleY, 28 * dpr, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + w * 0.22, handleY, 28 * dpr, Math.PI, 0);
      ctx.stroke();
      // body
      const bx = x - w / 2;
      const by = y - h / 2;
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.lineTo(bx + w - r, by);
      ctx.quadraticCurveTo(bx + w, by, bx + w, by + r);
      ctx.lineTo(bx + w, by + h - r);
      ctx.quadraticCurveTo(bx + w, by + h, bx + w - r, by + h);
      ctx.lineTo(bx + r, by + h);
      ctx.quadraticCurveTo(bx, by + h, bx, by + h - r);
      ctx.lineTo(bx, by + r);
      ctx.quadraticCurveTo(bx, by, bx + r, by);
      ctx.closePath();
      const g = ctx.createLinearGradient(bx, by, bx, by + h);
      g.addColorStop(0, "#266bff");
      g.addColorStop(1, "#0039d6");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 2 * dpr;
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.stroke();
      // inner lip
      ctx.beginPath();
      ctx.moveTo(bx + 10 * dpr, by + 8 * dpr);
      ctx.lineTo(bx + w - 10 * dpr, by + 8 * dpr);
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 3 * dpr;
      ctx.stroke();
      ctx.restore();
    };

    const draw = (now: number) => {
      spawn(now);
      step();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawBag();
      for (const c of coins) {
        const x = c.x * dpr;
        const y = c.y * dpr;
        const r = c.r * dpr;
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.clip();
        if (c.img && c.img.complete && c.img.naturalWidth) {
          ctx.drawImage(c.img, x - r, y - r, r * 2, r * 2);
        } else {
          ctx.fillStyle = BLUE;
          ctx.fill();
        }
        ctx.restore();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(12,18,34,0.08)";
        ctx.lineWidth = 1.2 * dpr;
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };

    const toLocal = (e: PointerEvent) => {
      const rec = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rec.left;
      mouse.y = e.clientY - rec.top;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement || canvas);
    canvas.addEventListener("pointermove", toLocal);
    canvas.addEventListener("pointerleave", () => {
      mouse.x = -9999;
      mouse.y = -9999;
    });
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className={`block h-full w-full touch-none ${className}`} aria-hidden />;
}
