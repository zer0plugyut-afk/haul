import { ConnectButton as RKConnect } from "@rainbow-me/rainbowkit";

export function ConnectButton() {
  return (
    <RKConnect
      showBalance={false}
      chainStatus="icon"
      accountStatus={{ smallScreen: "avatar", largeScreen: "full" }}
    />
  );
}
