import { createFileRoute } from "@tanstack/react-router";
import { Browse, meta } from "@/components/Browse";
import { VIDEOS } from "@/lib/data";

export const Route = createFileRoute("/trending")({
  head: () => ({ meta: meta("Trending JAV Videos — JavWave", "The hottest JAV videos trending right now on JavWave.") }),
  component: () => <Browse title="Trending Now 🔥" videos={VIDEOS} active="Trending" />,
});
