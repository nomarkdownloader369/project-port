import { useState } from "react";
import { ArrowLeft, Bell, CheckCircle2, Clock3, Cloud, EyeOff, Film, History, Play, ShieldCheck, Trash2, WifiOff, Workflow, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const TASKS = [
  { id: "monitoring", title: "Scheduled CloudFam monitoring", icon: Cloud, frequency: "Every hour" },
  { id: "preparation", title: "Video preparation tracking", icon: Film, frequency: "Every 30 minutes" },
  { id: "unavailable", title: "Unavailable video alerts", icon: Bell, frequency: "Every 6 hours" },
  { id: "review", title: "Pending video review reminders", icon: Clock3, frequency: "Daily" },
] as const;
type TaskId = (typeof TASKS)[number]["id"];
type Entry = { id: number; task: string; result: "updated" | "blocked"; detail: string; at: string };

export function AdminAutomation({ onBack }: { onBack: () => void }) {
  const [enabled, setEnabled] = useState<Partial<Record<TaskId, boolean>>>({});
  const [frequencies, setFrequencies] = useState<Partial<Record<TaskId, string>>>({});
  const [action, setAction] = useState<"alert" | "hide">("alert");
  const [confirming, setConfirming] = useState(false);
  const [history, setHistory] = useState<Entry[]>([]);
  const [filter, setFilter] = useState<"all" | "blocked">("all");
  const [notice, setNotice] = useState("");
  const selectedCount = TASKS.filter(task => enabled[task.id]).length;

  function record(task: string, result: Entry["result"], detail: string) {
    const at = new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setHistory(current => [{ id: (current[0]?.id ?? 0) + 1, task, result, detail, at }, ...current].slice(0, 50));
    setNotice(detail);
  }
  function toggle(id: TaskId, checked: boolean) {
    if (checked && id === "unavailable" && action === "hide") { setConfirming(true); return; }
    setEnabled(current => ({ ...current, [id]: checked }));
    record(TASKS.find(task => task.id === id)?.title ?? id, "updated", checked ? "Enabled in preview only. No automation is running." : "Disabled in preview.");
  }
  function confirmVisibility() {
    setEnabled(current => ({ ...current, unavailable: true }));
    setConfirming(false);
    record("Unavailable video alerts", "updated", "Visibility setting confirmed for preview only. No videos were hidden or published.");
  }

  return <section className="studio-automation" aria-label="Automation">
    <header className="automation-heading">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to AI Studio" title="Back to AI Studio"><ArrowLeft /></Button>
        <Workflow className="h-6 w-6 shrink-0 text-primary" />
        <h3 className="text-base font-bold">Automation</h3>
      </div>
      <span className="flex items-center gap-1.5 text-xs text-warning"><WifiOff className="h-3.5 w-3.5" />Not Active</span>
    </header>
    <dl className="automation-summary">
      <div><dt>Automation status</dt><dd>Not Active</dd></div>
      <div><dt>Enabled in preview</dt><dd>{selectedCount}<span className="ml-1 text-xs font-normal text-subtle">/ 4 tasks</span></dd></div>
      <div><dt>Executions</dt><dd>0</dd></div>
    </dl>
    <div className="automation-section-heading"><h4 className="text-sm font-bold">Tasks</h4><span className="text-[11px] text-subtle">Preview settings · Not saved</span></div>
    <div className="automation-grid">
      {TASKS.map(({ id, title, icon: Icon, frequency }) => <article className="automation-task" key={id} aria-label={title}>
        <div className="automation-task-heading"><Icon className="h-5 w-5 shrink-0 text-primary" /><h5 className="min-w-0 flex-1 text-sm font-bold leading-relaxed">{title}</h5><Switch aria-label={`Enable ${title}`} checked={!!enabled[id]} onCheckedChange={checked => toggle(id, checked)} /></div>
        <p className={`mt-3 flex items-center gap-1.5 text-[11px] ${enabled[id] ? "text-warning" : "text-subtle"}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{enabled[id] ? "Enabled in preview · Not running" : "Disabled"}</p>
        <div className="automation-task-details">
          <label htmlFor={`automation-frequency-${id}`}><span>Frequency</span><select id={`automation-frequency-${id}`} className="studio-field" value={frequencies[id] ?? frequency} onChange={e => {
            setFrequencies(current => ({ ...current, [id]: e.target.value }));
            record(title, "updated", "Frequency updated in preview only. No schedule was created.");
          }}>{["Every 30 minutes", "Every hour", "Every 6 hours", "Daily"].map(value => <option key={value}>{value}</option>)}</select></label>
          <div><span>Last execution</span><p className="mt-2 flex items-center gap-1.5 text-xs"><Clock3 className="h-3.5 w-3.5 text-subtle" />Never</p></div>
        </div>
        {id === "unavailable" && <label className="automation-action" htmlFor="automation-unavailable-action"><span>On unavailable video</span><select id="automation-unavailable-action" className="studio-field" value={action} onChange={e => {
          setAction(e.target.value === "hide" ? "hide" : "alert");
          setEnabled(current => ({ ...current, unavailable: false }));
          record(title, "updated", "Action updated in preview. Task disabled; visibility changes require confirmation before enabling.");
        }}><option value="alert">Alert only</option><option value="hide">Hide unavailable videos</option></select>{action === "hide" && <p className="mt-2 flex items-center gap-1.5 text-[11px] text-warning"><EyeOff className="h-3.5 w-3.5 shrink-0" />Confirmation required to enable</p>}</label>}
        <div className="automation-task-footer"><span className="text-[11px] text-subtle">{id === "unavailable" && action === "hide" ? "Visibility change" : "No content changes"}</span><Button variant="ghost" size="sm" disabled={!enabled[id]} onClick={() => record(title, "blocked", "Not connected. Execution blocked; no check ran and no videos were changed.")}><Play className="h-3.5 w-3.5" />Preview check</Button></div>
      </article>)}
    </div>
    <div className="automation-safety"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><p>Automatic publishing is never allowed. Every video requires your individual approval. Visibility changes require confirmation.</p></div>
    <section className="automation-history" aria-labelledby="automation-history-title">
      <div className="automation-section-heading"><h4 id="automation-history-title" className="flex items-center gap-2 text-sm font-bold"><History className="h-4 w-4 text-primary" />Task history</h4><div className="flex items-center gap-1"><div role="group" aria-label="Filter task history" className="flex"><Button size="sm" variant="ghost" className="studio-tab" data-active={filter === "all"} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All</Button><Button size="sm" variant="ghost" className="studio-tab" data-active={filter === "blocked"} aria-pressed={filter === "blocked"} onClick={() => setFilter("blocked")}>Errors</Button></div><Button variant="ghost" size="icon" aria-label="Clear task history" title="Clear task history" disabled={!history.length} onClick={() => { setHistory([]); setNotice("Preview history cleared."); }}><Trash2 className="h-4 w-4" /></Button></div></div>
      {!history.some(entry => filter === "all" || entry.result === "blocked") ? <div className="automation-history-empty"><History className="mx-auto mb-2 h-5 w-5 text-subtle" /><p>{filter === "blocked" ? "No errors recorded" : "No task executions yet"}</p><p className="mt-1 text-[11px] text-subtle">Automation is not active.</p></div> : <ol className="automation-history-list" aria-label="Task history entries">{history.filter(entry => filter === "all" || entry.result === "blocked").map(entry => <li key={entry.id} className="automation-history-row">{entry.result === "blocked" ? <XCircle className="h-4 w-4 text-warning" /> : <CheckCircle2 className="h-4 w-4 text-subtle" />}<div className="min-w-0"><p className="text-xs font-semibold">{entry.task}</p><p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{entry.detail}</p></div><div className="text-right text-[10px]"><p className={entry.result === "blocked" ? "text-warning" : "text-subtle"}>{entry.result === "blocked" ? "Blocked" : "Setting updated"}</p><time className="mt-1 block text-subtle">{entry.at}</time></div></li>)}</ol>}
    </section>
    <p role="status" aria-live="polite" className="automation-notice">{notice || "No schedules running. No videos changed."}</p>
    <Dialog open={confirming} onOpenChange={setConfirming}><DialogContent className="max-w-[calc(100%-24px)] sm:max-w-md"><DialogHeader><DialogTitle>Confirm visibility automation?</DialogTitle><DialogDescription>Hiding unavailable videos would remove them from public view. Confirm this setting before enabling the task.</DialogDescription></DialogHeader><div className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><p>This is a preview only: no videos will be hidden. Publishing stays manual, with your individual approval for every video.</p></div><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => setConfirming(false)}>Cancel</Button><Button variant="studio" onClick={confirmVisibility}>Confirm preview setting</Button></div></DialogContent></Dialog>
  </section>;
}