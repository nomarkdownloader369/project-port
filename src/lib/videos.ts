import { supabase } from "@/integrations/supabase/client";
import type { Video, Quality } from "./data";
import t1AssetSrc from "@/assets/thumb1.jpg"; const t1Asset = { url: t1AssetSrc };
const t1 = t1Asset.url;

export type DbVideo = {
  id: string; user_id: string; embed_url: string; title: string; description: string;
  category: string; tags: string[]; quality: Quality; thumbnail_url: string | null;
  status: "pending" | "under_review" | "approved" | "rejected"; rejection_reason: string | null;
  views: number; created_at: string; profiles?: { username: string } | null;
};

export const SELECT = "*, profiles(username)";

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [[31536000, "year"], [2592000, "month"], [604800, "week"], [86400, "day"], [3600, "hour"], [60, "minute"]];
  for (const [n, u] of units) if (s >= n) { const v = Math.floor(s / n); return `${v} ${u}${v > 1 ? "s" : ""} ago`; }
  return "just now";
}

export function fmtViews(n: number) {
  return n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n);
}

export function toCard(v: DbVideo): Video {
  return {
    id: v.id, title: v.title, thumb: v.thumbnail_url || t1, duration: "",
    views: fmtViews(v.views), quality: v.quality, category: v.category,
    creator: v.profiles?.username ?? "member", uploaded: timeAgo(v.created_at), tags: v.tags,
  };
}

export async function fetchApproved(limit = 24) {
  const { data, error } = await supabase.from("videos").select(SELECT).eq("status", "approved").order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return (data as unknown as DbVideo[]).map(toCard);
}

export const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
