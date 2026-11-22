import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Browse, meta } from "@/components/Browse";
import { VIDEOS } from "@/lib/data";

export const Route = createFileRoute("/search")({
  validateSearch: z.object({ q: z.string().catch("") }),
  head: () => ({ meta: meta("Search — JavWave", "Search JAV videos, creators and tags on JavWave.") }),
  component: S,
});

function S() {
  const { q } = Route.useSearch();
  const t = q.toLowerCase();
  const list = t ? VIDEOS.filter((v) => (v.title + v.creator + v.tags.join(" ")).toLowerCase().includes(t)) : VIDEOS;
  return <Browse title={q ? `Results for “${q}”` : "All Videos"} videos={list} query={q} />;
}
