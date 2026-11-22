import { useState } from "react";
import { ArrowLeft, Bell, CheckCircle2, Clock3, Cloud, EyeOff, Film, RefreshCw, Settings2, ShieldCheck, WifiOff, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const SETTINGS = [
  { id: "alert", label: "Alert only", icon: Bell },
  { id: "temporary", label: "Temporarily hide unavailable videos", icon: EyeOff },
  { id: "confirmed", label: "Automatically hide confirmed unavailable videos", icon: ShieldCheck },
] as const;
const PLACEHOLDERS = ["CloudFam video 01", "CloudFam video 02", "CloudFam video 03"];

export function AdminMonitoring({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState("alert");
  const [notice, setNotice] = useState("");
  return <section className="studio-monitoring" aria-label="Monitoring">
    <header className="studio-monitoring-heading">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to AI Studio" title="Back to AI Studio"><ArrowLeft /></Button>
        <Cloud className="h-6 w-6 shrink-0 text-primary" />
        <div><h3 className="text-base font-bold">Monitoring</h3><p className="text-xs text-subtle">CloudFam</p></div>
      </div>
      <span className="flex items-center gap-1.5 text-xs text-warning"><WifiOff className="h-3.5 w-3.5" />Not Connected</span>
    </header>

    <div className="studio-monitoring-stats" aria-label="Monitoring statistics">
      {[
        { label: "Total monitored videos", value: "0", icon: Film, tone: "text-primary" },
        { label: "Available videos", value: "0", icon: CheckCircle2, tone: "text-success" },
        { label: "Unavailable videos", value: "0", icon: XCircle, tone: "text-warning" },
        { label: "Last check", value: "Never", icon: Clock3, tone: "text-subtle" },
      ].map(({ label, value, icon: Icon, tone }) => <div key={label} className="studio-monitoring-stat">
        <div className="flex items-start justify-between gap-2"><p className="text-xs leading-relaxed text-muted-foreground">{label}</p><Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone}`} /></div>
        <p className="mt-3 text-xl font-bold tabular-nums">{value}</p>
      </div>)}
    </div>

    <div className="studio-monitoring-toolbar">
      <div><h4 className="text-sm font-bold">Monitored videos</h4><p className="mt-1 text-xs text-subtle">Placeholder list · No videos monitored</p></div>
      <Button variant="studio" size="sm" onClick={() => setNotice("CloudFam is not connected. No check was performed and no videos were changed.")}><RefreshCw />Check Now</Button>
    </div>
    <div className="studio-monitoring-list" role="table" aria-label="Monitored videos">
      <div className="studio-monitoring-columns" role="row"><span role="columnheader">Video</span><span role="columnheader">CloudFam status</span><span role="columnheader">Last checked</span></div>
      {PLACEHOLDERS.map(title => <div className="studio-monitoring-row" role="row" key={title}>
        <div className="studio-monitoring-video" role="cell">
          <div className="studio-monitoring-thumbnail" role="img" aria-label={`Thumbnail placeholder for ${title}`}><Film aria-hidden className="h-6 w-6 text-subtle" /></div>
          <div className="min-w-0"><p className="break-words text-sm font-semibold">{title}</p><p className="mt-1 text-[11px] text-subtle">Placeholder video</p></div>
        </div>
        <div className="studio-monitoring-availability" role="cell"><span className="studio-monitoring-mobile-label">CloudFam status</span><span className="flex items-center gap-1.5 text-xs text-subtle"><Clock3 className="h-3.5 w-3.5" />Not checked</span></div>
        <div className="studio-monitoring-date" role="cell"><span className="studio-monitoring-mobile-label">Last checked</span><span className="text-xs text-muted-foreground">Never</span></div>
      </div>)}
    </div>
    <p role="status" aria-live="polite" className="studio-monitoring-notice">{notice || "No monitoring checks running."}</p>

    <section className="studio-monitoring-settings" aria-labelledby="monitoring-settings-title">
      <h4 id="monitoring-settings-title" className="flex items-center gap-2 text-sm font-bold"><Settings2 className="h-4 w-4 text-primary" />Monitoring settings</h4>
      <p className="mt-1 text-xs text-subtle">Not active · Settings are not saved</p>
      <RadioGroup className="mt-4 gap-0" aria-label="Monitoring action" value={mode} onValueChange={setMode}>
        {SETTINGS.map(({ id, label, icon: Icon }) => <label key={id} htmlFor={`monitoring-${id}`} className="studio-monitoring-option" data-selected={mode === id}>
          <RadioGroupItem id={`monitoring-${id}`} value={id} />
          <Icon className="h-4 w-4 shrink-0 text-subtle" />
          <span className="min-w-0 text-sm leading-relaxed">{label}</span>
        </label>)}
      </RadioGroup>
    </section>
    <div className="studio-monitoring-safety"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><p>Videos are never permanently deleted automatically. Monitoring can only alert or hide videos; permanent deletion always requires manual action.</p></div>
  </section>;
}