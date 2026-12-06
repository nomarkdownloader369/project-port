import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { draftSchema, prepareInputSchema, saveDraftSchema, validateSubmission } from "./preparation";

async function administrator(db: SupabaseClient<Database>, userId: string) {
  setResponseHeader("Cache-Control", "no-store");
  const { data, error } = await db.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || data !== true) throw new Error("Only an authenticated administrator can access preparation drafts.");
}
async function action(db: SupabaseClient<Database>, name: string, payload: Json) {
  const { data, error } = await db.rpc("manage_video_preparation", { _action: name, _payload: payload });
  if (error) {
    if (error.code === "54000") throw new Error("Preparation limit reached. Wait one minute before retrying.");
    if (error.code === "55000") throw new Error("A preparation is already running. Do not retry until it finishes.");
    throw new Error("Draft action failed. Reload saved drafts before retrying; submitted drafts cannot be edited.");
  }
  return draftSchema.parse(data);
}
export const listPreparationDrafts = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ page: z.number().int().min(1).max(100000).default(1) }).parse(input))
  .handler(async ({ data, context }) => {
    await administrator(context.supabase, context.userId);
    const { data: rows, error, count } = await context.supabase.from("video_preparation_drafts").select("*", { count: "exact" }).order("created_at", { ascending: false }).range((data.page - 1) * 20, data.page * 20 - 1);
    if (error) throw new Error("Unable to load saved drafts.");
    return { drafts: z.array(draftSchema).parse(rows), total: count ?? 0 };
  });
export const prepareCloudFamFile = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => prepareInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    await administrator(context.supabase, context.userId);
    const { readCloudFamFiles, readCloudFamPlayback } = await import("./cloudfam.server");
    // The page is only a lookup hint; all metadata is re-fetched on the server.
    const files = await readCloudFamFiles(data.page, 20);
    if (!files.ok) return { ok: false as const, error: files.error, stopBatch: false };
    const file = files.files.data.find(f => f.id === data.fileId);
    if (!file) return { ok: false as const, error: "This file is no longer on the selected CloudFam page. Reload files.", stopBatch: false };
    const locales = [...new Set(["en", "ar", ...data.locales])];
    const { data: existing, error } = await context.supabase.from("video_preparation_drafts").select("*").eq("cloudfam_file_id", file.id).maybeSingle();
    if (error) throw new Error("Unable to check existing draft.");
    if (existing) {
      const draft = draftSchema.parse(existing);
      if (draft.video_id || !data.confirmed || locales.every(locale => draft.metadata.some(l => l.locale === locale))) return { ok: true as const, draft, existing: true };
    }
    const { data: claim, error: claimError } = await context.supabase.rpc("claim_video_preparation", { _payload: { file_id: file.id, file_code: file.short_url_id, filename: file.original_filename,
      source: { id: file.id, original_filename: file.original_filename, file_size_bytes: file.file_size_bytes, uploaded_at: file.uploaded_at, status: file.status, page: data.page }, confirmed: data.confirmed } });
    if (claimError) throw new Error(claimError.code === "54000" ? "Preparation limit reached. Wait one minute." : "A preparation may already be running. Reload drafts before retrying.");
    const claimed = z.object({ claimed: z.boolean(), draft: draftSchema }).parse(claim);
    const draft = claimed.draft;
    if (!claimed.claimed) return { ok: true as const, draft, existing: true };
    if (draft.video_id || draft.status !== "processing" || !draft.attempt_token) return { ok: true as const, draft, existing: true };
    const missing = locales.filter(locale => !draft.metadata.some(l => l.locale === locale));
    const { generatePreparationMetadata, preparationFailure } = await import("./ai-gateway.server");
    try {
      const metadata = await generatePreparationMetadata(file, missing);
      let saved = await action(context.supabase, "finish", { id: draft.id, token: draft.attempt_token, metadata });
      // Optional discovery cannot discard successful AI metadata or replace admin URLs.
      if (!saved.playback_url) {
        try {
          const playback = await readCloudFamPlayback(file);
          if (playback) saved = await action(context.supabase, "save", { id: saved.id, version: saved.version, metadata: saved.metadata, playback_url: playback, thumbnail_url: saved.thumbnail_url ?? "" });
        } catch { /* Metadata remains durably saved if optional player discovery fails. */ }
      }
      return { ok: true as const, draft: saved, existing: false };
    } catch (error) {
      const failure = preparationFailure(error);
      try { await action(context.supabase, "fail", { id: draft.id, token: draft.attempt_token, error: failure.message }); } catch { /* The durable claim remains visible; never replay inference. */ }
      return { ok: false as const, error: failure.message, stopBatch: failure.stopBatch };
    }
  });
export const savePreparationDraft = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => saveDraftSchema.parse(input))
  .handler(async ({ data, context }) => { await administrator(context.supabase, context.userId); return action(context.supabase, "save", data); });
export const submitPreparationDraft = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), version: z.number().int().positive() }).strict().parse(input))
  .handler(async ({ data, context }) => {
    await administrator(context.supabase, context.userId);
    const { data: row, error } = await context.supabase.from("video_preparation_drafts").select("*").eq("id", data.id).single();
    if (error) throw new Error("Draft not found.");
    const draft = draftSchema.parse(row);
    if (!draft.video_id) validateSubmission(draft);
    return action(context.supabase, "submit", data);
  });