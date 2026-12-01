import { cloudFamFilesSchema, type CloudFamResult } from "./cloudfam";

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