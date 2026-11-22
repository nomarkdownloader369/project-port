import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Page } from "@/components/Layout";
import { meta } from "@/components/Browse";
import { AuthCard, Field, PrimaryButton, Notice } from "@/components/Form";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: meta("Reset Password — JavWave", "Reset your JavWave account password.") }),
  component: F,
});

function F() {
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  return (
    <Page>
      <AuthCard title="Reset password" sub="We'll email you a reset link.">
        {sent ? (
          <Notice kind="ok">If that email has an account, a reset link is on its way.</Notice>
        ) : (
          <form className="space-y-4" onSubmit={async (e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email"));
            const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
            if (error) setErr(error.message); else setSent(true);
          }}>
            {err && <Notice kind="error">{err}</Notice>}
            <Field label="Email" name="email" type="email" required placeholder="you@example.com" />
            <PrimaryButton type="submit">Send reset link</PrimaryButton>
          </form>
        )}
        <p className="mt-6 text-center text-sm"><Link to="/login" className="font-bold text-primary">Back to login</Link></p>
      </AuthCard>
    </Page>
  );
}
