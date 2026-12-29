"use client";

import React, { useEffect, useState } from "react";
import { Copy, Download, Printer, RefreshCw, Save, Plus, Trash2, CheckSquare, Square } from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { EmptyProjectState, PageHeader, StatusBadge, WorkflowStepper } from "@/components/ui";
import { BriefSection, DeliverableChecklistItem } from "@/lib/types";
import { buildDeliverablesChecklist } from "@/lib/pipeline/validator";

export default function FinalBriefsPage() {
  const { activeProject, updateProject, reanalyse, notify, loading } = useWorkspace();
  const [sections, setSections] = useState<BriefSection[]>([]);
  const [checklist, setChecklist] = useState<DeliverableChecklistItem[]>([]);
  const [newDeliverable, setNewDeliverable] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => {
    if (activeProject) {
      setSections(activeProject.finalBrief.sections);
      setChecklist(
        activeProject.finalBrief.deliverablesChecklist &&
          activeProject.finalBrief.deliverablesChecklist.length > 0
          ? activeProject.finalBrief.deliverablesChecklist
          : buildDeliverablesChecklist(activeProject)
      );
      setDirty(false);
    }
  }, [activeProject]);

  if (loading) return <div className="h-64 rounded-md bg-surface-muted animate-pulse" />;
  if (!activeProject) {
    return (
      <>
        <PageHeader title="Final Briefs" />
        <EmptyProjectState />
      </>
    );
  }

  const buildMarkdown = () => {
    const header = `# ${activeProject.name} — Project Brief\nVersion ${activeProject.finalBrief.version} · Updated ${new Date(
      activeProject.finalBrief.updatedAt
    ).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}\n\n> Notice: Confirmed requirements, provisional interpretations, unresolved decisions, and excluded items are explicitly separated.\n\n---\n\n`;
    const body = sections.map((s) => `## ${s.title}\n\n${s.content}`).join("\n\n---\n\n");
    const checklistMd =
      checklist.length > 0
        ? `\n\n---\n\n## Deliverables Checklist\n\n` +
          checklist
            .map(
              (c) =>
                `- [${c.completed ? "x" : " "}] ${c.title} (${c.status}${
                  c.linkedRequirementCode ? ` · ${c.linkedRequirementCode}` : ""
                })`
            )
            .join("\n")
        : "";
    return header + body + checklistMd;
  };

  const handleSave = async () => {
    setSaving(true);
    await updateProject(activeProject.id, {
      finalBrief: {
        ...activeProject.finalBrief,
        version: activeProject.finalBrief.version + 1,
        updatedAt: new Date().toISOString(),
        sections,
        deliverablesChecklist: checklist,
      },
    });
    setSaving(false);
    setDirty(false);
    notify("Brief & deliverables checklist saved.");
  };

  const persistChecklist = async (nextChecklist: DeliverableChecklistItem[]) => {
    setChecklist(nextChecklist);
    await updateProject(activeProject.id, {
      finalBrief: {
        ...activeProject.finalBrief,
        updatedAt: new Date().toISOString(),
        sections,
        deliverablesChecklist: nextChecklist,
      },
    });
  };

  const handleDownload = (ext: "md" | "txt") => {
    const content = buildMarkdown();
    const blob = new Blob([content], { type: ext === "md" ? "text/markdown" : "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeProject.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-brief.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported as .${ext}.`);
  };

  const bucketStyle = (bucket?: BriefSection["bucket"]) => {
    if (bucket === "confirmed") return "border-l-4 border-l-status-success";
    if (bucket === "unresolved") return "border-l-4 border-l-status-warning";
    if (bucket === "provisional") return "border-l-4 border-l-status-info";
    if (bucket === "excluded") return "border-l-4 border-l-border-strong";
    return "border-l-4 border-l-transparent";
  };

  return (
    <div>
      <PageHeader
        title="Final Consolidated Brief"
        description={`${activeProject.name} · Version ${activeProject.finalBrief.version} — Edit any section directly. Unresolved decisions are never presented as confirmed facts.`}
        actions={
          <>
            <button
              type="button"
              disabled={regenerating}
              onClick={async () => {
                setRegenerating(true);
                await reanalyse(activeProject.id);
                setRegenerating(false);
              }}
              className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-4 py-2.5 text-[13.5px] font-medium text-ink hover:bg-surface-muted disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${regenerating ? "animate-spin" : ""}`} />
              Rebuild from data
            </button>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(buildMarkdown());
                notify("Brief copied to clipboard.");
              }}
              className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-4 py-2.5 text-[13.5px] font-medium text-ink hover:bg-surface-muted"
            >
              <Copy className="h-4 w-4" />
              Copy
            </button>
            <button
              type="button"
              onClick={() => handleDownload("md")}
              className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-4 py-2.5 text-[13.5px] font-medium text-ink hover:bg-surface-muted"
            >
              <Download className="h-4 w-4" />
              Markdown
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-4 py-2.5 text-[13.5px] font-medium text-ink hover:bg-surface-muted"
            >
              <Printer className="h-4 w-4" />
              PDF
            </button>
            <button
              type="button"
              disabled={saving || !dirty}
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-[13.5px] font-medium text-surface hover:opacity-90 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
            </button>
          </>
        }
      />

      <WorkflowStepper current="consolidate" />

      {/* Legend */}
      <div className="no-print mb-4 flex flex-wrap items-center gap-4 text-[11.5px] text-ink-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-status-success" /> Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-status-info" /> Provisional / Assumptions
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-status-warning" /> Unresolved Decisions
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-border-strong" /> Excluded / Deferred
        </span>
      </div>

      {/* Printable document header */}
      <div className="hidden print-only mb-6 border-b border-ink pb-3">
        <h1 className="text-2xl font-bold text-ink">{activeProject.name} — Project Brief</h1>
        <p className="text-xs text-ink-secondary mt-1">
          Version {activeProject.finalBrief.version} · Prepared with BriefReady ·{" "}
          {new Date(activeProject.finalBrief.updatedAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
      </div>

      <div className="space-y-4">
        {/* Interactive Deliverables Checklist (Stage 9) */}
        <section className="rounded-md border border-border bg-surface p-5 print-break-inside-avoid">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[14.5px] font-semibold text-ink">Deliverables Checklist</h2>
              <p className="text-xs text-ink-muted">
                Derived from project requirements — unresolved deliverables are visibly marked{" "}
                <strong className="text-ink">To be confirmed</strong> and never presented as approved scope.
              </p>
            </div>
            <span className="text-xs tabular-nums text-ink-secondary font-medium">
              {checklist.filter((c) => c.completed).length}/{checklist.length} checked
            </span>
          </div>

          {checklist.length === 0 ? (
            <p className="text-xs text-ink-muted py-2">No deliverables identified yet.</p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {checklist.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = checklist.map((c) =>
                        c.id === item.id ? { ...c, completed: !c.completed } : c
                      );
                      persistChecklist(next);
                    }}
                    className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                  >
                    {item.completed ? (
                      <CheckSquare className="h-4 w-4 text-status-success shrink-0 mt-0.5" />
                    ) : (
                      <Square className="h-4 w-4 text-ink-muted shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-[13px] font-medium ${
                          item.completed ? "line-through text-ink-muted" : "text-ink"
                        }`}
                      >
                        {item.title}
                      </div>
                      {item.note && (
                        <div className="text-[11.5px] text-ink-muted mt-0.5">{item.note}</div>
                      )}
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.linkedRequirementCode && (
                      <span className="rounded border border-border bg-canvas px-1.5 py-0.5 font-mono text-[10.5px] text-ink-muted">
                        {item.linkedRequirementCode}
                      </span>
                    )}
                    <StatusBadge
                      status={
                        item.status === "Confirmed"
                          ? "Confirmed"
                          : item.status === "Excluded"
                          ? "Rejected"
                          : "Needs clarification"
                      }
                    />
                    {!item.linkedRequirementCode && (
                      <button
                        type="button"
                        aria-label="Remove custom deliverable"
                        onClick={() => {
                          const next = checklist.filter((c) => c.id !== item.id);
                          persistChecklist(next);
                        }}
                        className="no-print text-ink-muted hover:text-status-critical p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newDeliverable.trim()) return;
              const customItem: DeliverableChecklistItem = {
                id: `del-custom-${Date.now()}`,
                title: newDeliverable.trim(),
                status: "To be confirmed",
                completed: false,
                note: "Manually added deliverable — confirm with client.",
              };
              await persistChecklist([...checklist, customItem]);
              setNewDeliverable("");
              notify("Deliverable added to checklist (marked To be confirmed).");
            }}
            className="no-print mt-3 pt-3 border-t border-border flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={newDeliverable}
              onChange={(e) => setNewDeliverable(e.target.value)}
              placeholder="Add custom deliverable (starts as To be confirmed)..."
              className="flex-1 rounded border border-border bg-canvas px-3 py-1.5 text-xs text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
            >
              <Plus className="h-3.5 w-3.5" />
              Add item
            </button>
          </form>
        </section>

        {sections.map((section) => (
          <section
            key={section.id}
            className={`rounded-md border border-border bg-surface p-5 print-break-inside-avoid ${bucketStyle(
              section.bucket
            )}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-[14.5px] font-semibold text-ink">{section.title}</h2>
              {section.bucket && section.bucket !== "general" && (
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-ink-muted">
                  {section.bucket}
                </span>
              )}
            </div>
            <textarea
              rows={Math.max(3, Math.min(12, section.content.split("\n").length + 1))}
              value={section.content}
              onChange={(e) => {
                const value = e.target.value;
                setSections((prev) =>
                  prev.map((s) => (s.id === section.id ? { ...s, content: value } : s))
                );
                setDirty(true);
              }}
              className="no-print w-full rounded border border-border/80 bg-canvas/50 px-3 py-2 text-[13px] leading-relaxed text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
            <div className="hidden print-only whitespace-pre-wrap text-[12px] leading-relaxed text-ink">
              {section.content}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
