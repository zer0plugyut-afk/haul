import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { http, fallback, createConfig } from "wagmi";
import { base, baseSepolia } from "wagmi/chains";
import { coinbaseWallet, injected } from "wagmi/connectors";

const PUBLIC_RPCS: Record<number, readonly string[]> = {
  [baseSepolia.id]: ["https://sepolia.base.org", "https://base-sepolia-rpc.publicnode.com"],
  [base.id]: ["https://mainnet.base.org", "https://base-rpc.publicnode.com"],
};

function rpcList(chainId: number): string[] {
  const extra = import.meta.env.VITE_RPC_URL?.trim();
  const urls: string[] = [...(PUBLIC_RPCS[chainId] ?? [])];
  if (extra && chainId === baseSepolia.id && !urls.includes(extra)) urls.unshift(extra);
  const mainExtra = import.meta.env.VITE_MAINNET_RPC_URL?.trim();
  if (mainExtra && chainId === base.id && !urls.includes(mainExtra)) urls.unshift(mainExtra);
  return urls;
}

function transport(chainId: number) {
  return fallback(rpcList(chainId).map((url) => http(url, { batch: true })));
}

const appName = "Haul";
const chains = [baseSepolia, base] as const;
const transports = { [baseSepolia.id]: transport(baseSepolia.id), [base.id]: transport(base.id) };
const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID?.trim();
const shared = { ssr: false, batch: { multicall: { wait: 16 } } as const };

export const config = projectId
  ? getDefaultConfig({ appName, projectId, chains, transports, ...shared })
  : createConfig({
      chains,
      connectors: [injected(), coinbaseWallet({ appName, preference: { options: "all" } })],
      multiInjectedProviderDiscovery: true,
      transports,
      ...shared,
    });
