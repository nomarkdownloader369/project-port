import a1Src from "@/assets/thumb1.jpg"; const a1 = { url: a1Src };
const t1 = a1.url;
import a2Src from "@/assets/thumb2.jpg"; const a2 = { url: a2Src };
const t2 = a2.url;
import a3Src from "@/assets/thumb3.jpg"; const a3 = { url: a3Src };
const t3 = a3.url;
import a4Src from "@/assets/thumb4.jpg"; const a4 = { url: a4Src };
const t4 = a4.url;

export type Quality = "1080p" | "2K" | "4K" | "Unknown";
export type Video = {
  id: string;
  title: string;
  thumb: string;
  duration: string;
  views: string;
  quality: Quality;
  category: string;
  creator: string;
  uploaded: string;
  tags: string[];
};

import { CATEGORIES as CATEGORY_IDS } from "./taxonomy";
export const CATEGORIES: string[] = [...CATEGORY_IDS];

const thumbs = [t1, t2, t3, t4];
const titles = [
  "Midnight in Shinjuku Hotel — Full Uncut Edition",
  "Tokyo After Dark: Red Room Sessions",
  "Silk & Secrets — Exclusive Premiere",
  "Hidden Ryokan Night Story Vol. 3",
  "Neon Lantern Alley Encounter",
  "Private Onsen Weekend Special",
  "Kabukicho Late Night Collection",
  "Crimson Sheets — Director's Cut",
  "Osaka Rooftop Night Series Ep. 7",
  "Velvet Lounge: Members Only",
  "Rainy Night Rendezvous Remastered",
  "Shibuya Suite 1204 — Part II",
];
const creators = ["AkaStudio", "TokyoNoir", "SakuraWorks", "RedLantern", "NightBloom", "KurenaiFilm"];
const cats = ["JAV", "Uncensored", "Japanese", "HD", "New", "Popular"];
const qualities: Quality[] = ["1080p", "4K", "2K", "1080p", "4K", "1080p"];
const times = ["2 hours ago", "5 hours ago", "1 day ago", "2 days ago", "3 days ago", "1 week ago"];

export const VIDEOS: Video[] = Array.from({ length: 24 }, (_, i) => ({
  id: String(i + 1),
  title: titles[i % titles.length] ?? "",
  thumb: thumbs[i % thumbs.length] ?? "",
  duration: `${1 + (i % 2)}:${String(10 + ((i * 7) % 49)).padStart(2, "0")}:${String((i * 13) % 60).padStart(2, "0")}`,
  views: `${((i * 37) % 900) + 12}K`,
  quality: qualities[i % qualities.length] ?? "1080p",
  category: cats[i % cats.length] ?? "",
  creator: creators[i % creators.length] ?? "",
  uploaded: times[i % times.length] ?? "",
  tags: ["Japanese", cats[i % cats.length] ?? "", qualities[i % qualities.length] ?? "", "Exclusive"],
}));

export const getVideo = (id: string) => VIDEOS.find((v) => v.id === id);
