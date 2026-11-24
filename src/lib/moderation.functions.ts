import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AnalysisSignal = { label: string; level: "ok" | "warn" | "risk"; detail: string };
export type VideoAnalysis = {
  video_id: string; summary: string; recommendation: "approve" | "review" | "reject";
  risk_level: "low" | "medium" | "high"; signals: AnalysisSignal[]; model: string; created_at: string;
};

const MODEL = "openai/gpt-6-astra";

const schema = z.object({
  summary: z.string(),
  recommendation: z.enum(["approve", "review", "reject"]),
  risk_level: z.enum(["low", "medium", "high"]),
  signals: z.array(z.object({ label: z.string(), level: z.enum(["ok", "warn", "risk"]), detail: z.string() })),
});

async function isModerator(supabase: any, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  return !!data?.some((r: { role: string }) => r.role === "admin" || r.role === "moderator");
}

export const analyzeVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ videoId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (!(await isModerator(supabase, userId))) throw new Error("Only moderators can analyze videos.");
    const { data: v, error } = await supabase.from("videos")
      .select("id,title,description,category,tags,quality,embed_url,thumbnail_url,created_at").eq("id", data.videoId).single();
    if (error || !v) throw new Error("Video not found.");
    const apiKey = process.env['LOVABLE_API_KEY'];
    if (!apiKey) throw new Error("AI is not configured.");

    const { streamText, Output, NoObjectGeneratedError } = await import("ai");
    const { createGatewayProvider } = await import("./ai-gateway.server");
    const provider = createGatewayProvider(apiKey);
    let host = "unknown";
    try { host = new URL(v.embed_url).hostname; } catch { /* keep */ }

    const result = streamText({
      model: provider.responses(MODEL),
      instructions: "You assist human moderators of an adult video sharing site that only accepts externally hosted embeds. You cannot watch the video; judge only the submitted metadata. Flag: signs of minors or non-consent, illegal content, spam/scam or misleading titles, suspicious or unknown player hosts, mismatched category/tags, missing or low-quality metadata. Write the summary in Arabic (2-3 sentences). Give 3-6 signals with short Arabic labels and details. Be factual; the human makes the final decision.",
      prompt: JSON.stringify({ title: v.title, description: v.description, category: v.category, tags: v.tags, quality: v.quality, player_host: host, has_thumbnail: !!v.thumbnail_url }),
      output: Output.object({ schema }),
      providerOptions: { openai: { forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", store: false, include: ["reasoning.encrypted_content"] } },
    });

    let out: z.infer<typeof schema>;
    try { out = await result.output; }
    catch (e) {
      if (NoObjectGeneratedError.isInstance(e) && e.text) {
        try { out = schema.parse(JSON.parse(e.text)); } catch { throw new Error("The AI returned an unreadable analysis. Try again."); }
      } else {
        const status = (e as { statusCode?: number })?.statusCode;
        if (status === 429) throw new Error("AI is busy right now. Please wait a moment and try again.");
        if (status === 402) throw new Error("AI credits are exhausted. Add credits to continue analyzing.");
        throw new Error(e instanceof Error ? e.message : "Analysis failed.");
      }
    }
    const row = { video_id: v.id, summary: out.summary.slice(0, 2000), recommendation: out.recommendation, risk_level: out.risk_level, signals: out.signals.slice(0, 8), model: MODEL, analyzed_by: userId, created_at: new Date().toISOString() };
    const { error: saveErr } = await supabase.from("video_analyses").upsert(row);
    if (saveErr) throw new Error(saveErr.message);
    return row as unknown as VideoAnalysis;
  });

export const claimAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const owner = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
    if (!owner) throw new Error("No administrator email has been configured.");
    const { data: { user } } = await context.supabase.auth.getUser();
    if (!user?.email) throw new Error("Sign in first.");
    if (user.email.toLowerCase() !== owner) throw new Error("This account's email does not match the configured administrator email.");
    if (!user.email_confirmed_at) throw new Error("Confirm your email address first, then try again.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin.from("user_roles").select("id").eq("user_id", user.id).eq("role", "admin");
    if (!existing?.length) {
      const { error } = await supabaseAdmin.from("user_roles").insert({ user_id: user.id, role: "admin" });
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const approveVideoIdsSchema = z.object({ videoIds: z.array(z.string().uuid()).min(1).max(100) });

export const approveVideos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => approveVideoIdsSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleErr } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleErr || isAdmin !== true) throw new Error("Only an administrator can approve and publish videos.");
    const { data: count, error } = await context.supabase.rpc("approve_videos", { _video_ids: data.videoIds });
    if (error) throw new Error("Approval failed. Please try again.");
    return { approved: count ?? 0 };
  });
