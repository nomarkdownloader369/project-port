import { z } from "zod";
import { parseEmbed } from "./embed";
import { CATEGORIES } from "./taxonomy";

export const localeSchema = z.string().max(35).regex(/^[a-z]{2,3}(?:-[A-Z][a-z]{3})?(?:-(?:[A-Z]{2}|[0-9]{3}))?$/);
export const languageSchema = z.object({
  locale: localeSchema, title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(3000), category_id: z.enum(CATEGORIES).nullable(),
  category_label: z.string().max(100), tags: z.array(z.string().trim().min(1).max(60)).max(15),
  status: z.enum(["generated", "edited"]),
}).strict();
export const metadataSchema = z.array(languageSchema).max(20).superRefine((entries, ctx) => {
  if (new Set(entries.map(e => e.locale)).size !== entries.length) ctx.addIssue({ code: "custom", message: "Each locale must be unique." });
});
export type LanguageMetadata = z.infer<typeof languageSchema>;
export const optionalUrl = z.string().max(2048).refine(s => !s || (!s.trim().startsWith("<") && !!parseEmbed(s).url), "Use a public HTTPS URL, not embed HTML.");
export const saveDraftSchema = z.object({ id: z.string().uuid(), version: z.number().int().positive(), metadata: metadataSchema,
  playback_url: optionalUrl, thumbnail_url: optionalUrl }).strict();
export const prepareInputSchema = z.object({ fileId: z.number().int().positive(), page: z.number().int().positive().max(1_000_000),
  locales: z.array(localeSchema).min(1).max(10).default(["en", "ar"]), confirmed: z.boolean().default(false) }).strict();
export const draftSchema = z.object({ id: z.string().uuid(), cloudfam_file_id: z.number().int().positive(), cloudfam_file_code: z.string().nullable(),
  original_filename: z.string(), metadata: metadataSchema, primary_language: z.literal("en"), thumbnail_url: z.string().nullable(),
  playback_url: z.string().nullable(), verified_quality: z.enum(["1080p", "2K", "4K"]).nullable(), video_id: z.string().uuid().nullable(),
  prepared_by: z.string().uuid(), status: z.enum(["processing", "ready", "error", "submitted"]), error: z.string().nullable(),
  created_at: z.string(), updated_at: z.string(), version: z.number().int().positive(), attempt_token: z.string().uuid().nullable(), last_attempt_at: z.string().nullable(),
  source_metadata: z.object({ id: z.number(), original_filename: z.string(), file_size_bytes: z.number(), uploaded_at: z.string(), status: z.string(), page: z.number().int().positive().default(1) }),
});
export type PreparationDraft = z.infer<typeof draftSchema>;
export function mergeMissing(existing: LanguageMetadata[], incoming: LanguageMetadata[]) {
  return metadataSchema.parse([...existing, ...incoming.filter(e => !existing.some(old => old.locale === e.locale))]);
}
export function validateSubmission(draft: Pick<PreparationDraft, "metadata" | "playback_url">) {
  const en = draft.metadata.find(e => e.locale === "en");
  if (!en?.category_id) throw new Error("Complete English metadata and choose its category first.");
  if (!draft.playback_url || !optionalUrl.safeParse(draft.playback_url).success) throw new Error("Add a public HTTPS playback URL before submitting.");
  return en;
}
export async function runSequential<T>(items: T[], work: (item: T) => Promise<{ stopBatch?: boolean }>, progress: (index: number) => void) {
  if (items.length > 10) throw new Error("Select at most 10 files per batch.");
  for (const [index, item] of items.entries()) { progress(index); const result = await work(item); if (result.stopBatch) break; }
}