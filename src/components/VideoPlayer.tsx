import { parseEmbed } from "@/lib/embed";

export function VideoPlayer({ url, thumb = "" }: { url: string; thumb?: string }) {
  const parsed = parseEmbed(url);
  if (!parsed.url) return <div role="alert" className="flex h-full items-center justify-center p-5 text-sm text-muted-foreground">{parsed.error}</div>;
  if (/\.(mp4|webm)(\?|$)/i.test(parsed.url)) return <video src={parsed.url} poster={thumb} controls playsInline className="h-full w-full bg-background" />;
  // Host players can reject any sandbox. Keep the third-party document isolated
  // by its origin and never render user HTML or inherit supplied permissions.
  return <iframe src={parsed.url} title="Video player" className="h-full w-full border-0" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
}