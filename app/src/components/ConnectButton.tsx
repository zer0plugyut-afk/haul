import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { base } from "wagmi/chains";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { Logo } from "./Logo";
import { useHaulNetwork } from "./NetworkSwitch";
import { baseAccountConnector } from "../wagmi";
import baseMark from "../assets/base.svg";

function short(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { connect, isPending, error } = useConnect();
  const { openConnectModal } = useConnectModal();
  const [net] = useHaulNetwork();
  const mainnet = net === "mainnet";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isConnected) setOpen(false);
  }, [isConnected]);

  const card = open ? (
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-[rgba(12,18,34,0.45)] p-4 backdrop-blur-sm sm:items-center"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-labelledby="haul-signin-title"
        aria-modal="true"
        className="w-full max-w-[400px] rounded-[1.5rem] border border-[var(--line)] bg-white p-7 shadow-[0_24px_80px_rgba(12,18,34,0.18)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {isConnected && address ? (
          <>
            <div className="flex justify-center">
              <Logo href="" />
            </div>
            <h2 id="haul-signin-title" className="mt-5 text-center text-2xl font-semibold tracking-tight">
              Signed in
            </h2>
            <p className="num mt-2 break-all text-center text-sm text-[var(--muted-foreground)]">{address}</p>
            <button
              type="button"
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full border border-[var(--line)] text-sm font-medium hover:bg-[var(--blue-50)]"
              onClick={() => {
                disconnect();
                setOpen(false);
              }}
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <div className="flex justify-center">
              <Logo href="" />
            </div>
            <h2 id="haul-signin-title" className="mt-5 text-center text-2xl font-semibold tracking-tight">
              Sign in to Haul
            </h2>
            {mainnet ? (
              <>
                <button
                  type="button"
                  disabled={isPending}
                  className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#0052FF] text-sm font-semibold text-white hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
                  onClick={() => connect({ connector: baseAccountConnector, chainId: base.id })}
                >
                  <img src={baseMark} alt="" width={20} height={20} className="rounded-[5px] ring-1 ring-white/40" />
                  Continue with Base
                </button>
                <p className="fine mt-3 text-center">
                  We&apos;ll create a Base Account for you if you don&apos;t have one.
                </p>
                {error && <p className="fine mt-2 text-center text-red-600">{error.message}</p>}
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Base Account does not support Base Sepolia"
                  className="mt-6 inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-full bg-[#0052FF] text-sm font-semibold text-white opacity-55"
                >
                  <img src={baseMark} alt="" width={20} height={20} className="rounded-[5px] ring-1 ring-white/40" />
                  Continue with Base
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                    Mainnet only
                  </span>
                </button>
                <p className="fine mt-3 text-center">
                  We&apos;ll create a Base Account for you if you don&apos;t have one. Base Account is mainnet-only, so it is
                  unavailable on this Sepolia demo.
                </p>
              </>
            )}

            <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
              <span className="h-px flex-1 bg-[var(--line)]" />
              Or
              <span className="h-px flex-1 bg-[var(--line)]" />
            </div>

            <button
              type="button"
              className="inline-flex h-12 w-full items-center justify-center rounded-full border border-[var(--line)] bg-white text-sm font-semibold hover:bg-[var(--blue-50)]"
              onClick={() => {
                setOpen(false);
                openConnectModal?.();
              }}
            >
              Other wallets
            </button>
          </>
        )}
      </div>
    </div>
  ) : null;

  return (
    <>
      {isConnected && address ? (
        <button
          type="button"
          className="frosted inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium"
          onClick={() => setOpen(true)}
        >
          <span className="h-2 w-2 rounded-full bg-[var(--blue-500)]" />
          <span className="num">{short(address)}</span>
        </button>
      ) : (
        <button
          type="button"
          className="pill-cta inline-flex h-10 items-center rounded-full px-4 text-sm font-medium"
          onClick={() => setOpen(true)}
        >
          Sign in
        </button>
      )}
      {card && createPortal(card, document.body)}
    </>
  );
}
