import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Page } from "@/components/Layout";
import { meta } from "@/components/Browse";
import { AuthCard, Field, PrimaryButton, Notice } from "@/components/Form";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: meta("Set New Password — JavWave", "Choose a new password for your JavWave account.") }),
  component: RP,
});

function RP() {
  const nav = useNavigate();
  const [err, setErr] = useState("");
  return (
    <Page>
      <AuthCard title="Set new password" sub="Enter your new password below.">
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          const password = String(new FormData(e.currentTarget).get("password"));
          const { error } = await supabase.auth.updateUser({ password });
          if (error) setErr(error.message); else nav({ to: "/profile" });
        }}>
          {err && <Notice kind="error">{err}</Notice>}
          <Field label="New password" name="password" type="password" required minLength={8} />
          <PrimaryButton type="submit">Save password</PrimaryButton>
        </form>
      </AuthCard>
    </Page>
  );
}
