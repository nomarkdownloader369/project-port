import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { VideoPlayer } from "@/components/VideoPlayer";
import { Button } from "@/components/ui/button";
import { ExternalLink, Play, ThumbsUp, Share2, Flag, Eye, Calendar, Maximize2, Minimize2, ChevronRight, Film, ListVideo, X } from "lucide-react";
import { Thumbnail } from "@/components/Thumbnail";
import { Page, SectionTitle } from "@/components/Layout";
import { VideoGrid, QualityBadge } from "@/components/VideoCard";
import { meta } from "@/components/Browse";
import { getVideo, VIDEOS } from "@/lib/data";
import { SELECT, isUuid, toCard, fetchApproved, type DbVideo } from "@/lib/videos";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export const Route = createFileRoute("/video/$id")({
  head: ({ params }) => {
    const d = getVideo(params.id);
    return { meta: [...meta(`${d?.title ?? "Watch video"} — JavWave`, "Watch this video on JavWave."), ...(d?.thumb.startsWith("https://") ? [{ property: "og:image", content: d.thumb }, { name: "twitter:image", content: d.thumb }] : [])] };
  },
  component: V,
});

function V() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [theater, setTheater] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [liked, setLiked] = useState(false);
  const [reported, setReported] = useState(false);
  const [copied, setCopied] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const real = isUuid(id);

  const q = useQuery({
    queryKey: ["video", id], enabled: real,
    queryFn: async () => {
      const { data, error } = await supabase.from("videos").select(SELECT).eq("id", id).maybeSingle();
      if (error) throw error;
      return data as unknown as DbVideo | null;
    },
  });
  const latest = useQuery({ queryKey: ["approved"], queryFn: () => fetchApproved() });

  useEffect(() => { if (real) void supabase.rpc("increment_views", { _video_id: id }); setPlaying(false); setReported(false); setLiked(false); setCopied(false); setReportOpen(false); setShowNext(false); }, [id, real]);

  if (real && q.isLoading) return <Page><div className="aspect-video animate-pulse rounded-xl bg-surface-2" /></Page>;
  const db = q.data ?? null;
  const v = real ? (db ? toCard(db) : null) : getVideo(id) ?? null;
  if (!v) return <Page><div className="py-20 text-center"><h1 className="text-2xl font-black">Video not found</h1><p className="mt-2 text-sm text-subtle">It may be pending review or removed.</p><Link to="/" className="mt-4 inline-block font-bold text-primary">Go home</Link></div></Page>;

  const related = [...(latest.data ?? []), ...VIDEOS].filter((x) => x.id !== v.id);
  const report = async () => {
    if (!user) { void navigate({ to: "/login" }); return; }
    if (!db || !reason.trim()) return;
    setReportBusy(true);
    try {
      const { error } = await supabase.from("reports").insert({ video_id: db.id, user_id: user.id, reason: reason.trim().slice(0, 500) });
      if (error) throw error;
      setReported(true); setReportOpen(false); toast.success("Report sent for review");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to send report"); }
    finally { setReportBusy(false); }
  };
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { toast.error("Unable to copy the link"); }
  };
  return <Page><div className="watch-shell">
    <nav className="watch-crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><ChevronRight className="h-3 w-3" /><Link to="/category/$name" params={{ name: v.category }}>{v.category}</Link></nav>
    <div className={`watch-layout ${showNext && !theater ? "with-next" : ""}`}>
      <div className="min-w-0">
        <div className="watch-player">{playing && db ? <VideoPlayer url={db.embed_url} thumb={v.thumb} /> : <><Thumbnail src={v.thumb} alt={v.title} loading="eager" /><div className="absolute inset-0 bg-overlay/40" /><Button variant="studio" size="icon" onClick={() => db ? setPlaying(true) : toast.info("This preview has no submitted player yet.")} className="absolute inset-0 m-auto h-16 w-16 rounded-full [&_svg]:size-7" aria-label="Play"><Play className="translate-x-0.5 fill-current" /></Button>{!db && <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded bg-overlay px-3 py-1.5 text-xs"><Film className="h-3.5 w-3.5" />Preview</span>}</>}</div>
        <h1 className="watch-heading">{v.title}</h1>
        <div className="watch-bar">
          <div className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold uppercase text-primary-foreground">{v.creator[0]}</div><div><p className="text-sm font-bold">{v.creator}</p><p className="text-xs text-subtle">Creator</p></div></div>
          <div className="watch-actions"><Button variant={liked ? "studio" : "secondary"} size="sm" aria-pressed={liked} onClick={() => setLiked(!liked)}><ThumbsUp />{liked ? "Liked" : "Like"}</Button><Button variant="secondary" size="sm" onClick={() => void share()}><Share2 />{copied ? "Copied" : "Share"}</Button>{db && <Button asChild variant="secondary" size="sm"><a href={db.embed_url} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink />Original player</a></Button>}<Button variant="secondary" size="icon" className="h-8 w-8" onClick={() => setTheater(!theater)} aria-label={theater ? "Exit theater mode" : "Theater mode"} aria-pressed={theater} title={theater ? "Exit theater mode" : "Theater mode"}>{theater ? <Minimize2 /> : <Maximize2 />}</Button><Button variant="secondary" size="icon" className="h-8 w-8" aria-label={reported ? "Reported" : "Report video"} title={reported ? "Reported" : "Report video"} disabled={reported || !db} onClick={() => { if (!user) { void navigate({ to: "/login" }); return; } setReason(""); setReportOpen(true); }}><Flag /></Button></div>
        </div>
        <section className="watch-about">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold"><span className="flex items-center gap-1.5"><Eye className="h-3.5 w-3.5" />{v.views} views</span><span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{v.uploaded}</span><QualityBadge q={v.quality} /><Link to="/category/$name" params={{ name: v.category }} className="text-primary">{v.category}</Link></div>
          <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{db?.description || "No description provided."}</p>
          {v.tags.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{v.tags.map(t => <Link key={t} to="/search" search={{ q: t }} className="rounded-full bg-surface-2 px-3 py-1 text-xs text-muted-foreground hover:text-foreground">#{t}</Link>)}</div>}
        </section>
        <div className="mt-5 flex justify-end"><Button variant={showNext ? "secondary" : "outline"} aria-expanded={showNext} aria-controls="up-next-videos" onClick={() => setShowNext(!showNext)}><ListVideo />{showNext ? "Hide up next" : "Up next"}</Button></div>
      </div>
      {showNext && <aside id="up-next-videos" className="watch-next" aria-label="Up next videos"><div className="watch-next-heading"><div><h2 className="text-base font-bold">Up next</h2><p className="mt-1 text-xs text-subtle">{related.slice(0,8).length} videos</p></div><Button variant="ghost" size="icon" aria-label="Close up next" onClick={() => setShowNext(false)}><X /></Button></div>{related.slice(0,8).map(r => <Link key={r.id} to="/video/$id" params={{ id: r.id }} className="watch-next-item group"><div className="relative aspect-video overflow-hidden rounded-md"><Thumbnail src={r.thumb} alt={r.title} />{r.duration && <span className="absolute bottom-1 right-1 rounded bg-overlay px-1 text-[10px]">{r.duration}</span>}</div><div className="min-w-0"><h3 className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary">{r.title}</h3><p className="mt-1.5 truncate text-xs text-subtle">{r.creator}</p><p className="mt-0.5 text-xs text-subtle">{r.views} views · {r.quality}</p></div></Link>)}</aside>}
    </div>
    <section className="mt-10 border-t border-border pt-7"><SectionTitle>Related videos</SectionTitle><VideoGrid videos={related.slice(0,12)} /></section>
    <Dialog open={reportOpen} onOpenChange={setReportOpen}><DialogContent><DialogHeader><DialogTitle>Report video</DialogTitle><DialogDescription>{v.title}</DialogDescription></DialogHeader><label><span className="studio-label">Reason</span><textarea className="studio-field" maxLength={500} rows={4} value={reason} onChange={e => setReason(e.target.value)} /></label><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setReportOpen(false)}>Cancel</Button><Button disabled={reportBusy || !reason.trim()} onClick={() => void report()}><Flag />{reportBusy ? "Sending…" : "Send report"}</Button></div></DialogContent></Dialog>
  </div></Page>;
}
