import { Link } from "react-router-dom";

export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0052FF" />
      <path d="M9 13.5h14l-1.1 10.2A2 2 0 0 1 19.92 25.5H12.08A2 2 0 0 1 10.1 23.7L9 13.5Z" fill="white" />
      <path d="M12 13.5V11a4 4 0 0 1 8 0v2.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", className = "" }: { href?: string; className?: string }) {
  const inner = (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <Mark />
      <span className="brand-word text-[18px]">Haul</span>
    </span>
  );
  return href ? <Link to={href} aria-label="Haul home">{inner}</Link> : inner;
}
