import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, ArrowRight, ArrowUpRight, Check, CheckCircle2, Eye, Loader2, ShieldCheck } from "lucide-react";
import { Thumbnail } from "@/components/Thumbnail";
import { Page } from "@/components/Layout";
import { meta } from "@/components/Browse";
import { Notice } from "@/components/Form";
import { Button } from "@/components/ui/button";
import { VideoPlayer } from "@/components/VideoPlayer";
import { CATEGORIES, type Quality } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { parseEmbed } from "@/lib/embed";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/upload")({
  head: () => ({ meta: meta("Publish a video — JavWave", "Submit your video using an iframe embed code, preview it and send it for moderation on JavWave.") }),
  component: Publish,
});

const STEPS = [
  { title: "Details", hint: "Name and describe your video" },
  { title: "Player", hint: "Paste the embed code from your host" },
  { title: "Cover", hint: "Thumbnail, category and quality" },
  { title: "Review", hint: "Check everything and submit" },
];

function Publish() {
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [embed, setEmbed] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0] ?? "Japanese");
  const [quality, setQuality] = useState<Quality>("1080p");
  const [tags, setTags] = useState("");
  const [preview, setPreview] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [thumbError, setThumbError] = useState(false);
  const parsed = parseEmbed(embed);
  const thumbnailValid = /^https:\/\/[^\s]+$/i.test(thumbnail);
  const tagList = tags.split(",").map(t => t.trim()).filter(Boolean).slice(0, 15);

  function stepError(i: number): string {
    if (i === 0 && title.trim().length < 3) return "Add a title with at least 3 characters.";
    if (i === 1 && !parsed.url) return parsed.error;
    if (i === 2 && thumbnail && !thumbnailValid) return "Thumbnail must be an HTTPS image URL.";
    return "";
  }
  function go(target: number) {
    for (let i = 0; i < Math.min(target, STEPS.length - 1); i++) {
      const e = stepError(i);
      if (e && target > step) { setStep(i); setErr(e); return; }
    }
    setErr(""); setStep(target); window.scrollTo?.({ top: 0, behavior: "smooth" });
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < STEPS.length - 1) return go(step + 1);
    if (!user) return setErr("Log in before submitting your video.");
    for (let i = 0; i < 3; i++) { const e = stepError(i); if (e) { setStep(i); return setErr(e); } }
    setBusy(true); setErr("");
    try {
      const { error } = await supabase.from("videos").insert({ user_id: user.id, title: title.trim(), description: description.trim(), embed_url: parsed.url!, category, quality, tags: tagList, thumbnail_url: thumbnail.trim() || null });
      if (error) throw new Error(error.message);
      await qc.invalidateQueries({ queryKey: ["my-videos"] });
      setDone(true);
    } catch (error) { setErr(error instanceof Error ? error.message : "Submission failed. Please try again."); }
    finally { setBusy(false); }
  }
  function reset() { setDone(false); setStep(0); setTitle(""); setDescription(""); setEmbed(""); setThumbnail(""); setTags(""); setPreview(false); setThumbError(false); }
  const last = step === STEPS.length - 1;
  const cover = thumbnailValid && !thumbError ? <img src={thumbnail} alt="Video cover preview" onError={() => setThumbError(true)} /> : <Thumbnail src="" alt="Video cover preview" />;

  return <Page><div className="wiz-shell">
    <header className="wiz-head">
      <div className="min-w-0"><p className="studio-eyebrow">Creator studio</p><h1 className="publish-title">Publish a video</h1></div>
      <Button asChild variant="outline" size="sm"><Link to="/profile"><ArrowLeft />My videos</Link></Button>
    </header>

    {done ? <div className="wiz-card wiz-done"><CheckCircle2 className="mx-auto mb-5 h-12 w-12 text-success" /><h2 className="text-2xl font-bold">Submitted for review</h2><p className="mt-3 break-words text-sm text-muted-foreground">{title}</p><p className="mt-2 text-xs text-subtle">A moderator will check it before it goes live.</p><div className="mt-7 flex flex-wrap justify-center gap-3"><Button asChild variant="studio"><Link to="/profile">My submissions<ArrowUpRight /></Link></Button><Button variant="outline" onClick={reset}>Publish another</Button></div></div> : <>
      <ol className="wiz-steps" aria-label="Progress">
        {STEPS.map((s, i) => <li key={s.title}><button type="button" className="wiz-step" data-state={i < step ? "done" : i === step ? "current" : "todo"} aria-current={i === step ? "step" : undefined} onClick={() => i <= step && go(i)} disabled={i > step}>
          <span className="wiz-dot">{i < step ? <Check /> : i + 1}</span><span className="wiz-step-label">{s.title}</span>
        </button></li>)}
      </ol>
      <div className="wiz-bar"><span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>

      <form onSubmit={submit} noValidate className="wiz-card">
        <div className="wiz-card-head"><p className="wiz-count">Step {step + 1} of {STEPS.length}</p><h2>{STEPS[step]?.title}</h2><p>{STEPS[step]?.hint}</p></div>

        {step === 0 && <div className="space-y-5">
          <label className="block"><span className="studio-label">Title <span className="field-note">{title.length}/150</span></span><input autoFocus name="title" value={title} onChange={e => setTitle(e.target.value)} maxLength={150} placeholder="Give your video a clear title" className="studio-field" /></label>
          <label className="block"><span className="studio-label">Description <span className="field-note">Optional</span></span><textarea name="description" value={description} onChange={e => setDescription(e.target.value)} rows={5} maxLength={3000} placeholder="Tell viewers what this video is about…" className="studio-field" /></label>
        </div>}

        {step === 1 && <div>
          <label className="block"><span className="studio-label">Embed code <span className="field-note">Required</span></span><textarea name="embed" value={embed} onChange={e => { setEmbed(e.target.value); setPreview(false); }} rows={4} spellCheck={false} placeholder={'<iframe src="https://your-video-host.com/embed/…"></iframe>'} className="studio-field font-mono text-xs" aria-invalid={!!embed && !!parsed.error} /></label>
          {embed ? <div className="embed-box flex flex-wrap items-center justify-between gap-3"><p role="status" className={`flex items-center gap-2 text-xs font-medium ${parsed.error ? "text-destructive" : "text-success"}`}>{parsed.error ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}{parsed.error || "Player source verified"}</p>{parsed.url && <Button type="button" variant="secondary" size="sm" onClick={() => setPreview(!preview)}><Eye />{preview ? "Hide preview" : "Preview player"}</Button>}</div> : <p className="mt-2 text-xs text-subtle">On your video host, open "Share → Embed" and copy the iframe code.</p>}
          {preview && parsed.url && <div className="mt-4 aspect-video overflow-hidden rounded-lg bg-background"><VideoPlayer url={parsed.url} /></div>}
        </div>}

        {step === 2 && <div className="wiz-cover">
          <div className="space-y-5 min-w-0">
            <label className="block"><span className="studio-label">Thumbnail URL <span className="field-note">Optional</span></span><input name="thumbnail" value={thumbnail} onChange={e => { setThumbnail(e.target.value); setThumbError(false); }} placeholder="https://…/cover.jpg" type="url" className="studio-field" /></label>
            <label className="block"><span className="studio-label">Category</span><select name="category" value={category} onChange={e => setCategory(e.target.value)} className="studio-field">{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
            <fieldset><legend className="studio-label">Quality</legend><div className="segmented">{(["1080p", "2K", "4K"] as const).map(q => <Button variant="ghost" type="button" key={q} aria-pressed={q === quality} onClick={() => setQuality(q)}>{q}</Button>)}</div></fieldset>
            <label className="block"><span className="studio-label">Tags <span className="field-note">Separate with commas</span></span><input name="tags" value={tags} onChange={e => setTags(e.target.value)} placeholder="e.g. drama, tokyo, night" className="studio-field" /></label>
          </div>
          <div className="studio-preview">{cover}<span className="absolute bottom-2 right-2 rounded bg-overlay px-2 py-1 text-xs font-bold">{quality}</span></div>
        </div>}

        {step === 3 && <div className="wiz-review">
          <div className="studio-preview">{cover}<span className="absolute bottom-2 right-2 rounded bg-overlay px-2 py-1 text-xs font-bold">{quality}</span></div>
          <dl className="wiz-summary">
            <div><dt>Title</dt><dd className="break-words">{title.trim()}</dd><button type="button" onClick={() => go(0)}>Edit</button></div>
            <div><dt>Player</dt><dd className="truncate">{parsed.url ? new URL(parsed.url).hostname : "—"}</dd><button type="button" onClick={() => go(1)}>Edit</button></div>
            <div><dt>Category</dt><dd>{category} · {quality}</dd><button type="button" onClick={() => go(2)}>Edit</button></div>
            {tagList.length > 0 && <div><dt>Tags</dt><dd className="truncate">{tagList.join(", ")}</dd><button type="button" onClick={() => go(2)}>Edit</button></div>}
          </dl>
          <p className="flex items-center gap-2 text-xs text-subtle"><ShieldCheck className="h-4 w-4 text-success" />A moderator reviews every video before it goes live.</p>
        </div>}

        {err && <div className="mt-5"><Notice kind="error">{err}</Notice></div>}

        <div className="wiz-actions">
          {step > 0 ? <Button type="button" variant="ghost" onClick={() => go(step - 1)}><ArrowLeft />Back</Button> : <span />}
          {!last ? <Button type="submit" variant="studio">Continue<ArrowRight /></Button>
            : loading ? <Button disabled><Loader2 className="animate-spin" />Loading account</Button>
            : user ? <Button type="submit" variant="studio" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <ArrowUpRight />}{busy ? "Submitting…" : "Submit for review"}</Button>
            : <Button asChild variant="studio"><Link to="/login">Log in to publish<ArrowUpRight /></Link></Button>}
        </div>
      </form>
    </>}
  </div></Page>;
}
