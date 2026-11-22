import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Page } from "@/components/Layout";
import { meta } from "@/components/Browse";
import { AuthCard, Field, PrimaryButton, GoogleButton, Notice } from "@/components/Form";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: meta("Login — JavWave", "Log in to your JavWave account to submit and manage videos.") }),
  component: L,
});

function L() {
  const nav = useNavigate();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Page>
      <AuthCard title="Welcome back" sub="Log in to submit and manage your videos.">
        <GoogleButton />
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true); setErr("");
          const { error } = await supabase.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
          setBusy(false);
          if (error) setErr(error.message === "Email not confirmed" ? "Please confirm your email first — check your inbox." : error.message);
          else nav({ to: "/profile" });
        }}>
          {err && <Notice kind="error">{err}</Notice>}
          <Field label="Email" name="email" type="email" required placeholder="you@example.com" />
          <Field label="Password" name="password" type="password" required placeholder="••••••••" />
          <div className="text-right"><Link to="/forgot-password" className="text-xs font-bold text-primary">Forgot password?</Link></div>
          <PrimaryButton type="submit" disabled={busy}>{busy ? "Logging in…" : "Log in"}</PrimaryButton>
        </form>
        <p className="mt-6 text-center text-sm text-subtle">New to JavWave? <Link to="/register" className="font-bold text-primary">Create account</Link></p>
      </AuthCard>
    </Page>
  );
}
