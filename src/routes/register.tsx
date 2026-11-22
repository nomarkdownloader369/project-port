import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Page } from "@/components/Layout";
import { meta } from "@/components/Browse";
import { AuthCard, Field, PrimaryButton, GoogleButton, Notice } from "@/components/Form";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: meta("Sign Up — JavWave", "Create a JavWave account to submit videos.") }),
  component: R,
});

function R() {
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Page>
      <AuthCard title="Create account" sub="An account is required to submit videos.">
        {done ? (
          <Notice kind="ok">Account created. Check your email and click the confirmation link, then log in.</Notice>
        ) : (
          <>
            <GoogleButton />
            <form className="space-y-4" onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const username = String(f.get("username")).trim();
              if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) { setErr("Username: 3–24 letters, numbers or _"); return; }
              setBusy(true); setErr("");
              const { error } = await supabase.auth.signUp({
                email: String(f.get("email")), password: String(f.get("password")),
                options: { emailRedirectTo: `${window.location.origin}/profile`, data: { username } },
              });
              setBusy(false);
              if (error) setErr(error.message); else setDone(true);
            }}>
              {err && <Notice kind="error">{err}</Notice>}
              <Field label="Username" name="username" required placeholder="yourname" />
              <Field label="Email" name="email" type="email" required placeholder="you@example.com" />
              <Field label="Password" name="password" type="password" required minLength={8} placeholder="At least 8 characters" />
              <label className="flex items-start gap-2 text-xs text-muted-foreground">
                <input type="checkbox" required className="mt-0.5 accent-[var(--primary)]" />
                I confirm I am 18 or older and agree to the Terms.
              </label>
              <PrimaryButton type="submit" disabled={busy}>{busy ? "Creating…" : "Sign up"}</PrimaryButton>
            </form>
          </>
        )}
        <p className="mt-6 text-center text-sm text-subtle">Already have an account? <Link to="/login" className="font-bold text-primary">Log in</Link></p>
      </AuthCard>
    </Page>
  );
}
