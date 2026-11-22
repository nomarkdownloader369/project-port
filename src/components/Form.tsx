import type { InputHTMLAttributes, ReactNode } from "react";
import { lovable } from "@/integrations/lovable";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function Field({ label, ...p }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
      <input {...p} className="h-11 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm placeholder:text-subtle focus:border-primary focus:outline-none" />
    </label>
  );
}

export function PrimaryButton({ children, ...p }: { children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className="h-11 w-full rounded-lg bg-primary font-extrabold shadow-red hover:bg-primary-deep disabled:opacity-60">{children}</button>;
}

export function Notice({ kind, children }: { kind: "error" | "ok"; children: ReactNode }) {
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`rounded-lg border p-3 text-sm ${kind === "error" ? "border-destructive bg-accent text-foreground" : "border-border bg-surface-2"}`}>
      {children}
    </p>
  );
}

export function GoogleButton() {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-2">
      <Button
        variant="google"
        type="button"
        disabled={busy}
        aria-busy={busy}
        onClick={async () => {
          setErr("");
          setBusy(true);
          try {
            const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
            if (r.error) setErr(r.error.message === "Popup was blocked" ? "Your browser blocked Google sign-in. Allow pop-ups for this site and try again." : r.error.message);
            else if (!r.redirected) window.location.href = "/profile";
          } catch (error) {
            setErr(error instanceof Error ? error.message : "Google sign-in could not start. Please try again.");
          } finally {
            setBusy(false);
          }
        }}
        className="h-11 w-full gap-2.5 rounded-lg px-3 text-sm font-medium leading-5 [&_svg]:size-[18px]"
      >
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        Continue with Google
      </Button>
      {err && <Notice kind="error">{err}</Notice>}
      <div className="flex items-center gap-3 text-[11px] text-subtle"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
    </div>
  );
}

export function AuthCard({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="mx-auto my-6 max-w-md rounded-xl border border-border bg-surface p-6 shadow-card md:p-8">
      <h1 className="text-2xl font-black">{title}</h1>
      <p className="mt-1 mb-6 text-sm text-subtle">{sub}</p>
      {children}
    </div>
  );
}
