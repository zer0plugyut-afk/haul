import { packFor, type NetworkPack } from "../contracts";
import { useHaulNetwork } from "../components/NetworkSwitch";

export function useAddresses(): NetworkPack {
  const [net] = useHaulNetwork();
  return packFor(net);
}
