import { useState } from "react";
import { Plus, Save, Send, RefreshCw, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Thumbnail } from "@/components/Thumbnail";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { localeSchema, optionalUrl, type PreparationDraft, type LanguageMetadata } from "@/lib/preparation";
import { CATEGORIES } from "@/lib/taxonomy";

export function PreparationDraftEditor({ draft, busy, onSave, onSubmit, onRegenerate }: {
  draft: PreparationDraft; busy: boolean;
  onSave: (data: { metadata: LanguageMetadata[]; playback_url: string; thumbnail_url: string }) => Promise<void>;
  onSubmit: () => Promise<void>; onRegenerate: (locales: string[]) => Promise<void>;
}) {
  const [metadata, setMetadata] = useState(draft.metadata);
  const [playback, setPlayback] = useState(draft.playback_url ?? "");
  const [thumbnail, setThumbnail] = useState(draft.thumbnail_url ?? "");
  const [locale, setLocale] = useState("en"); const [newLocale, setNewLocale] = useState("");
  const [error, setError] = useState(""); const [confirm, setConfirm] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [generationLocales, setGenerationLocales] = useState("en, ar");
  const [feedback, setFeedback] = useState("");
  const entry = metadata.find(e => e.locale === locale);
  const processingFresh = draft.status === "processing" && !!draft.last_attempt_at && Date.now() - new Date(draft.last_attempt_at).getTime() < 15 * 60 * 1000;
  const locked = busy || processingFresh || !!draft.video_id;
  const dirty = JSON.stringify(metadata) !== JSON.stringify(draft.metadata) || playback !== (draft.playback_url ?? "") || thumbnail !== (draft.thumbnail_url ?? "");
  function edit(patch: Partial<LanguageMetadata>) { setMetadata(old => old.map(e => e.locale === locale ? { ...e, ...patch, status: "edited" } : e)); }
  function add() {
    const parsed = localeSchema.safeParse(newLocale.trim());
    if (!parsed.success) return setError("Use a locale such as es, fr, de, ja, pt, or pt-BR.");
    if (metadata.some(e => e.locale === parsed.data)) return setError("That language already exists.");
    setMetadata(old => [...old, { locale: parsed.data, title: "", description: "", category_id: null, category_label: "", tags: [], status: "edited" }]);
    setLocale(parsed.data); setNewLocale(""); setError("");
  }
  async function run(work: () => Promise<void>) { setError(""); setFeedback(""); try { await work(); } catch (e) { setError(e instanceof Error ? e.message : "Draft action failed."); } }
  function requestRegeneration() {
    const locales = generationLocales.split(",").map(s => s.trim()).filter(Boolean);
    if (locales.length > 10 || !locales.length || locales.some(s => !localeSchema.safeParse(s).success)) return setError("Enter 1–10 valid locale codes separated by commas.");
    if (dirty) return setError("Save your edits before preparing more languages.");
    setConfirm(true);
  }
  return <div className="assistant-editor" aria-label="Draft editor">
    <div className="assistant-editor-summary"><div className="assistant-editor-thumbnail"><Thumbnail src={thumbnail && optionalUrl.safeParse(thumbnail).success ? thumbnail : ""} alt={metadata.find(m => m.locale === "en")?.title || draft.original_filename} /></div><div className="min-w-0"><p className="break-all text-xs text-muted-foreground">{draft.original_filename}</p><dl className="assistant-file-facts mt-3"><div><dt>Duration</dt><dd>Unknown</dd></div><div><dt>Verified quality</dt><dd>{draft.verified_quality ?? "Unknown"}</dd></div><div><dt>Source status</dt><dd>{draft.source_metadata.status || "Unknown"}</dd></div></dl></div></div>
    {draft.error && <p className="break-words text-sm text-destructive">{draft.error}</p>}
    {draft.video_id && <p className="break-all text-sm text-success">Submitted for review · {draft.video_id}</p>}
    <div className="assistant-language-tabs" role="tablist" aria-label="Metadata language">{[...new Set(["en", "ar", ...metadata.map(e => e.locale)])].map(code => <Button key={code} role="tab" aria-selected={locale === code} variant="ghost" size="sm" className="studio-tab" data-active={locale === code} onClick={() => setLocale(code)}>{code === "en" ? "English" : code === "ar" ? "العربية" : code}</Button>)}</div>
    {entry ? <fieldset disabled={locked} className="assistant-editor-fields" dir={/^(ar|he|fa|ur)(-|$)/.test(locale) ? "rtl" : "ltr"}>
      <label className="block"><span className="studio-label">Title ({locale})</span><input className="studio-field" value={entry.title} maxLength={150} onChange={e => edit({ title: e.target.value })} /></label>
      <label className="block"><span className="studio-label">Description ({locale})</span><textarea className="studio-field" rows={4} value={entry.description} maxLength={3000} onChange={e => edit({ description: e.target.value })} /></label>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2"><label><span className="studio-label">Category ({locale})</span><select className="studio-field" value={entry.category_id ?? ""} onChange={e => { const value = CATEGORIES.find(c => c === e.target.value) ?? null; edit({ category_id: value }); }}><option value="">Unconfirmed</option>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></label><label><span className="studio-label">Tags ({locale}, comma-separated)</span><input className="studio-field" value={entry.tags.join(", ")} onChange={e => edit({ tags: e.target.value.split(",").map(t => t.trim()).filter(Boolean) })} /></label></div>
    </fieldset> : <p className="text-sm text-subtle">No saved metadata for {locale}.</p>}
    {!draft.playback_url && <label className="block"><span className="studio-label">Playback URL <span className="field-note">Required for review</span></span><input disabled={locked} className="studio-field" type="url" value={playback} onChange={e => setPlayback(e.target.value)} /></label>}
    <div className="assistant-advanced"><Button variant="ghost" size="sm" className="assistant-advanced-toggle" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>Advanced details & languages<ChevronDown className={advanced ? "rotate-180" : ""} /></Button>
      {advanced && <div className="assistant-advanced-fields">
        <div className="flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1"><span className="studio-label">Add language</span><input disabled={locked} aria-label="New locale code" className="studio-field" value={newLocale} onChange={e => setNewLocale(e.target.value)} placeholder="es" /></label><Button variant="outline" size="icon" title="Add language" aria-label="Add language" disabled={locked || metadata.length >= 20} onClick={add}><Plus /></Button></div>
        {entry && <label><span className="studio-label">Localized category label ({locale})</span><input disabled={locked} className="studio-field" value={entry.category_label} maxLength={100} onChange={e => edit({ category_label: e.target.value })} /></label>}
        <fieldset disabled={locked} className="grid min-w-0 gap-4 sm:grid-cols-2">{draft.playback_url && <label><span className="studio-label">Playback URL</span><input className="studio-field" type="url" value={playback} onChange={e => setPlayback(e.target.value)} /></label>}<label><span className="studio-label">Thumbnail URL</span><input className="studio-field" type="url" value={thumbnail} onChange={e => setThumbnail(e.target.value)} /></label></fieldset>
        <label className="block"><span className="studio-label">Generation locales</span><input disabled={locked} className="studio-field" value={generationLocales} onChange={e => setGenerationLocales(e.target.value)} /></label>
      </div>}
    </div>
    <div className="assistant-editor-actions"><Button variant="studio" size="sm" disabled={locked} onClick={() => void run(async () => { await onSave({ metadata, playback_url: playback, thumbnail_url: thumbnail }); setFeedback("Draft saved."); })}><Save />Save Draft</Button><Button variant="outline" size="sm" disabled={locked} onClick={requestRegeneration}><RefreshCw />Regenerate Metadata</Button><Button variant="outline" size="sm" disabled={locked || dirty || draft.status !== "ready"} onClick={() => void run(onSubmit)}><Send />Submit for Review</Button></div>
    {dirty && <p className="text-xs text-warning">Unsaved changes</p>}{feedback && <p role="status" className="text-xs text-success">{feedback}</p>}
    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Regenerate missing metadata?</AlertDialogTitle><AlertDialogDescription>Only missing languages will be generated. Saved translations and manual edits will not be replaced. This uses AI credits and does not publish the video. To add translations, choose their locale codes in advanced details. Failed or interrupted attempts run again only after confirmation.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => void run(async () => { await onRegenerate(generationLocales.split(",").map(s => s.trim()).filter(Boolean)); setFeedback("Preparation completed. Saved translations were preserved."); })}>Confirm preparation</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
