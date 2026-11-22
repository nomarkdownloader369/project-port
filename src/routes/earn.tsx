import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { Page } from "@/components/Layout";
import { meta } from "@/components/Browse";

export const Route = createFileRoute("/earn")({
  head: () => ({ meta: meta("Earn — JavWave", "How creators can monetize their videos through external hosting services. JavWave itself does not pay users.") }),
  component: E,
});

const STEPS = [
  ["Create an account with an external video host", "Choose a third-party video-hosting service that offers its own monetization program."],
  ["Upload your video there", "Your video lives on your own external hosting account, under that host's terms."],
  ["Submit the embed URL to JavWave", "Paste the embed link into our Submit form. After moderation it's published here."],
  ["Get paid by the external host", "Any earnings come from the external host, based on their rules — never from JavWave."],
];

function E() {
  return (
    <Page>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-black md:text-4xl">💰 Earn with your videos</h1>
        <div className="mt-5 flex gap-3 rounded-xl border border-primary bg-accent p-4">
          <AlertTriangle className="h-5 w-5 shrink-0 text-primary" />
          <p className="text-sm font-bold">JavWave does NOT pay users. There are no earnings, wallets, balances or payouts on this site. Any income comes only from your own external video-hosting account.</p>
        </div>
        <ol className="mt-8 space-y-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-4 rounded-xl border border-border bg-surface p-5 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-black">{i + 1}</span>
              <div><h2 className="font-black">{t}</h2><p className="mt-1 text-sm text-muted-foreground">{d}</p></div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-xs text-subtle">Earnings depend entirely on the external host's policies. JavWave makes no guarantee of income and is not party to any agreement between you and your host.</p>
        <Link to="/upload" className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-6 font-extrabold shadow-red">Submit a video</Link>
      </div>
    </Page>
  );
}
