import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Upload, LogOut, Shield, Trash2, Film, Search, Loader2, Eye, Calendar, ArrowUpRight } from "lucide-react";
import { Page } from "@/components/Layout";
import { meta } from "@/components/Browse";
import { Button } from "@/components/ui/button";
import { Thumbnail } from "@/components/Thumbnail";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { SELECT, timeAgo, fmtViews, type DbVideo } from "@/lib/videos";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/status";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: meta("My Profile — JavWave", "Manage your JavWave profile, videos and pending submissions.") }),
  component: Profile,
});

function Profile() {
  const { user, isMod, loading } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"all" | "approved" | "review" | "rejected">("all");
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const profile = useQuery({
    queryKey: ["profile", user?.id], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("username, created_at").eq("id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const vids = useQuery({
    queryKey: ["my-videos", user?.id], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("videos").select(SELECT).eq("user_id", user?.id ?? "").order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as DbVideo[];
    },
  });
  async function remove(video: DbVideo) {
    if (!window.confirm(`Delete "${video.title}"? This cannot be undone.`)) return;
    setDeleting(video.id);
    try {
      const { error } = await supabase.from("videos").delete().eq("id", video.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["my-videos"] });
      await qc.invalidateQueries({ queryKey: ["approved"] });
      toast.success("Video deleted");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to delete video"); }
    finally { setDeleting(null); }
  }
  if (loading) return <Page><div className="studio-empty" role="status"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />Loading account…</div></Page>;
  if (!user) return <Page><section className="profile-access"><div className="profile-avatar mx-auto mb-5"><Film /></div><p className="studio-eyebrow">Your account</p><h1 className="publish-title">Your profile</h1><p className="mt-3 text-sm text-muted-foreground">Log in to see your videos and submissions.</p><div className="mt-6 flex justify-center gap-3"><Button asChild variant="studio"><Link to="/login">Log in<ArrowUpRight /></Link></Button><Button asChild variant="outline"><Link to="/register">Sign up</Link></Button></div></section></Page>;

  const rows = vids.data ?? [];
  const approved = rows.filter(v => v.status === "approved").length;
  const review = rows.filter(v => v.status === "pending" || v.status === "under_review").length;
  const rejected = rows.filter(v => v.status === "rejected").length;
  const list = rows.filter(v => (tab === "all" || (tab === "review" ? v.status === "pending" || v.status === "under_review" : v.status === tab)) && v.title.toLowerCase().includes(search.trim().toLowerCase()));
  const name = profile.data?.username || user.email?.split("@")[0] || "member";
  const tabs = [{ key: "all", label: "All videos", count: rows.length }, { key: "approved", label: "Published", count: approved }, { key: "review", label: "In review", count: review }, { key: "rejected", label: "Rejected", count: rejected }] as const;

  return <Page><div className="profile-shell">
    <header className="profile-head">
      <div className="flex min-w-0 items-center gap-4"><div className="profile-avatar shrink-0">{name[0]}</div><div className="min-w-0"><p className="studio-eyebrow">My account</p><h1 className="mt-1 truncate text-2xl font-extrabold md:text-3xl">{name}</h1><p className="mt-1 break-all text-xs text-muted-foreground">{user.email}</p>{profile.data?.created_at && <p className="mt-2 flex items-center gap-1.5 text-xs text-subtle"><Calendar className="h-3 w-3 shrink-0" />Joined {new Date(profile.data.created_at).toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" })}</p>}</div></div>
      <div className="profile-account-actions">{isMod && <Button asChild variant="outline" size="sm"><Link to="/admin"><Shield />Moderation</Link></Button>}<Button variant="ghost" size="sm" onClick={async () => { const { error } = await supabase.auth.signOut(); if (error) { toast.error(error.message); return; } qc.clear(); void nav({ to: "/" }); }}><LogOut />Log out</Button></div>
    </header>
    <dl className="profile-stats" aria-label="Video statistics">{[{ label: "Submissions", value: rows.length }, { label: "Published", value: approved }, { label: "In review", value: review }, { label: "Total views", value: fmtViews(rows.reduce((n, v) => n + v.views, 0)) }].map(s => <div key={s.label}><dt>{s.label}</dt><dd>{vids.isLoading ? "—" : s.value}</dd></div>)}</dl>
    <div className="profile-library-head"><h2 className="text-xl font-bold">Video library</h2><Button asChild variant="studio" size="sm"><Link to="/upload"><Upload />Publish a video<span aria-hidden>💰</span></Link></Button></div>
    <div className="profile-toolbar"><div className="profile-tabs" role="group" aria-label="Filter submissions">{tabs.map(t => <Button key={t.key} variant="ghost" className="studio-tab" data-active={tab === t.key} aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>{t.label}<span className="text-xs text-subtle">{t.count}</span></Button>)}</div><label className="relative block min-w-0"><Search className="absolute left-3 top-3 h-4 w-4 text-subtle" /><input aria-label="Search your videos" value={search} onChange={e => setSearch(e.target.value)} className="studio-field pl-9" placeholder="Search your videos" type="search" /></label></div>
    {vids.isLoading ? <div className="studio-empty" role="status"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />Loading videos…</div> : vids.isError ? <div className="studio-empty" role="alert"><p>Unable to load your videos.</p><Button variant="outline" className="mt-4" onClick={() => void vids.refetch()}>Try again</Button></div> : list.length === 0 ? <div className="profile-empty"><Film className="mx-auto h-9 w-9 text-subtle" /><h3 className="mt-4 text-lg font-semibold">{search ? "No matching videos" : rows.length ? "No videos in this view" : "No submissions yet"}</h3>{!rows.length && <Button asChild variant="outline" className="mt-5"><Link to="/upload"><Upload />Publish your first video</Link></Button>}</div> : <ul className="profile-videos">{list.map(v => <li key={v.id} className="profile-video">
      <div className="profile-video-media group"><Thumbnail src={v.thumbnail_url ?? ""} alt={v.title} /><span className="absolute bottom-2 right-2 rounded bg-overlay px-1.5 py-0.5 text-[10px] font-bold">{v.quality}</span></div>
      <div className="min-w-0"><span className={`inline-flex rounded px-2 py-1 text-[10px] font-bold ${STATUS_TONE[v.status]}`}>{STATUS_LABEL[v.status]}</span><h3 className="mt-2 line-clamp-2 break-words text-sm font-bold md:text-base">{v.status === "approved" ? <Link to="/video/$id" params={{ id: v.id }} className="hover:text-primary">{v.title}</Link> : v.title}</h3><p className="mt-2 text-xs text-subtle">{v.category} · {timeAgo(v.created_at)}</p>{v.status === "approved" && <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Eye className="h-3 w-3" />{fmtViews(v.views)} views</p>}{v.status === "rejected" && v.rejection_reason && <p className="mt-2 break-words text-xs text-destructive">{v.rejection_reason}</p>}</div>
      <Button variant="ghost" size="icon" className="text-subtle hover:text-destructive" title="Delete video" aria-label={`Delete ${v.title}`} disabled={deleting !== null} onClick={() => void remove(v)}>{deleting === v.id ? <Loader2 className="animate-spin" /> : <Trash2 />}</Button>
    </li>)}</ul>}
  </div></Page>;
}
