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

const appName = "Haul";
const chains = [baseSepolia] as const;

/** Base Account + the Base/Coinbase extension (preference all), and MetaMask/injected for the demo path. */
export const config = createConfig({
  chains,
  connectors: [
    coinbaseWallet({ appName, preference: { options: "all" } }),
    injected({ target: "metaMask", shimDisconnect: true }),
  ],
  multiInjectedProviderDiscovery: false,
  ssr: false,
  batch: { multicall: { wait: 16 } },
  transports: { [baseSepolia.id]: transport() },
});
