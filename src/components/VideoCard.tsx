import { Link } from "@tanstack/react-router";
import { Play, Eye } from "lucide-react";
import type { Video } from "@/lib/data";
import { Thumbnail } from "./Thumbnail";

export function QualityBadge({ q }: { q: Video["quality"] }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${
        q === "4K" ? "bg-primary text-primary-foreground" : "bg-background text-foreground"
      }`}
    >
      {q}
    </span>
  );
}

export function VideoCard({ v, large = false }: { v: Video; large?: boolean }) {
  return (
    <Link to="/video/$id" params={{ id: v.id }} className="group block min-w-0">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-surface-2 ring-1 ring-border shadow-card transition-shadow group-hover:ring-primary/70 duration-300 group-hover:shadow-card-hover">
        <Thumbnail src={v.thumb} alt={v.title} />
        <div className="absolute inset-0 thumb-fade" />
        <div className="absolute left-1.5 top-1.5"><QualityBadge q={v.quality} /></div>
        {v.duration && <span className="absolute bottom-1.5 right-1.5 rounded bg-overlay px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
          {v.duration}
        </span>}
        <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[10px] font-semibold text-foreground">
          <Eye className="h-3 w-3" /> {v.views}
        </span>
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-crimson shadow-red">
            <Play className="h-5 w-5 fill-current translate-x-0.5" />
          </span>
        </div>
      </div>
      <div className="mt-2 space-y-0.5 px-0.5">
        <h3 className={`line-clamp-2 font-bold leading-snug group-hover:text-primary transition-colors ${large ? "text-base" : "text-[13px] sm:text-sm"}`}>
          {v.title}
        </h3>
        <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-subtle">
          <span className="text-muted-foreground font-semibold">{v.creator}</span>
          <span>·</span>
          <span className="text-primary font-semibold">{v.category}</span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">{v.uploaded}</span>
        </div>
      </div>
    </Link>
  );
}

export function VideoGrid({ videos }: { videos: Video[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-2.5 gap-y-4 sm:gap-x-3 md:grid-cols-3 md:gap-x-4 md:gap-y-6 xl:grid-cols-4 2xl:grid-cols-5">
      {videos.map((v) => <VideoCard key={v.id} v={v} />)}
    </div>
  );
}
