import { createFileRoute } from "@tanstack/react-router";
import { Browse, meta } from "@/components/Browse";
import { VIDEOS } from "@/lib/data";

export const Route = createFileRoute("/popular")({
  head: () => ({ meta: meta("Popular JAV Videos — JavWave", "Most-watched JAV videos of all time on JavWave.") }),
  component: () => <Browse title="Most Popular" videos={[...VIDEOS].reverse()} active="Popular" />,
});
