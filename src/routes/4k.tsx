import { createFileRoute } from "@tanstack/react-router";
import { Browse, meta } from "@/components/Browse";
import { VIDEOS } from "@/lib/data";

export const Route = createFileRoute("/4k")({
  head: () => ({ meta: meta("4K JAV Videos — JavWave", "Ultra HD 4K JAV videos on JavWave.") }),
  component: () => <Browse title="4K Ultra HD" videos={VIDEOS.filter((v) => v.quality === "4K")} active="4K" />,
});
