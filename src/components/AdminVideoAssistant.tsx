import { useState } from "react";
import { ArrowLeft, CheckCircle2, Clock3, Cloud, Film, ListChecks, Loader2, ShieldCheck, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useServerFn } from "@tanstack/react-start";
import { listCloudFamFiles, testCloudFamConnection } from "@/lib/cloudfam.functions";
import type { CloudFamFiles } from "@/lib/cloudfam";

export function AdminVideoAssistant({ onBack }: { onBack: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<CloudFamFiles | null>(null);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const listFiles = useServerFn(listCloudFamFiles);
  const testConnection = useServerFn(testCloudFamConnection);
  const videos = result?.data ?? [];
  async function load(page = 1) {
    setBusy(true); setError(""); setNotice(""); setSelected([]);
    try {
      const response = await listFiles({ data: { page, limit: 20 } });
      if (!response.ok) { setError(response.error); setConnected(false); return; }
      setResult(response.files); setLoaded(true); setConnected(true);
      setNotice(response.files.data.length ? "Files loaded. Nothing was prepared or published." : "No CloudFam files found on this page.");
    } catch { setError("Unable to load files. Check your sign-in and try again."); }
    finally { setBusy(false); }
  }
  async function test() {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await testConnection(); setConnected(response.ok);
      if (response.ok) setNotice(response.message); else setError(response.message);
    } catch { setError("Unable to test CloudFam. Check your sign-in and try again."); }
    finally { setBusy(false); }
  }

  return <section className="video-assistant" aria-label="Video Assistant">
    <header className="video-assistant-heading">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to AI Studio" title="Back to AI Studio"><ArrowLeft /></Button>
        <Film className="h-6 w-6 shrink-0 text-primary" />
        <div><h3 className="text-base font-bold">Video Assistant</h3><p className="text-xs text-subtle">Bulk preparation</p></div>
      </div>
      <span className={`flex items-center gap-1.5 text-xs ${connected ? "text-success" : "text-warning"}`}>{connected ? <CheckCircle2 className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}{connected ? "Connected · Read-only" : "Not verified"}</span>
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
      <div><h4 className="flex items-center gap-2 text-sm font-bold"><Cloud className="h-4 w-4 text-primary" />CloudFam files</h4><p className="mt-1 text-xs text-subtle">{result ? `${result.pagination.total} files` : "Read-only access"}</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={busy} onClick={() => void test()}><ShieldCheck />Test Connection</Button><Button variant="outline" size="sm" disabled={busy} onClick={() => void load()}>{busy ? <Loader2 className="animate-spin" /> : <Cloud />}Load Videos</Button></div>
    </div>

    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
    {busy && <p className="text-xs text-subtle">Contacting CloudFam…</p>}
    {loaded && videos.length > 0 ? <>
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3 text-xs text-muted-foreground">
        <label className="flex cursor-pointer items-center gap-2"><Checkbox aria-label="Select all files on this page" disabled={busy} checked={selected.length === videos.length ? true : selected.length > 0 ? "indeterminate" : false} onCheckedChange={checked => setSelected(checked === true ? videos.map(video => String(video.id)) : [])} />Select all</label>
        <span>{selected.length} of {videos.length} selected</span>
      </div>
      <ul aria-label="CloudFam video list">{videos.map(video => <li key={video.id} className="video-assistant-row">
        <Checkbox aria-label={`Select ${video.original_filename}`} disabled={busy} checked={selected.includes(String(video.id))} onCheckedChange={checked => setSelected(previous => checked === true ? [...previous, String(video.id)] : previous.filter(id => id !== String(video.id)))} />
        <div className="video-assistant-thumbnail"><Film aria-hidden className="h-6 w-6 text-subtle" /></div>
        <div className="min-w-0"><p className="break-all text-sm font-semibold">{video.original_filename}</p><dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 break-all text-[11px] text-subtle"><div><dt className="inline">ID: </dt><dd className="inline">{video.id}</dd></div><div><dt className="inline">File code (short_url_id): </dt><dd className="inline">{video.short_url_id || "Not provided"}</dd></div><div><dt className="inline">Size: </dt><dd className="inline">{video.file_size_bytes.toLocaleString()} bytes</dd></div><div><dt className="inline">Uploaded: </dt><dd className="inline">{video.uploaded_at}</dd></div><div><dt className="inline">Downloads: </dt><dd className="inline">{video.download_count}</dd></div></dl></div>
        <span className="video-assistant-row-status flex items-center gap-1.5 break-all text-xs text-subtle"><Clock3 className="h-3.5 w-3.5 shrink-0" />{video.status}</span>
      </li>)}</ul>
    </> : <div className="video-assistant-empty"><Cloud className="mx-auto mb-3 h-8 w-8 text-subtle" /><p className="text-sm font-semibold">{loaded ? "No CloudFam files found" : "No videos loaded"}</p></div>}
    {result && <nav aria-label="CloudFam pagination" className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs text-subtle"><Button variant="outline" size="sm" disabled={busy || result.pagination.page <= 1} onClick={() => void load(result.pagination.page - 1)}><ArrowLeft />Previous</Button><span>Page {result.pagination.page} of {Math.max(1, result.pagination.total_pages)}</span><Button variant="outline" size="sm" disabled={busy || result.pagination.page >= result.pagination.total_pages} onClick={() => void load(result.pagination.page + 1)}>Next<ArrowLeft className="rotate-180" /></Button></nav>}

    <div className="video-assistant-actions">
      <p className="text-xs text-muted-foreground">{selected.length} videos selected</p>
      <Button variant="studio" size="sm" disabled={selected.length === 0} onClick={() => setNotice("Preparation is not connected yet. Selected videos remain pending; nothing was prepared or published.")}><ListChecks />Prepare Selected Videos</Button>
    </div>
    <p role="status" aria-live="polite" className="video-assistant-notice">{notice || "No preparation running."}</p>
    <div className="video-assistant-review"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><p>Every video requires individual review and approval before publishing.</p></div>
  </section>;
}