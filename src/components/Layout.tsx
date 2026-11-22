import { Link, useNavigate } from "@tanstack/react-router";
import { Search, Upload, Home, Flame, LayoutGrid, Star, User, Menu, X, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Logo } from "./Logo";
import { CATEGORIES } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/trending", label: "Trending" },
  { to: "/categories", label: "Categories" },
  { to: "/popular", label: "Popular" },
  { to: "/4k", label: "4K" },
] as const;

function SearchBox({ className = "" }: { className?: string }) {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form
      className={`relative ${className}`}
      onSubmit={(e) => { e.preventDefault(); nav({ to: "/search", search: { q } }); }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search videos, creators, tags…"
        className="h-9 w-full rounded-full border border-border bg-surface-2 pl-10 pr-4 text-sm placeholder:text-subtle focus:border-primary focus:outline-none"
      />
    </form>
  );
}

function UploadButton({ className = "", onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Button asChild size="sm" className={`shrink-0 gap-1 rounded-md font-bold shadow-none ${className}`}>
    <Link to="/upload" onClick={onClick}>
      <Upload className="size-3.5" strokeWidth={2.25} />
      <span>Upload</span>
      <span aria-hidden className="text-xs leading-none">💰</span>
    </Link>
    </Button>
  );
}

const SECONDARY = [
  { to: "/earn", label: "💰 Earn" },
  { to: "/4k", label: "4K Videos" },
  { to: "/categories", label: "Categories" },
  { to: "/popular", label: "Popular" },
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const { user, isMod } = useAuth();
  const close = () => setOpen(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-12 max-w-[1600px] items-center gap-3 px-3 md:h-14 md:px-6">
        <Logo />
        <nav className="hidden lg:flex items-center gap-0.5">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="rounded-md px-2.5 py-1.5 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "!text-foreground bg-surface-2 shadow-[inset_0_-2px_0_var(--primary)]" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <SearchBox className="hidden md:block flex-1 max-w-xl ml-auto" />
        <div className="ml-auto md:ml-0 flex items-center gap-1.5">
          {isMod && <Button asChild variant="secondary" size="icon" className="hidden md:inline-flex h-9 w-9" title="Administration"><Link to="/admin" aria-label="Administration"><ShieldCheck /></Link></Button>}
          <Link to="/earn" className="hidden xl:inline-flex h-9 items-center gap-1 rounded-full border border-border px-3 text-sm font-bold transition-colors hover:border-primary">
            💰 Earn
          </Link>
          <UploadButton className="hidden md:inline-flex h-8 px-2.5 text-xs" />
          {user ? (
            <Link to="/profile" aria-label="My profile" className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-2 border border-border font-black uppercase hover:border-primary">
              {(user.email ?? "U")[0]}
            </Link>
          ) : (
            <Link to="/login" className="hidden md:inline-flex h-9 items-center px-2 text-sm font-bold text-muted-foreground hover:text-foreground">
              Login / Sign Up
            </Link>
          )}
          <UploadButton className="inline-flex md:hidden h-7 px-2 text-[11px]" />
          <Button variant="ghost" size="icon" onClick={() => { setSearch((s) => !s); setOpen(false); }} className="md:hidden h-9 w-9" aria-label="Search"><Search className="h-5 w-5" /></Button>
          <Button variant="ghost" size="icon" onClick={() => { setOpen((o) => !o); setSearch(false); }} className="md:hidden h-9 w-9" aria-label="Menu" aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>
      {search && <div className="px-3 pb-2.5 md:hidden"><SearchBox /></div>}
      {open && (
        <div className="md:hidden border-t border-border bg-surface px-3 py-3 shadow-card">
          <p className="mb-1.5 px-1 text-[10px] font-extrabold uppercase tracking-wider text-subtle">Explore</p>
          <div className="grid grid-cols-2 gap-1.5">
            {SECONDARY.map((l) => (
              <Link key={l.to} to={l.to} onClick={close} className="flex h-10 items-center rounded-lg border border-border bg-surface-2 px-3 text-sm font-bold transition-colors hover:border-primary"
                activeProps={{ className: "!border-primary text-primary" }}>{l.label}</Link>
            ))}
          </div>
          <p className="mb-1.5 mt-3 px-1 text-[10px] font-extrabold uppercase tracking-wider text-subtle">Account</p>
          <div className="grid grid-cols-2 gap-1.5">
            {user ? (
              <Link to="/profile" onClick={close} className="flex h-10 items-center rounded-lg border border-border px-3 text-sm font-bold hover:border-primary">My Profile</Link>
            ) : (
              <>
                <Link to="/login" onClick={close} className="flex h-10 items-center rounded-lg border border-border px-3 text-sm font-bold hover:border-primary">Login</Link>
                <Link to="/register" onClick={close} className="flex h-10 items-center rounded-lg border border-border px-3 text-sm font-bold hover:border-primary">Sign Up</Link>
              </>
            )}
            {isMod && <Link to="/admin" onClick={close} className="flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-bold hover:border-primary"><ShieldCheck className="h-4 w-4" />Administration</Link>}
          </div>
        </div>
      )}
    </header>
  );
}

