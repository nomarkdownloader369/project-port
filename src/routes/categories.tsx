import { createFileRoute, Link } from "@tanstack/react-router";
import { Page, SectionTitle } from "@/components/Layout";
import { meta } from "@/components/Browse";
import { CATEGORIES, VIDEOS } from "@/lib/data";

export const Route = createFileRoute("/categories")({
  head: () => ({ meta: meta("Categories — JavWave", "Browse all JAV video categories and quality filters on JavWave.") }),
  component: C,
});

function C() {
  return (
    <Page>
      <SectionTitle>Categories</SectionTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
        {CATEGORIES.map((c, i) => (
          <Link key={c} to="/category/$name" params={{ name: c }}
            className="group relative aspect-video overflow-hidden rounded-lg shadow-card ring-1 ring-border hover:ring-primary">
            <img src={VIDEOS[i]?.thumb} alt={c} loading="lazy" width={1280} height={720} className="h-full w-full object-cover opacity-70 transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 thumb-fade" />
            <div className="absolute bottom-2 left-3">
              <p className="text-base font-black md:text-lg">{c}</p>
              <p className="text-[11px] text-muted-foreground">{(i + 3) * 412} videos</p>
            </div>
          </Link>
        ))}
      </div>
    </Page>
  );
}
