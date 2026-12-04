import { useState } from "react";
import { ArrowLeft, CheckCircle2, Clock3, Cloud, Film, ListChecks, Loader2, ShieldCheck, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useServerFn } from "@tanstack/react-start";
import { listCloudFamFiles, testCloudFamConnection } from "@/lib/cloudfam.functions";
import type { CloudFamFiles } from "@/lib/cloudfam";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listPreparationDrafts, prepareCloudFamFile, savePreparationDraft, submitPreparationDraft } from "@/lib/preparation.functions";
import { runSequential } from "@/lib/preparation";
import { PreparationDraftEditor } from "./PreparationDraftEditor";

export function AdminVideoAssistant({ onBack }: { onBack: () => void }) {
  const queryClient = useQueryClient();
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
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState<Record<string, string>>({});
  const [draftPage, setDraftPage] = useState(1);
  const [openDraft, setOpenDraft] = useState<string | null>(null);
  const prepareFile = useServerFn(prepareCloudFamFile);
  const fetchDrafts = useServerFn(listPreparationDrafts);
  const saveDraft = useServerFn(savePreparationDraft);
  const submitDraft = useServerFn(submitPreparationDraft);
  const drafts = useQuery({ queryKey: ["preparation-drafts", draftPage], queryFn: () => fetchDrafts({ data: { page: draftPage } }) });
  async function prepareSelected() {
    setPreparing(true); setError(""); setNotice("");
    try {
      await runSequential(selected, async id => {
        setProgress(previous => ({ ...previous, [id]: "Processing…" }));
        try {
          const response = await prepareFile({ data: { fileId: Number(id), page: result?.pagination.page ?? 1, locales: ["en", "ar"], confirmed: false } });
          setProgress(previous => ({ ...previous, [id]: response.ok ? response.existing ? "Existing draft — open to edit or retry" : "Saved draft" : response.error }));
          await drafts.refetch();
          return response.ok ? {} : { stopBatch: response.stopBatch };
        } catch (e) { setProgress(previous => ({ ...previous, [id]: e instanceof Error ? e.message : "Preparation failed" })); return { stopBatch: true }; }
      }, index => setNotice(`Preparing ${index + 1} of ${selected.length}`));
      setNotice("Preparation ended. Review each result below; nothing was published.");
    } catch (e) { setError(e instanceof Error ? e.message : "Preparation failed."); }
    finally { setPreparing(false); }
  }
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
        <Button variant="ghost" size="icon" disabled={preparing} onClick={onBack} aria-label="Back to AI Studio" title="Back to AI Studio"><ArrowLeft /></Button>
        <Film className="h-6 w-6 shrink-0 text-primary" />
        <div><h3 className="text-base font-bold">Video Assistant</h3><p className="text-xs text-subtle">Bulk preparation</p></div>
      </div>
      <span className={`flex items-center gap-1.5 text-xs ${connected ? "text-success" : "text-warning"}`}>{connected ? <CheckCircle2 className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}{connected ? "Connected · Read-only" : "Not verified"}</span>
    </header>

    <div className="video-assistant-status" aria-label="Preparation status">
      {[
        { label: "Selected", count: selected.length, icon: Clock3, tone: "text-warning" },
        { label: "Processing", count: preparing ? 1 : 0, icon: Loader2, tone: "text-primary" },
        { label: "Saved drafts", count: drafts.data?.total ?? 0, icon: CheckCircle2, tone: "text-success" },
      ].map(({ label, count, icon: Icon, tone }) => <div key={label}>
        <span className={`flex items-center gap-1.5 text-xs ${tone}`}><Icon className="h-3.5 w-3.5" />{label}</span>
        <span className="mt-2 block text-2xl font-bold tabular-nums">{count}</span>
      </div>)}
    </div>

    <div className="video-assistant-toolbar">
      <div><h4 className="flex items-center gap-2 text-sm font-bold"><Cloud className="h-4 w-4 text-primary" />CloudFam files</h4><p className="mt-1 text-xs text-subtle">{result ? `${result.pagination.total} files` : "Read-only access"}</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={busy || preparing} onClick={() => void test()}><ShieldCheck />Test Connection</Button><Button variant="outline" size="sm" disabled={busy || preparing} onClick={() => void load()}>{busy ? <Loader2 className="animate-spin" /> : <Cloud />}Load Videos</Button></div>
    </div>

    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
    {busy && <p className="text-xs text-subtle">Contacting CloudFam…</p>}
    {loaded && videos.length > 0 ? <>
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3 text-xs text-muted-foreground">
        <label className="flex cursor-pointer items-center gap-2"><Checkbox aria-label="Select all files on this page" disabled={busy || preparing} checked={selected.length === Math.min(10, videos.length) ? true : selected.length > 0 ? "indeterminate" : false} onCheckedChange={checked => setSelected(checked === true ? videos.slice(0, 10).map(video => String(video.id)) : [])} />Select up to 10</label>
        <span>{selected.length} of {videos.length} selected</span>
      </div>
      <ul aria-label="CloudFam video list">{videos.map(video => <li key={video.id} className="video-assistant-row">
        <Checkbox aria-label={`Select ${video.original_filename}`} disabled={busy || preparing || (selected.length >= 10 && !selected.includes(String(video.id)))} checked={selected.includes(String(video.id))} onCheckedChange={checked => setSelected(previous => checked === true ? [...previous, String(video.id)] : previous.filter(id => id !== String(video.id)))} />
        <div className="video-assistant-thumbnail"><Film aria-hidden className="h-6 w-6 text-subtle" /></div>
        <div className="min-w-0"><p className="break-all text-sm font-semibold">{video.original_filename}</p><dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 break-all text-[11px] text-subtle"><div><dt className="inline">ID: </dt><dd className="inline">{video.id}</dd></div><div><dt className="inline">File code (short_url_id): </dt><dd className="inline">{video.short_url_id || "Not provided"}</dd></div><div><dt className="inline">Size: </dt><dd className="inline">{video.file_size_bytes.toLocaleString()} bytes</dd></div><div><dt className="inline">Uploaded: </dt><dd className="inline">{video.uploaded_at}</dd></div><div><dt className="inline">Downloads: </dt><dd className="inline">{video.download_count}</dd></div></dl></div>
        <span className="video-assistant-row-status flex items-center gap-1.5 break-all text-xs text-subtle"><Clock3 className="h-3.5 w-3.5 shrink-0" />{progress[String(video.id)] ?? video.status}</span>
      </li>)}</ul>
    </> : <div className="video-assistant-empty"><Cloud className="mx-auto mb-3 h-8 w-8 text-subtle" /><p className="text-sm font-semibold">{loaded ? "No CloudFam files found" : "No videos loaded"}</p></div>}
      {result && <nav aria-label="CloudFam pagination" className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs text-subtle"><Button variant="outline" size="sm" disabled={busy || preparing || result.pagination.page <= 1} onClick={() => void load(result.pagination.page - 1)}><ArrowLeft />Previous</Button><span>Page {result.pagination.page} of {Math.max(1, result.pagination.total_pages)}</span><Button variant="outline" size="sm" disabled={busy || preparing || result.pagination.page >= result.pagination.total_pages} onClick={() => void load(result.pagination.page + 1)}>Next<ArrowLeft className="rotate-180" /></Button></nav>}

    <div className="video-assistant-actions">
      <p className="text-xs text-muted-foreground">{selected.length} videos selected</p>
      <Button variant="studio" size="sm" disabled={selected.length === 0 || preparing || busy} onClick={() => void prepareSelected()}>{preparing ? <Loader2 className="animate-spin" /> : <ListChecks />}Prepare Selected Videos</Button>
    </div>
    <p role="status" aria-live="polite" className="video-assistant-notice">{notice || "No preparation running."}</p>
    <section className="min-w-0 space-y-4 py-4" aria-label="Saved preparation drafts"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-bold">Saved drafts</h4><Button size="sm" variant="ghost" disabled={preparing} onClick={() => void drafts.refetch()}>Reload drafts</Button></div>
      {drafts.isPending && <p className="text-xs text-subtle">Loading drafts…</p>}
      {drafts.error && <p role="alert" className="text-sm text-destructive">{drafts.error.message}</p>}
      {drafts.data?.drafts.length === 0 && <p className="text-xs text-subtle">No saved drafts.</p>}
      {drafts.data?.drafts.map(draft => <div key={draft.id} className="min-w-0 border-b border-border pb-3"><Button variant="ghost" className="h-auto w-full justify-between whitespace-normal text-left" disabled={preparing} onClick={() => setOpenDraft(openDraft === draft.id ? null : draft.id)}><span className="min-w-0 break-all">{draft.original_filename}</span><span className="shrink-0 text-xs text-subtle">{draft.status}</span></Button>
        {openDraft === draft.id && <PreparationDraftEditor key={`${draft.id}-${draft.version}`} draft={draft} busy={preparing} onSave={async edit => { setPreparing(true); try { await saveDraft({ data: { id: draft.id, version: draft.version, ...edit } }); await drafts.refetch(); } finally { setPreparing(false); } }} onSubmit={async () => { setPreparing(true); try { await submitDraft({ data: { id: draft.id, version: draft.version } }); await drafts.refetch(); await Promise.all([queryClient.invalidateQueries({ queryKey: ["admin-videos"] }), queryClient.invalidateQueries({ queryKey: ["my-videos"] })]); setNotice("Submitted for review. Individual administrator approval is still required."); } finally { setPreparing(false); } }} onRegenerate={async locales => { setPreparing(true); try { const response = await prepareFile({ data: { fileId: draft.cloudfam_file_id, page: draft.source_metadata.page, locales, confirmed: true } }); await drafts.refetch(); if (!response.ok) throw new Error(response.error); setNotice(response.existing ? "Existing translations preserved. No missing languages were generated." : "Missing metadata saved. Existing translations preserved."); } finally { setPreparing(false); } }} />}
      </div>)}
      {drafts.data && drafts.data.total > 20 && <nav aria-label="Draft pagination" className="flex items-center justify-between gap-2"><Button variant="outline" size="sm" disabled={preparing || draftPage <= 1} onClick={() => setDraftPage(p => p - 1)}>Previous drafts</Button><span className="text-xs text-subtle">{draftPage}</span><Button variant="outline" size="sm" disabled={preparing || draftPage * 20 >= drafts.data.total} onClick={() => setDraftPage(p => p + 1)}>Next drafts</Button></nav>}
    </section>
    <div className="video-assistant-review"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><p>Every video requires individual review and approval before publishing.</p></div>
  </section>;
}