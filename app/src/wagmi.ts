import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { http, fallback, createConfig } from "wagmi";
import { baseSepolia } from "wagmi/chains";
import { coinbaseWallet, injected } from "wagmi/connectors";

const PUBLIC_RPCS = [
  "https://sepolia.base.org",
  "https://base-sepolia-rpc.publicnode.com",
] as const;

function rpcList(): string[] {
  const extra = import.meta.env.VITE_RPC_URL?.trim();
  const urls: string[] = [...PUBLIC_RPCS];
  if (extra && !urls.includes(extra)) urls.unshift(extra);
  return urls;
}

function transport() {
  return fallback(rpcList().map((url) => http(url, { batch: true })));
}

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID?.trim();
const appName = "Haul";
const chains = [baseSepolia] as const;
const transports = { [baseSepolia.id]: transport() };

export const config = projectId
  ? getDefaultConfig({
      appName,
      projectId,
      chains,
      transports,
      ssr: false,
      batch: { multicall: { wait: 16 } },
    })
  : createConfig({
      chains,
      connectors: [injected(), coinbaseWallet({ appName })],
      ssr: false,
      batch: { multicall: { wait: 16 } },
      transports,
    });
