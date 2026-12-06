import { useState } from "react";
import { ArrowLeft, CheckCircle2, Cloud, Film, Loader2, ShieldCheck, WifiOff, Sparkles, RefreshCw, ChevronDown, CircleAlert, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Thumbnail } from "@/components/Thumbnail";
import { useServerFn } from "@tanstack/react-start";
import { listCloudFamFiles, testCloudFamConnection } from "@/lib/cloudfam.functions";
import type { CloudFamFiles } from "@/lib/cloudfam";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listPreparationDrafts, prepareCloudFamFile, savePreparationDraft, submitPreparationDraft } from "@/lib/preparation.functions";
import { runSequential, type PreparationDraft } from "@/lib/preparation";
import { PreparationDraftEditor } from "./PreparationDraftEditor";

type FileProgress = { state: "queued" | "processing" | "saved" | "existing" | "error" | "skipped"; message: string };

export function AdminVideoAssistant({ onBack }: { onBack: () => void }) {
  const queryClient = useQueryClient();
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<CloudFamFiles | null>(null);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState<Record<string, FileProgress>>({});
  const [preparedDrafts, setPreparedDrafts] = useState<Record<string, PreparationDraft>>({});
  const [draftPage, setDraftPage] = useState(1);
  const [openDraft, setOpenDraft] = useState<string | null>(null);
  const listFiles = useServerFn(listCloudFamFiles);
  const testConnection = useServerFn(testCloudFamConnection);
  const prepareFile = useServerFn(prepareCloudFamFile);
  const fetchDrafts = useServerFn(listPreparationDrafts);
  const saveDraft = useServerFn(savePreparationDraft);
  const submitDraft = useServerFn(submitPreparationDraft);
  const drafts = useQuery({ queryKey: ["preparation-drafts", draftPage], queryFn: () => fetchDrafts({ data: { page: draftPage } }) });
  const videos = result?.data ?? [];
  const completed = Object.values(progress).filter(p => ["saved", "existing", "error", "skipped"].includes(p.state)).length;
  const batchSize = Object.keys(progress).length;
  const draftFor = (id: number) => drafts.data?.drafts.find(d => d.cloudfam_file_id === id) ?? preparedDrafts[String(id)];

  async function prepareSelected() {
    setPreparing(true); setError(""); setNotice("");
    setProgress(Object.fromEntries(selected.map(id => [id, { state: "queued", message: "Queued" }])));
    const processed = new Set<string>(); let saved = 0; let failed = 0; let existing = 0;
    try {
      await runSequential(selected, async id => {
        processed.add(id);
        setProgress(previous => ({ ...previous, [id]: { state: "processing", message: "Preparing metadata…" } }));
        try {
          const response = await prepareFile({ data: { fileId: Number(id), page: result?.pagination.page ?? 1, locales: ["en", "ar"], confirmed: false } });
          if (response.ok) {
            if (response.existing) existing++; else saved++;
            setPreparedDrafts(previous => ({ ...previous, [id]: response.draft }));
            setProgress(previous => ({ ...previous, [id]: { state: response.existing ? "existing" : "saved", message: response.existing ? "Existing draft preserved" : "Draft saved · en / ar" } }));
          } else {
            failed++;
            setProgress(previous => ({ ...previous, [id]: { state: "error", message: response.error } }));
          }
          await drafts.refetch();
          return response.ok ? {} : { stopBatch: response.stopBatch };
        } catch {
          failed++;
          setProgress(previous => ({ ...previous, [id]: { state: "error", message: "Preparation interrupted. Reload drafts before retrying." } }));
          return { stopBatch: true };
        }
      }, index => setNotice(`Preparing ${index + 1} of ${selected.length}…`));
      setProgress(previous => Object.fromEntries(Object.entries(previous).map(([id, value]) => [id, processed.has(id) ? value : { state: "skipped", message: "Not started — batch paused" }])));
      setNotice(`${saved} saved · ${existing} preserved · ${failed} failed${selected.length > processed.size ? ` · ${selected.length - processed.size} not started` : ""}. Nothing was published.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Preparation failed."); }
    finally { setPreparing(false); }
  }
  async function load(page = 1) {
    setBusy(true); setError(""); setNotice(""); setSelected([]); setProgress({});
    try {
      const response = await listFiles({ data: { page, limit: 20 } });
      if (!response.ok) { setError(response.error); setConnected(false); return; }
      setResult(response.files); setLoaded(true); setConnected(true);
      setNotice(response.files.data.length ? "" : "No CloudFam files found on this page.");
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
        <Button variant="ghost" size="icon" disabled={preparing} onClick={onBack} aria-label="Back to AI Studio" title="Back to AI Studio"><ArrowLeft /></Button>
        <div><p className="studio-eyebrow">AI Studio / CloudFam</p><h3 className="mt-1 text-xl font-bold">Video Assistant</h3></div>
      </div>
      <span className={`assistant-connection ${connected ? "text-success" : "text-muted-foreground"}`}>{connected ? <CheckCircle2 /> : <WifiOff />}{connected ? "Connected · Read-only" : "Not verified"}</span>
    </header>

    <div className="video-assistant-status" aria-label="Preparation status">
      {[{ label: "CloudFam files", count: result?.pagination.total ?? "—" }, { label: "Selected", count: `${selected.length} / 10` }, { label: "Saved drafts", count: drafts.data?.total ?? "—" }].map(({ label, count }) => <div key={label}><span className="text-xs text-muted-foreground">{label}</span><span className="mt-2 block text-xl font-bold tabular-nums">{count}</span></div>)}
    </div>

    <div className="video-assistant-toolbar">
      <h4 className="flex items-center gap-2 text-sm font-bold"><Cloud className="h-4 w-4 text-primary" />Source library</h4>
      <div className="flex flex-wrap gap-2"><Button variant="ghost" size="icon" disabled={busy || preparing} onClick={() => void test()} title="Test Connection" aria-label="Test Connection"><ShieldCheck /></Button><Button variant="outline" size="sm" disabled={busy || preparing} onClick={() => void load()}>{busy ? <Loader2 className="animate-spin" /> : loaded ? <RefreshCw /> : <Cloud />}{loaded ? "Refresh Videos" : "Load Videos"}</Button></div>
    </div>
    <div className="video-assistant-actions">
      <span className="text-sm text-muted-foreground">{selected.length} {selected.length === 1 ? "file" : "files"} selected <span className="text-subtle">· en / ar</span></span>
      <Button variant="studio" disabled={selected.length === 0 || preparing || busy} onClick={() => void prepareSelected()}>{preparing ? <Loader2 className="animate-spin" /> : <Sparkles />}AI AUTO PREPARE SELECTED</Button>
    </div>
    {error && <p role="alert" className="assistant-feedback text-destructive"><CircleAlert className="h-4 w-4 shrink-0" />{error}</p>}
    {batchSize > 0 && <div className="assistant-batch"><progress aria-label="Preparation progress" max={batchSize} value={completed} /><span>{completed} / {batchSize} complete</span></div>}
    <p role="status" aria-live="polite" className="video-assistant-notice">{notice || (busy ? "Contacting CloudFam…" : "")}</p>

    {loaded && videos.length > 0 ? <>
      <div className="assistant-selection"><label className="flex cursor-pointer items-center gap-2"><Checkbox aria-label="Select all files on this page" disabled={busy || preparing} checked={selected.length === Math.min(10, videos.length) ? true : selected.length > 0 ? "indeterminate" : false} onCheckedChange={checked => setSelected(checked === true ? videos.slice(0, 10).map(video => String(video.id)) : [])} />Select up to 10</label><span>{videos.length} on this page</span></div>
      <ul aria-label="CloudFam video list">{videos.map(video => {
        const draft = draftFor(video.id); const title = draft?.metadata.find(m => m.locale === "en")?.title;
        const state = progress[String(video.id)];
        return <li key={video.id} className="video-assistant-row" data-selected={selected.includes(String(video.id))}>
          <Checkbox aria-label={`Select ${video.original_filename}`} disabled={busy || preparing || (selected.length >= 10 && !selected.includes(String(video.id)))} checked={selected.includes(String(video.id))} onCheckedChange={checked => setSelected(previous => checked === true ? [...previous, String(video.id)] : previous.filter(id => id !== String(video.id)))} />
          <div className="video-assistant-thumbnail"><Thumbnail src={draft?.thumbnail_url ?? ""} alt={title ?? video.original_filename} /></div>
          <div className="assistant-file-content">
            <div className="assistant-file-heading"><h5>{title || video.original_filename}</h5><span className="assistant-source-status">{video.status || "Unknown"}</span></div>
            {title && <p className="assistant-filename">{video.original_filename}</p>}
            <dl className="assistant-file-facts">{[["ID", String(video.id)], ["File code", video.short_url_id || "Unknown"], ["Size", `${video.file_size_bytes.toLocaleString()} bytes`], ["Uploaded", video.uploaded_at || "Unknown"], ["Duration", "Unknown"], ["Quality", draft?.verified_quality ?? "Unknown"]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            {state && <p className={`assistant-file-result ${state.state === "error" ? "text-destructive" : ["saved", "existing"].includes(state.state) ? "text-success" : "text-muted-foreground"}`}>{state.state === "processing" ? <Loader2 className="animate-spin" /> : ["saved", "existing"].includes(state.state) ? <CheckCircle2 /> : state.state === "error" ? <CircleAlert /> : <Clock3 />}{state.message}</p>}
          </div>
        </li>;
      })}</ul>
    </> : <div className="video-assistant-empty"><Film className="mx-auto mb-3 h-8 w-8 text-subtle" /><p className="text-sm font-semibold">{loaded ? "No CloudFam files found" : "No videos loaded"}</p></div>}
    {result && <nav aria-label="CloudFam pagination" className="assistant-pagination"><Button variant="ghost" size="sm" disabled={busy || preparing || result.pagination.page <= 1} onClick={() => void load(result.pagination.page - 1)}><ArrowLeft />Previous</Button><span>Page {result.pagination.page} of {Math.max(1, result.pagination.total_pages)}</span><Button variant="ghost" size="sm" disabled={busy || preparing || result.pagination.page >= result.pagination.total_pages} onClick={() => void load(result.pagination.page + 1)}>Next<ArrowLeft className="rotate-180" /></Button></nav>}

    <section className="assistant-drafts" aria-label="Saved preparation drafts"><div className="video-assistant-toolbar"><h4 className="text-base font-bold">Saved drafts <span className="ml-2 text-sm font-normal text-subtle">{drafts.data?.total ?? ""}</span></h4><Button size="icon" variant="ghost" disabled={preparing} aria-label="Reload drafts" title="Reload drafts" onClick={() => void drafts.refetch()}><RefreshCw /></Button></div>
      {drafts.isPending && <p className="text-xs text-subtle">Loading drafts…</p>}
      {drafts.error && <p role="alert" className="text-sm text-destructive">{drafts.error.message}</p>}
      {drafts.data?.drafts.length === 0 && <p className="assistant-draft-empty">No saved drafts</p>}
      {drafts.data?.drafts.map(draft => <article key={draft.id} className="assistant-draft">
        <Button variant="ghost" className="assistant-draft-toggle" disabled={preparing} aria-expanded={openDraft === draft.id} onClick={() => setOpenDraft(openDraft === draft.id ? null : draft.id)}><span className="min-w-0"><span className="block break-words text-sm font-semibold">{draft.metadata.find(m => m.locale === "en")?.title || draft.original_filename}</span><span className="mt-1 block break-all text-xs font-normal text-subtle">#{draft.cloudfam_file_id} · {draft.metadata.map(m => m.locale).join(" / ") || "No metadata"}</span></span><span className="assistant-draft-state">{draft.status}<ChevronDown className={openDraft === draft.id ? "rotate-180" : ""} /></span></Button>
        {openDraft === draft.id && <PreparationDraftEditor key={`${draft.id}-${draft.version}`} draft={draft} busy={preparing} onSave={async edit => { setPreparing(true); try { await saveDraft({ data: { id: draft.id, version: draft.version, ...edit } }); await drafts.refetch(); setNotice("Draft saved."); } finally { setPreparing(false); } }} onSubmit={async () => { setPreparing(true); try { await submitDraft({ data: { id: draft.id, version: draft.version } }); await drafts.refetch(); await Promise.all([queryClient.invalidateQueries({ queryKey: ["admin-videos"] }), queryClient.invalidateQueries({ queryKey: ["my-videos"] })]); setNotice("Submitted for review. Individual administrator approval is still required."); } finally { setPreparing(false); } }} onRegenerate={async locales => { setPreparing(true); try { const response = await prepareFile({ data: { fileId: draft.cloudfam_file_id, page: draft.source_metadata.page, locales, confirmed: true } }); await drafts.refetch(); if (!response.ok) throw new Error(response.error); setNotice(response.existing ? "Existing translations preserved. No missing languages were generated." : "Missing metadata saved. Existing translations preserved."); } finally { setPreparing(false); } }} />}
      </article>)}
      {drafts.data && drafts.data.total > 20 && <nav aria-label="Draft pagination" className="assistant-pagination"><Button variant="ghost" size="sm" disabled={preparing || draftPage <= 1} onClick={() => setDraftPage(p => p - 1)}><ArrowLeft />Previous drafts</Button><span>{draftPage}</span><Button variant="ghost" size="sm" disabled={preparing || draftPage * 20 >= drafts.data.total} onClick={() => setDraftPage(p => p + 1)}>Next drafts<ArrowLeft className="rotate-180" /></Button></nav>}
    </section>
    <div className="video-assistant-review"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><p>Pending review only. Each video needs individual administrator approval.</p></div>
  </section>;
}
