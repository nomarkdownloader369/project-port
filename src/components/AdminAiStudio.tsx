import { useState } from "react";
import { ArrowUpRight, Cloud, Film, MessageSquare, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminAiChat } from "@/components/AdminAiChat";
import { AdminVideoAssistant } from "@/components/AdminVideoAssistant";
import { AdminMonitoring } from "@/components/AdminMonitoring";
import { AdminAutomation } from "@/components/AdminAutomation";

const SECTIONS = [
  { id: "chat", title: "AI Chat", description: "Conversation and command execution.", icon: MessageSquare },
  { id: "video", title: "Video Assistant", description: "Bulk video preparation.", icon: Film },
  { id: "monitoring", title: "Monitoring", description: "CloudFam file monitoring.", icon: Cloud },
  { id: "automation", title: "Automation", description: "Automated tasks and commands.", icon: Workflow },
] as const;

export function AdminAiStudio() {
  const [active, setActive] = useState<(typeof SECTIONS)[number]["id"] | null>(null);
  return <section className="ai-studio" aria-labelledby="ai-studio-title">
    <div className="ai-studio-heading">
      <h2 id="ai-studio-title" className="flex items-center gap-2 text-lg font-bold"><Sparkles className="h-4 w-4 text-primary" />JavWave AI Studio<span className="editorial-period">.</span></h2>
      <span className="flex items-center gap-1.5 text-[11px] text-subtle"><ShieldCheck className="h-3.5 w-3.5" />Administrators only</span>
    </div>
    {active === "chat" ? <AdminAiChat onBack={() => setActive(null)} /> : active === "video" ? <AdminVideoAssistant onBack={() => setActive(null)} /> : active === "monitoring" ? <AdminMonitoring onBack={() => setActive(null)} /> : active === "automation" ? <AdminAutomation onBack={() => setActive(null)} /> : <div className="ai-studio-grid">{SECTIONS.map(item => <Button key={item.id} variant="outline" className="ai-studio-card" onClick={() => setActive(item.id)} aria-label={`Open ${item.title}`}>
      <span className="ai-studio-card-top"><item.icon className="text-primary" /><ArrowUpRight className="text-subtle" /></span>
      <span className="ai-studio-card-title">{item.title}</span>
      <span className="ai-studio-card-description">{item.description}</span>
    </Button>)}</div>}
  </section>;
}
