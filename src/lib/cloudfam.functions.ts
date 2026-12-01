import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { setResponseHeader } from "@tanstack/react-start/server";
import { cloudFamPageInput, type CloudFamResult } from "./cloudfam";

export const listCloudFamFiles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => cloudFamPageInput.parse(input))
  .handler(async ({ data, context }): Promise<CloudFamResult> => {
    setResponseHeader("Cache-Control", "no-store");
    const { data: admin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || admin !== true) return { ok: false, error: "Only an authenticated administrator can access CloudFam." };
    const { readCloudFamFiles } = await import("./cloudfam.server");
    return readCloudFamFiles(data.page, data.limit);
  });

export const testCloudFamConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean; message: string }> => {
    setResponseHeader("Cache-Control", "no-store");
    const { data: admin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || admin !== true) return { ok: false, message: "Only an authenticated administrator can access CloudFam." };
    const { readCloudFamFiles } = await import("./cloudfam.server");
    const result = await readCloudFamFiles(1, 1);
    return result.ok ? { ok: true, message: "CloudFam connection verified. Read-only file access is available." } : { ok: false, message: result.error };
  });