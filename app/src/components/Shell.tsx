import { Link, Outlet, useLocation } from "react-router-dom";
import { ConnectButton } from "./ConnectButton";
import { MainnetComingSoon, NetworkSwitch, useHaulNetwork } from "./NetworkSwitch";
import { Logo } from "./Logo";
import { HeaderNav, MobileTabs, SideNav } from "./NavLinks";
import { Gate } from "./Gate";

export function Shell() {
  const path = useLocation().pathname;
  const showBack = path.startsWith("/h/");
  const [net] = useHaulNetwork();
  return (
    <div className="app-shell">
      <SideNav />
      <div className="min-w-0">
        <header className="app-header">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16">
            <div className="flex min-w-0 items-center gap-2">
              {showBack && (
                <Link to="/explore" className="btn-ghost btn !rounded-full !px-3 !py-1.5 text-sm xl:inline-flex">
                  ← Explore
                </Link>
              )}
              <Logo className="xl:hidden" />
            </div>
            <nav className="flex min-w-0 items-center gap-1.5">
              <HeaderNav />
              <NetworkSwitch />
              <ConnectButton />
            </nav>
          </div>
        </header>
        <main className="app-main mx-auto w-full max-w-6xl">
          {net === "mainnet" ? <MainnetComingSoon /> : <Outlet />}
        </main>
      </div>
      <MobileTabs />
      <Gate />
    </div>
  );
}
