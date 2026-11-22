import { createFileRoute } from "@tanstack/react-router";
import { Browse, meta } from "@/components/Browse";
import { VIDEOS } from "@/lib/data";

export const Route = createFileRoute("/category/$name")({
  head: ({ params }) => ({ meta: meta(`${params.name} Videos — JavWave`, `Browse ${params.name} videos on JavWave.`) }),
  component: Cat,
});

function Cat() {
  const { name } = Route.useParams();
  const list = VIDEOS.filter((v) => v.category === name || v.quality === name || v.tags.includes(name));
  return <Browse title={name} videos={list.length ? list : VIDEOS} active={name} />;
}
