/** Accept a URL or one iframe, retaining only its HTTPS source, never executable markup. */
export function parseEmbed(input: string): { url: string; error: string } {
  const raw = input.trim();
  if (!raw) return { url: "", error: "Add an iframe embed code or an HTTPS player URL." };
  let source = raw;
  if (raw.startsWith("<")) {
    if (/<\s*(script|object|embed)\b/i.test(raw)) return { url: "", error: "Only iframe embed codes are supported. Remove scripts and other tags." };
    const frames = raw.match(/<iframe\b[^>]*>[\s\S]*?<\/iframe\s*>/gi);
    if (frames?.length !== 1 || raw.replace(frames[0] ?? "", "").trim()) return { url: "", error: "Paste a single complete iframe embed code." };
    const match = frames[0]?.match(/\bsrc\s*=\s*(["'])(.*?)\1/i);
    if (!match?.[2]) return { url: "", error: "The iframe needs a quoted src URL." };
    source = match[2].replace(/&amp;/g, "&").replace(/&#38;/g, "&");
  }
  try {
    const url = new URL(source);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || !host.includes(".") || host === "localhost" || host.endsWith(".local") || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.includes(":")) throw new Error();
    return { url: url.href, error: "" };
  } catch {
    return { url: "", error: "Use a public HTTPS video player URL, without credentials." };
  }
}