export function CategoryPills({ active }: { active?: string | undefined }) {
  return (
    <div className="-mx-3 md:mx-0">
      <div className="no-scrollbar pill-fade flex snap-x gap-1.5 overflow-x-auto scroll-px-3 px-3 py-0.5 md:px-0">
        {CATEGORIES.map((c) => (
          <Link
            key={c}
            to="/category/$name"
            params={{ name: c }}
            className={`shrink-0 snap-start whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              active === c ? "border-primary bg-crimson text-primary-foreground shadow-red" : "border-border bg-surface-2 text-muted-foreground hover:border-primary hover:text-foreground"
            }`}
          >
            {c}
          </Link>
        ))}
        <span aria-hidden className="w-3 shrink-0" />
      </div>
    </div>
  );
}

function BottomNav() {
  const items = [
    { to: "/", label: "Home", Icon: Home },
    { to: "/trending", label: "Trending", Icon: Flame },
    { to: "/categories", label: "Categories", Icon: LayoutGrid },
    { to: "/popular", label: "Popular", Icon: Star },
    { to: "/profile", label: "Profile", Icon: User },
  ] as const;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-bar md:hidden">
      {items.map(({ to, label, Icon }) => (
        <Link key={to} to={to} activeOptions={{ exact: true }}
          className="group relative flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[10px] font-bold text-subtle transition-colors"
          activeProps={{ className: "!text-foreground is-active" }}>
          <span className="absolute inset-x-5 top-0 h-0.5 rounded-b bg-primary opacity-0 group-[.is-active]:opacity-100" />
          <Icon className="h-5 w-5 group-[.is-active]:text-primary" strokeWidth={2.25} />{label}
        </Link>
      ))}
    </nav>
  );
}

function Footer() {
  return (
    <footer className="mt-12 border-t border-border bg-surface">
      <div className="mx-auto max-w-[1600px] px-3 py-8 md:px-6 text-xs text-subtle space-y-3">
        <div className="flex flex-wrap gap-4 font-semibold text-muted-foreground">
          <Link to="/earn">Earn</Link><Link to="/upload">Upload</Link><Link to="/categories">Categories</Link>
          <span>Terms</span><span>Privacy</span><span>DMCA</span><span>2257</span>
        </div>
        <p>JavWave is intended for adults 18+ only. All performers were 18 or older at the time of production. JavWave does not pay users — see Earn.</p>
        <p>© 2026 JavWave</p>
      </div>
    </footer>
  );
}

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <Header />
      <main className="mx-auto max-w-[1600px] px-3 py-4 md:px-6 md:py-6">{children}</main>
      <Footer />
      <BottomNav />
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-2">
      <h2 className="flex items-center gap-2 text-base font-black tracking-tight md:text-xl">
        <span className="h-4 w-1 rounded-full bg-crimson md:h-5" />{children}
      </h2>
      {right}
    </div>
  );
}
