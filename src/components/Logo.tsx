import { Link } from "@tanstack/react-router";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="9" className="fill-primary" />
      <path d="M15 11.5v17l13-8.5z" className="fill-primary-foreground" />
      <path
        d="M5 30c4-3 7-3 10 0s6 3 10 0 7-3 10 0"
        className="stroke-background"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="JavWave home">
      <LogoMark />
      <span className="font-display text-xl font-black tracking-tight leading-none">
        Jav<span className="text-primary">Wave</span>
      </span>
    </Link>
  );
}
