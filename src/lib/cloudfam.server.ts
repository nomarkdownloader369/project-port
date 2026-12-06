import { cloudFamFilesSchema, type CloudFamResult } from "./cloudfam";
import { z } from "zod";
import { parseEmbed } from "./embed";

const BASE_URL = "https://cloudfam.io/api/v3/";

// Deliberately no arbitrary path/method options: this client can only read files.
export async function readCloudFamFiles(page: number, limit: number): Promise<CloudFamResult> {
  const key = process.env['CLOUDFAM_API_KEY'];
  if (!key) return { ok: false, error: "CloudFam API key is not configured." };
  const url = new URL("files", BASE_URL);
  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("status", "all");
  try {
    const response = await fetch(url, {
      method: "GET", headers: { "X-API-Key": key, Accept: "application/json" },
      redirect: "manual", signal: AbortSignal.timeout(15_000), cache: "no-store",
    });
    if (response.status === 401 || response.status === 403) return { ok: false, error: "CloudFam rejected the API key or its permissions. Check your CloudFam API settings." };
    if (response.status === 429) return { ok: false, error: "CloudFam rate limit reached. Wait and try again." };
    if (!response.ok) return { ok: false, error: "CloudFam is unavailable. Please try again later." };
    const payload: unknown = await response.json();
    // Do not forward provider messages, arbitrary fields, URLs or error bodies.
    const parsed = cloudFamFilesSchema.safeParse(payload);
    if (!parsed.success) {
      if (payload && typeof payload === "object" && "success" in payload && payload.success === false)
        return { ok: false, error: "CloudFam could not list files. Check your API key and account permissions." };
      return { ok: false, error: "CloudFam returned an unexpected file-list response." };
    }
    const redact = (text: string) => text.split(key).join("[redacted]");
    const files = { ...parsed.data, data: parsed.data.data.map(file => ({
      ...file, original_filename: redact(file.original_filename), short_url_id: file.short_url_id === null ? null : redact(file.short_url_id),
      status: redact(file.status), uploaded_at: redact(file.uploaded_at), download_url: null,
    })) };
    return { ok: true, files };
  } catch {
    // Network exceptions can contain headers; never log or forward them.
    return { ok: false, error: "CloudFam could not be reached or timed out. Please try again." };
  }
}

/** Verify the listing code against file/info before asking for an official player.
 * No guessed URL, arbitrary endpoint, media fetch, or pasted embed code is returned.
 */
export async function readCloudFamPlayback(file: { short_url_id: string | null; original_filename: string }): Promise<string | null> {
  const key = process.env['CLOUDFAM_API_KEY'];
  const code = file.short_url_id;
  if (!key || !code || !/^[a-zA-Z0-9_-]{1,128}$/.test(code)) return null;
  async function read(path: "file/info" | "video/info") {
    const url = new URL(path, BASE_URL);
    url.searchParams.set("file_code", code ?? "");
    const response = await fetch(url, { method: "GET", headers: { "X-API-Key": key ?? "", Accept: "application/json" }, redirect: "manual", signal: AbortSignal.timeout(15_000), cache: "no-store" });
    if (!response.ok) return null;
    return response.json() as Promise<unknown>;
  }
  try {
    const alive = z.object({ status: z.literal(200), result: z.array(z.object({ filecode: z.string(), name: z.string(), status: z.number(), is_alive: z.boolean() })) }).safeParse(await read("file/info"));
    if (!alive.success || !alive.data.result.some(f => f.filecode === code && f.name === file.original_filename && f.status === 200 && f.is_alive)) return null;
    const video = z.object({ success: z.literal(true), data: z.object({ filecode: z.string(), filename: z.string(), stream_url: z.string().max(2048) }) }).safeParse(await read("video/info"));
    if (!video.success || video.data.data.filecode !== code || video.data.data.filename !== file.original_filename) return null;
    const raw = video.data.data.stream_url;
    if (raw.includes(key) || raw.trim().startsWith("<")) return null;
    const parsed = parseEmbed(raw);
    if (!parsed.url) return null;
    const url = new URL(parsed.url);
    // Official CloudFam player only; reject signed/credential-bearing URLs.
    if (url.hostname !== "cloudfam.io" || url.port || [...url.searchParams.keys()].some(k => /key|token|auth|secret|signature/i.test(k))) return null;
    return parsed.url;
  } catch { return null; }
}