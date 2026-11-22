import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, Flame } from "lucide-react";
import { Page, SectionTitle, CategoryPills } from "@/components/Layout";
import { VideoGrid, QualityBadge } from "@/components/VideoCard";
import { meta } from "@/components/Browse";
import { VIDEOS } from "@/lib/data";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { fetchApproved } from "@/lib/videos";
import { Thumbnail } from "@/components/Thumbnail";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [...meta("JavWave — Premium JAV Video Tube", "Trending JAV videos in 1080p, 2K and 4K. Discover the latest uploads, top creators and categories on JavWave."), ...(VIDEOS[0]?.thumb.startsWith("https://") ? [{ property: "og:image", content: VIDEOS[0].thumb }, { name: "twitter:image", content: VIDEOS[0].thumb }] : [])] }),
  component: Index,
});

function Trending() {
  const items = VIDEOS.slice(0, 8);
  const track = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const paused = useRef(false);
  const go = (i: number) => {
    const el = track.current; const card = el?.children[i] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft - (parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0) });
  };
  useEffect(() => {
    const t = setInterval(() => { if (!paused.current) go((idx + 1) % items.length); }, 3500);
    return () => clearInterval(t);
  }, [idx, items.length]);
  const onScroll = () => {
    const el = track.current; if (!el) return;
    const kids = Array.from(el.children) as HTMLElement[];
    let best = 0, d = Infinity;
    kids.forEach((k, i) => { const x = Math.abs(k.offsetLeft - el.offsetLeft - el.scrollLeft - 12); if (x < d) { d = x; best = i; } });
    setIdx(best);
  };
  return (
    <section className="mb-7 -mx-3 md:-mx-6 overflow-hidden">
      <div className="px-3 md:px-6"><SectionTitle right={<Link to="/trending" className="text-xs font-bold text-primary">View all</Link>}>Trending Now 🔥 🥵</SectionTitle></div>
      <div ref={track} onScroll={onScroll} onPointerEnter={() => { paused.current = true; }} onPointerLeave={() => { paused.current = false; }} onTouchStart={() => { paused.current = true; }} onTouchEnd={() => { setTimeout(() => { paused.current = false; }, 4000); }} className="trending-slider no-scrollbar" role="region" aria-label="Trending videos" tabIndex={0}>
          {items.map((v, i) => (
            <Link key={v.id} to="/video/$id" params={{ id: v.id }}
              className="group trending-card transition-colors hover:border-primary">
              <div className="trending-media">
              <Thumbnail src={v.thumb} alt={v.title} loading={i < 2 ? "eager" : "lazy"} />
              <div className="absolute left-2 top-2 flex items-center gap-1.5">
                <span className="flex items-center gap-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-extrabold text-primary-foreground"><Flame className="h-3 w-3" />#{i + 1}</span>
                <QualityBadge q={v.quality} />
              </div>
              <span className="absolute bottom-2 right-2 rounded bg-overlay px-1.5 py-0.5 text-[11px] font-bold text-foreground">{v.duration}</span>
              </div>
              <div className="trending-caption">
                <h3 className="line-clamp-1">{v.title}</h3>
                <p><Eye className="h-3 w-3 shrink-0" /><span className="truncate">{v.views} views · {v.creator}</span></p>
              </div>
            </Link>
          ))}
      </div>
      <div className="trending-dots" aria-label="Choose slide">
        {items.map((v, i) => <button key={v.id} type="button" aria-label={`Slide ${i + 1}`} data-active={i === idx} onClick={() => go(i)} />)}
      </div>
    </section>
  );
}

function Index() {
  const real = useQuery({ queryKey: ["approved"], queryFn: () => fetchApproved() }).data ?? [];
  const latest = [...real, ...VIDEOS.slice(4, 16)].slice(0, Math.max(12, real.length));
  return (
    <Page>
      <div className="mb-4"><CategoryPills /></div>
      <Trending />
      <section className="mb-10">
        <SectionTitle right={<Link to="/search" search={{ q: "" }} className="text-xs font-bold text-primary">See more</Link>}>Latest Videos</SectionTitle>
        <VideoGrid videos={latest} />
      </section>
      <section>
        <SectionTitle right={<Link to="/popular" className="text-xs font-bold text-primary">View all</Link>}>Popular This Week</SectionTitle>
        <VideoGrid videos={VIDEOS.slice(12, 20)} />
      </section>
    </Page>
  );
}
