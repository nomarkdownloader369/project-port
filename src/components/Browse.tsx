import { useState } from "react";
import { Page, SectionTitle, CategoryPills } from "./Layout";
import { VideoGrid } from "./VideoCard";
import type { Video } from "@/lib/data";
import { useQuery } from "@tanstack/react-query";
import { fetchApproved } from "@/lib/videos";

const QS = ["All", "1080p", "2K", "4K"] as const;

export function Browse({ title, videos, active, query }: { title: string; videos: Video[]; active?: string | undefined; query?: string }) {
  const [q, setQ] = useState<(typeof QS)[number]>("All");
  const real = useQuery({ queryKey: ["approved"], queryFn: () => fetchApproved(60) }).data ?? [];
  const match = (v: Video) => !active || active === "Trending" || active === "Popular" || active === "New" || v.category === active || v.quality === active || v.tags.includes(active);
  const t = query?.toLowerCase() ?? "";
  const all = [...real.filter(match).filter((v) => !t || (v.title + v.creator + v.tags.join(" ")).toLowerCase().includes(t)), ...videos];
  const list = q === "All" ? all : all.filter((v) => v.quality === q);
  return (
    <Page>
      <div className="mb-5"><CategoryPills active={active} /></div>
      <SectionTitle
        right={
          <div className="flex rounded-full border border-border bg-surface p-0.5">
            {QS.map((x) => (
              <button key={x} onClick={() => setQ(x)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${q === x ? "bg-primary" : "text-subtle hover:text-foreground"}`}>
                {x}
              </button>
            ))}
          </div>
        }
      >
        {title}
      </SectionTitle>
      {list.length ? <VideoGrid videos={list} /> : <p className="py-16 text-center text-subtle">No videos match this filter.</p>}
    </Page>
  );
}

export const meta = (title: string, description: string) => [
  { title },
  { name: "description", content: description },
  { property: "og:title", content: title },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { name: "twitter:card", content: "summary_large_image" },
];
