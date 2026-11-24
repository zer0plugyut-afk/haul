import { useEffect, useState } from "react";
import { useSwitchChain } from "wagmi";
import { base, baseSepolia } from "wagmi/chains";

const KEY = "haul-network";
export type HaulNetwork = "testnet" | "mainnet";

function readNetwork(): HaulNetwork {
  try {
    return localStorage.getItem(KEY) === "mainnet" ? "mainnet" : "testnet";
  } catch {
    return "testnet";
  }
}

const listeners = new Set<() => void>();

export function useHaulNetwork(): [HaulNetwork, (n: HaulNetwork) => void] {
  const [net, setNet] = useState<HaulNetwork>(readNetwork);
  useEffect(() => {
    const on = () => setNet(readNetwork());
    listeners.add(on);
    window.addEventListener("storage", on);
    return () => {
      listeners.delete(on);
      window.removeEventListener("storage", on);
    };
  }, []);
  const set = (n: HaulNetwork) => {
    try {
      localStorage.setItem(KEY, n);
    } catch {
      /* ignore */
    }
    setNet(n);
    listeners.forEach((fn) => fn());
  };
  return [net, set];
}

export function NetworkSwitch() {
  const [net, setNet] = useHaulNetwork();
  const { switchChain } = useSwitchChain();
  const choose = (n: HaulNetwork) => {
    setNet(n);
    try {
      switchChain({ chainId: n === "mainnet" ? base.id : baseSepolia.id });
    } catch {
      /* wallet may be disconnected */
    }
  };
  return (
    <div className="inline-flex rounded-full border border-[var(--line)] p-0.5 text-xs font-medium" role="group" aria-label="Network">
      <button
        type="button"
        className={`rounded-full px-2.5 py-1 ${net === "testnet" ? "bg-[var(--foreground)] text-[var(--background)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
        aria-pressed={net === "testnet"}
        onClick={() => setNet("testnet")}
      >
        Testnet
      </button>
      <button
        type="button"
        className={`rounded-full px-2.5 py-1 ${net === "mainnet" ? "bg-[var(--foreground)] text-[var(--background)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
        aria-pressed={net === "mainnet"}
        onClick={() => choose("mainnet")}
      >
        Mainnet
      </button>
    </div>
  );
}

export function MainnetComingSoon() {
  const [, setNet] = useHaulNetwork();
  return (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <p className="label">Base mainnet</p>
      <h1 className="display mt-2 text-[clamp(32px,6vw,56px)]">Coming online</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-[var(--muted-foreground)]">
        Haul is not deployed on Base mainnet yet. The live demo runs on Base Sepolia. Switch back to testnet to create, buy, and redeem.
      </p>
      <button type="button" className="btn btn-primary mt-8" onClick={() => setNet("testnet")}>
        Back to testnet
      </button>
    </div>
  );
}
