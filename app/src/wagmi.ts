import { http, fallback, createConfig } from "wagmi";
import { base, baseSepolia } from "wagmi/chains";
import { coinbaseWallet, injected, walletConnect } from "wagmi/connectors";

const PUBLIC_RPCS: Record<number, readonly string[]> = {
  [baseSepolia.id]: ["https://base-sepolia-rpc.publicnode.com", "https://sepolia.base.org"],
  [base.id]: ["https://base-rpc.publicnode.com", "https://mainnet.base.org"],
};

function rpcList(chainId: number): string[] {
  const urls: string[] = [...(PUBLIC_RPCS[chainId] ?? [])];
  const extra = import.meta.env.VITE_RPC_URL?.trim();
  if (extra && chainId === baseSepolia.id && !urls.includes(extra)) urls.unshift(extra);
  const mainExtra = import.meta.env.VITE_MAINNET_RPC_URL?.trim();
  if (mainExtra && chainId === base.id && !urls.includes(mainExtra)) urls.unshift(mainExtra);
  return urls;
}

function transport(chainId: number) {
  return fallback(
    rpcList(chainId).map((url) =>
      http(url, { batch: { wait: 20, batchSize: 100 }, retryCount: 2, timeout: 20_000 }),
    ),
    { retryCount: 2 },
  );
}

const appName = "Haul";
const chains = [baseSepolia, base] as const;
const transports = { [baseSepolia.id]: transport(baseSepolia.id), [base.id]: transport(base.id) };
const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID?.trim();

/** Base Account (smart wallet) on Base mainnet. Used by Sign in → Continue with Base. */
export const baseAccountConnector = coinbaseWallet({
  appName,
  preference: { options: "smartWalletOnly" },
});

const connectors = [
  injected(),
  baseAccountConnector,
  ...(projectId ? [walletConnect({ projectId })] : []),
];

export const config = createConfig({
  chains,
  connectors,
  multiInjectedProviderDiscovery: true,
  transports,
  ssr: false,
  batch: { multicall: { wait: 32, batchSize: 1024 } },
});
