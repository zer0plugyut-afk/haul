import { Link, useLocation } from "react-router-dom";
import {
  Search,
  CirclePlus,
  Briefcase,
  TrendingUp,
  BookOpen,
  TriangleAlert,
  Scroll,
  GitBranch,
  AtSign,
} from "kubai-icons-react";
import { DISCLAIMER, GITHUB_URL, X_URL } from "../contracts";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/explore", label: "Explore", short: "Explore", match: ["/explore", "/h"], Icon: Search },
  { href: "/create", label: "Create", short: "Create", match: ["/create"], Icon: CirclePlus },
  { href: "/portfolio", label: "Portfolio", short: "Hauls", match: ["/portfolio"], Icon: Briefcase },
];

const LEARN = [
  { href: "/thesis", label: "Thesis", match: ["/thesis"], Icon: TrendingUp },
  { href: "/docs", label: "Docs", match: ["/docs"], Icon: BookOpen },
  { href: "/risk", label: "Risks", match: ["/risk"], Icon: TriangleAlert },
  { href: "/terms", label: "Terms", match: ["/terms"], Icon: Scroll },
];

const isOn = (path: string, match: string[]) => match.some((m) => path === m || path.startsWith(`${m}/`));

export function HeaderNav() {
  const path = useLocation().pathname;
  return (
    <div className="hidden items-center gap-0.5 md:flex xl:hidden">
      {LINKS.map((l) => (
        <Link key={l.href} to={l.href} aria-current={isOn(path, l.match) ? "page" : undefined} className="app-nav-link">
          {l.label}
        </Link>
      ))}
    </div>
  );
}

export function SideNav() {
  const path = useLocation().pathname;
  return (
    <aside className="app-side">
      <div className="px-2 pb-5">
        <Logo />
      </div>
      <nav aria-label="Sections" className="side-nav">
        {LINKS.map((l) => (
          <Link key={l.href} to={l.href} aria-current={isOn(path, l.match) ? "page" : undefined} className="side-link">
            <l.Icon size={20} variant="color" trigger="parent" />
            {l.label}
          </Link>
        ))}
        <div className="side-group">Learn</div>
        {LEARN.map((l) => (
          <Link key={l.href} to={l.href} aria-current={isOn(path, l.match) ? "page" : undefined} className="side-link">
            <l.Icon size={20} variant="color" trigger="parent" />
            {l.label}
          </Link>
        ))}
        <a href={X_URL} target="_blank" rel="noopener noreferrer" className="side-link">
          <AtSign size={20} variant="color" trigger="parent" />
          X
        </a>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="side-link">
          <GitBranch size={20} variant="color" trigger="parent" />
          GitHub
        </a>
      </nav>
      <p className="side-foot">{DISCLAIMER}</p>
    </aside>
  );
}

export function MobileTabs() {
  const path = useLocation().pathname;
  return (
    <nav aria-label="Sections" className="tabbar">
      {LINKS.map((l) => {
        const on = isOn(path, l.match);
        return (
          <Link key={l.href} to={l.href} aria-current={on ? "page" : undefined} className="tab">
            <l.Icon size={20} variant="color" trigger="parent" />
            {l.short}
          </Link>
        );
      })}
    </nav>
  );
}
