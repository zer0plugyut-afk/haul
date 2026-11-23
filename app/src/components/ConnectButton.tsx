import { useEffect, useState } from "react";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { baseSepolia } from "wagmi/chains";
import { Logo } from "./Logo";
import baseMark from "../assets/base.svg";

function short(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending, error, reset } = useConnect();
  const { disconnect } = useDisconnect();
  const [open, setOpen] = useState(false);

  const base = connectors.find((c) => c.id === "coinbaseWalletSDK" || c.type === "coinbaseWallet") ?? connectors[0];
  const metamask = connectors.find((c) => c.id === "metaMask" || c.id === "injected" || c.type === "injected");

  useEffect(() => {
    if (isConnected) setOpen(false);
  }, [isConnected]);

  const close = () => {
    if (isPending) return;
    setOpen(false);
  };

  const start = (connector: (typeof connectors)[number] | undefined) => {
    if (!connector) return;
    reset();
    connect({ connector, chainId: baseSepolia.id });
  };

  return (
    <>
      {isConnected && address ? (
        <button
          type="button"
          className="frosted inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium"
          onClick={() => {
            reset();
            setOpen(true);
          }}
        >
          <span className="h-2 w-2 rounded-full bg-[var(--blue-500)]" />
          <span className="num">{short(address)}</span>
        </button>
      ) : (
        <button
          type="button"
          className="pill-cta inline-flex h-10 items-center rounded-full px-4 text-sm font-medium"
          onClick={() => {
            reset();
            setOpen(true);
          }}
        >
          Sign in
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[rgba(12,18,34,0.45)] p-4 backdrop-blur-sm sm:items-center" onClick={close}>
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
                <p className="num mt-2 text-center text-sm text-[var(--muted-foreground)]">{address}</p>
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
                <button
                  type="button"
                  disabled={isPending || !base}
                  className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#0052FF] text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,82,255,0.28)] hover:bg-[var(--blue-600)] disabled:opacity-60"
                  onClick={() => start(base)}
                >
                  <img src={baseMark} alt="" width={20} height={20} className="rounded-[5px] ring-1 ring-white/40" />
                  {isPending ? "Connecting…" : "Continue with Base"}
                </button>
                <p className="fine mt-3 text-center">We&apos;ll create a Base Account for you if you don&apos;t have one.</p>

                <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                  <span className="h-px flex-1 bg-[var(--line)]" />
                  Or
                  <span className="h-px flex-1 bg-[var(--line)]" />
                </div>

                <button
                  type="button"
                  disabled={isPending || !metamask}
                  className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-[var(--line)] bg-white text-sm font-semibold hover:bg-[var(--blue-50)] disabled:opacity-60"
                  onClick={() => start(metamask)}
                >
                  <MetaMaskMark />
                  Continue with MetaMask
                </button>
                {error && <p className="mt-3 text-center text-sm text-[var(--loss)]">{error.message}</p>}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function MetaMaskMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 142 138" aria-hidden>
      <path fill="#E17726" d="M132.4 1.5 80.9 39.7l9.6-22.6L132.4 1.5Z" />
      <path fill="#E27625" d="M9.5 1.5 60.6 17.5l9 21.8L9.5 1.5Zm87 93.8-12.2 18.7 26.1 7.2 7.5-25.5-21.4-.4Zm-48.1.4 7.4 25.5 26-7.2-12.1-18.7-21.3.4Z" />
      <path fill="#E27625" d="m69.2 56.4-8.2 12.3 29.3 1.3-1-31.5-20.1 17.9Zm-36.5-18-1 31.6 29.3-1.4-8.2-12.3-20.1-17.9Z" />
      <path fill="#D5BFB2" d="m83.8 114-26 7.2 3.1-12.8-2.7-2.3H43.7l-2.7 2.3 3 12.8-26-7.2 8.8 18.2h53.3L83.8 114Z" />
      <path fill="#233447" d="M58.1 86.4 48 82.2l8.3-3.8 1.8 8Zm25.7 0 1.9-8 8.2 3.8-10.1 4.2Z" />
      <path fill="#CC6228" d="m84.9 86.4 12.1-18.7-17.4 1.1 3.6 15.7 1.7 8-12.2-.4h-16.5l-12.2.4 1.8-8 3.6-15.7-17.5-1.1 12.2 18.7-8.8 18.2 3.1-12.8 2.6 2.3h16.6l-2.6-2.3 3 12.8 8.9-18.2Z" />
      <path fill="#E27525" d="m47.3 67.7 11.3 22 3.6-15.7-14.9-6.3Zm35.7 6.3 3.6 15.7 11.3-22-14.9 6.3ZM43.7 106.4l16.6-7.2-2.7 2.3-13.9 4.9Zm38 0 13.9-4.9-2.7-2.3-16.6 7.2 5.4 0Z" />
      <path fill="#F5841F" d="m90.5 124.3-26-7.2 2.8 2.3 8.5 6.6h29.3l-8.4-6.6 2.8-2.3-9 6.9Zm-39.1 0-9-7 2.8 2.4 8.5 6.6h.1l-2.4-2Z" />
      <path fill="#C0AC9D" d="m58.9 96.8-2.7 2.3 3.1 12.8.4-15.1Zm24.1 0 .4 15.1 3.1-12.8-2.7-2.3-.8 0Z" />
      <path fill="#161616" d="m39.2 111.3 16.6-4.9 2.6 2.3-3 12.8-16.2-10.2Zm63.5 0-16.2 10.2-3-12.8 2.6-2.3 16.6 4.9Z" />
      <path fill="#763E1A" d="M137.2 47.4 142 24.8 132.4 1.5 80.6 39.9l19 16.3 26.6 7.8 5.9-6.9-2.5-1.8 4-3.6-3.1-2.4 4-3 3-3.5-87.3 0ZM0 24.8 4.7 47.4l-4 4.8 3 3.5-4 3 3.1 2.4-4 3.6 2.5 1.8 5.9 6.9 26.6-7.8 19-16.3L9.5 1.5 0 24.8Z" />
      <path fill="#F5841F" d="m105.6 63.9-26.6-7.8 8.2 12.3 17.4-1.1 7.6 20.8 10.1-25.9-16.7 1.7Zm-68.7-7.8-26.6 7.8-16.7-1.7 10.1 25.9 7.6-20.8 17.4 1.1 8.2-12.3Z" />
    </svg>
  );
}
