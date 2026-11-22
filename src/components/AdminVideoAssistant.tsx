import { useState } from "react";
import { ArrowLeft, CheckCircle2, Clock3, Cloud, Film, ListChecks, Loader2, ShieldCheck, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const PLACEHOLDER_VIDEOS = [
  { id: "preview-1", title: "CloudFam video 01" },
  { id: "preview-2", title: "CloudFam video 02" },
  { id: "preview-3", title: "CloudFam video 03" },
] as const;

export function AdminVideoAssistant({ onBack }: { onBack: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const videos = loaded ? PLACEHOLDER_VIDEOS : [];

  return <section className="video-assistant" aria-label="Video Assistant">
    <header className="video-assistant-heading">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to AI Studio" title="Back to AI Studio"><ArrowLeft /></Button>
        <Film className="h-6 w-6 shrink-0 text-primary" />
        <div><h3 className="text-base font-bold">Video Assistant</h3><p className="text-xs text-subtle">Bulk preparation</p></div>
      </div>
      <span className="flex items-center gap-1.5 text-xs text-warning"><WifiOff className="h-3.5 w-3.5" />Not connected</span>
    </header>

    <div className="video-assistant-status" aria-label="Preparation status">
      {[
        { label: "Pending", count: videos.length, icon: Clock3, tone: "text-warning" },
        { label: "Processing", count: 0, icon: Loader2, tone: "text-primary" },
        { label: "Ready", count: 0, icon: CheckCircle2, tone: "text-success" },
      ].map(({ label, count, icon: Icon, tone }) => <div key={label}>
        <span className={`flex items-center gap-1.5 text-xs ${tone}`}><Icon className="h-3.5 w-3.5" />{label}</span>
        <span className="mt-2 block text-2xl font-bold tabular-nums">{count}</span>
      </div>)}
    </div>

    <div className="video-assistant-toolbar">
      <div><h4 className="flex items-center gap-2 text-sm font-bold"><Cloud className="h-4 w-4 text-primary" />CloudFam videos</h4><p className="mt-1 text-xs text-subtle">Placeholder list · CloudFam is not connected</p></div>
      <Button variant="outline" size="sm" onClick={() => { setLoaded(true); setNotice("Placeholder videos loaded. No CloudFam files were accessed."); }}><Cloud />Load Videos</Button>
    </div>

    {loaded ? <>
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3 text-xs text-muted-foreground">
        <label className="flex cursor-pointer items-center gap-2"><Checkbox aria-label="Select all placeholder videos" checked={selected.length === videos.length ? true : selected.length > 0 ? "indeterminate" : false} onCheckedChange={checked => setSelected(checked === true ? videos.map(video => video.id) : [])} />Select all</label>
        <span>{selected.length} of {videos.length} selected</span>
      </div>
      <ul aria-label="CloudFam video list">{videos.map(video => <li key={video.id} className="video-assistant-row">
        <Checkbox aria-label={`Select ${video.title}`} checked={selected.includes(video.id)} onCheckedChange={checked => setSelected(previous => checked === true ? [...previous, video.id] : previous.filter(id => id !== video.id))} />
        <div role="img" aria-label={`Thumbnail placeholder for ${video.title}`} className="video-assistant-thumbnail"><Film aria-hidden className="h-6 w-6 text-subtle" /></div>
        <div className="min-w-0"><p className="break-words text-sm font-semibold">{video.title}</p><p className="mt-1 text-[11px] text-subtle">Placeholder video</p></div>
        <span className="video-assistant-row-status flex items-center gap-1.5 text-xs text-warning"><Clock3 className="h-3.5 w-3.5" />Pending</span>
      </li>)}</ul>
    </> : <div className="video-assistant-empty"><Cloud className="mx-auto mb-3 h-8 w-8 text-subtle" /><p className="text-sm font-semibold">No videos loaded</p><p className="mt-1 text-xs text-subtle">CloudFam video list placeholder</p></div>}

    <div className="video-assistant-actions">
      <p className="text-xs text-muted-foreground">{selected.length} videos selected</p>
      <Button variant="studio" size="sm" disabled={selected.length === 0} onClick={() => setNotice("Preparation is not connected yet. Selected videos remain pending; nothing was prepared or published.")}><ListChecks />Prepare Selected Videos</Button>
    </div>
    <p role="status" aria-live="polite" className="video-assistant-notice">{notice || "No preparation running."}</p>
    <div className="video-assistant-review"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><p>Every video requires individual review and approval before publishing.</p></div>
  </section>;
}