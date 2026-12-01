import { z } from "zod";

// GET /api/v3/files, https://cloudfam.io/developers.php (v3, not file/info).
export const cloudFamPageInput = z.object({ page: z.number().int().min(1).max(1_000_000), limit: z.number().int().min(1).max(50) });
export const cloudFamFilesSchema = z.object({
  success: z.literal(true),
  data: z.array(z.object({
    id: z.number().int(), original_filename: z.string(), file_size_bytes: z.number().nonnegative(),
    download_count: z.number().nonnegative(), short_url_id: z.string().nullable(),
    download_url: z.string().nullable(), status: z.string(), uploaded_at: z.string(),
  })),
  pagination: z.object({ total: z.number().int().nonnegative(), page: z.number().int().positive(), limit: z.number().int().positive(), total_pages: z.number().int().nonnegative() }),
});
export type CloudFamFiles = z.infer<typeof cloudFamFilesSchema>;
export type CloudFamResult = { ok: true; files: CloudFamFiles } | { ok: false; error: string };