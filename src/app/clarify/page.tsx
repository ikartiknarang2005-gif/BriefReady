"use client";

import React, { useState } from "react";
import { Copy, Send, RefreshCw, Check, Plus } from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import {
  EmptyProjectState,
  PageHeader,
  PriorityBadge,
  StatusBadge,
  WorkflowStepper,
} from "@/components/ui";
import { ClarificationItem, PriorityLevel } from "@/lib/types";

export default function ClarifyPage() {
  const { activeProject, updateProject, reanalyse, notify, loading } = useWorkspace();
  const [reanalysing, setReanalysing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [questionDraft, setQuestionDraft] = useState("");
  const [responseDrafts, setResponseDrafts] = useState<Record<string, string>>({});
  const [newQuestion, setNewQuestion] = useState("");
  const [newWhy, setNewWhy] = useState("");
  const [newPriority, setNewPriority] = useState<PriorityLevel>("High");

  if (loading) return <div className="h-64 rounded-md bg-surface-muted animate-pulse" />;
  if (!activeProject) {
    return (
      <>
        <PageHeader title="Clarify" />
        <EmptyProjectState />
      </>
    );
  }

  const priorityRank: Record<PriorityLevel, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  const sorted = [...activeProject.clarifications].sort(
    (a, b) => priorityRank[a.priority] - priorityRank[b.priority]
  );

  const updateClarification = async (id: string, patch: Partial<ClarificationItem>, historyNote?: string) => {
    const now = new Date().toISOString();
    const next = activeProject.clarifications.map((c) => {
      if (c.id !== id) return c;
      return {
        ...c,
        ...patch,
        history: historyNote
          ? [...c.history, { timestamp: now, note: historyNote, actor: "User" as const }]
          : c.history,
      };
    });
    await updateProject(activeProject.id, { clarifications: next });
  };

  const handleCopyAll = async () => {
    const open = sorted.filter((c) => c.status !== "Resolved");
    const text = open
      .map((c, idx) => `${idx + 1}. [${c.priority}] ${c.question}\n   Why it matters: ${c.whyItMatters}`)
      .join("\n\n");
    await navigator.clipboard.writeText(text || "No open clarification questions.");
    notify(`Copied ${open.length} open question(s) to clipboard.`);
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    const now = new Date().toISOString();
    const created: ClarificationItem = {
      id: `clr-${Date.now()}`,
      projectId: activeProject.id,
      question: newQuestion.trim(),
      whyItMatters: newWhy.trim() || "Added manually to clarify an open uncertainty.",
      priority: newPriority,
      status: "Draft",
      history: [{ timestamp: now, note: "Added manually by user.", actor: "User" }],
    };
    await updateProject(activeProject.id, {
      clarifications: [created, ...activeProject.clarifications],
    });
    setNewQuestion("");
    setNewWhy("");
    notify("Clarification question added.");
  };

  return (
    <div>
      <PageHeader
        title="Clarify & Validate"
        description="Targeted, non-technical client questions ordered by impact priority. Record responses, choose decision options, and reanalyse dependencies."
        actions={
          <>
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy open questions
            </button>
            <button
              type="button"
              disabled={reanalysing}
              onClick={async () => {
                setReanalysing(true);
                await reanalyse(activeProject.id);
                setReanalysing(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-ink px-3.5 py-1.5 text-xs font-medium text-surface hover:opacity-90 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${reanalysing ? "animate-spin" : ""}`} />
              Reanalyse project
            </button>
          </>
        }
      />

      <WorkflowStepper current="clarify" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {sorted.length === 0 ? (
            <div className="rounded-md border border-border bg-surface p-8 text-center text-sm text-ink-secondary">
              No clarification questions yet.
            </div>
          ) : (
            sorted.map((item) => {
              const linkedReq = activeProject.requirements.find((r) => r.id === item.requirementId);
              const draftResp = responseDrafts[item.id] ?? item.clientResponse ?? "";
              return (
                <article key={item.id} className="rounded-md border border-border bg-surface p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <PriorityBadge priority={item.priority} />
                      <StatusBadge status={item.status} />
                      {linkedReq && (
                        <span className="rounded border border-border bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
                          {linkedReq.code}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(item.question);
                          notify("Question copied.");
                        }}
                        className="rounded border border-border px-2 py-1 text-[11px] font-medium text-ink-secondary hover:bg-surface-muted"
                      >
                        Copy
                      </button>
                      {item.status === "Draft" && (
                        <button
                          type="button"
                          onClick={async () => {
                            await updateClarification(
                              item.id,
                              { status: "Sent", sentAt: new Date().toISOString() },
                              "Marked as sent to client."
                            );
                            notify("Marked as sent.");
                          }}
                          className="inline-flex items-center gap-1 rounded border border-accent-border bg-accent-soft px-2 py-1 text-[11px] font-medium text-accent hover:opacity-90"
                        >
                          <Send className="h-3 w-3" />
                          Mark sent
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Question (editable) */}
                  {editingId === item.id ? (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={questionDraft}
                        onChange={(e) => setQuestionDraft(e.target.value)}
                        className="w-full rounded border border-border bg-canvas p-2.5 text-[13.5px] text-ink focus:border-accent focus:outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded border border-border px-2.5 py-1 text-xs text-ink-secondary"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateClarification(item.id, { question: questionDraft }, "Edited question text.");
                            setEditingId(null);
                            notify("Question updated.");
                          }}
                          className="rounded bg-ink px-2.5 py-1 text-xs font-medium text-surface"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[14.5px] font-semibold text-ink leading-snug">
                          {item.question}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setQuestionDraft(item.question);
                          }}
                          className="text-[11px] text-ink-muted hover:text-ink shrink-0"
                        >
                          Edit
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                        <strong>Why it matters:</strong> {item.whyItMatters}
                      </p>
                    </div>
                  )}

                  {/* Client Decision Assistant options */}
                  {item.decisionOptions && item.decisionOptions.length > 0 && (
                    <div className="rounded-md border border-border bg-canvas/70 p-3.5 space-y-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Client Decision Assistant — Select an option to help the stakeholder decide
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        {item.decisionOptions.map((opt) => {
                          const selected = item.selectedOptionId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={async () => {
                                const text = `Selected option: ${opt.label} — ${opt.description}`;
                                setResponseDrafts((prev) => ({ ...prev, [item.id]: text }));
                                await updateClarification(
                                  item.id,
                                  { selectedOptionId: opt.id, clientResponse: text },
                                  `Stakeholder option selected: ${opt.label}.`
                                );
                                notify("Option recorded as stakeholder decision draft.");
                              }}
                              className={`text-left rounded border p-2.5 transition-colors ${
                                selected
                                  ? "border-accent bg-accent-soft"
                                  : "border-border bg-surface hover:border-border-strong"
                              }`}
                            >
                              <div className="text-xs font-semibold text-ink flex items-center justify-between gap-1">
                                <span>{opt.label}</span>
                                {selected && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
                              </div>
                              <p className="mt-1 text-[11px] text-ink-secondary leading-snug">
                                {opt.description}
                              </p>
                              <p className="mt-1.5 text-[10.5px] font-medium text-ink-muted">
                                {opt.costComplexity}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Client response input & decision buttons */}
                  <div className="pt-2 border-t border-border space-y-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Client Response / Recorded Stakeholder Decision
                    </label>
                    <textarea
                      rows={2}
                      value={draftResp}
                      onChange={(e) =>
                        setResponseDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Paste or enter the client's response..."
                      className="w-full rounded border border-border bg-canvas px-3 py-2 text-[12.5px] text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-ink-muted">
                        Outcome:{" "}
                        <strong className="text-ink">{item.decisionOutcome ?? "Pending"}</strong>
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateClarification(
                              item.id,
                              {
                                clientResponse: draftResp.trim(),
                                decisionOutcome: "Pending",
                                status: draftResp.trim() ? "Answered" : item.status,
                                answeredAt: new Date().toISOString(),
                              },
                              "Response saved as Pending."
                            );
                            notify("Response saved.");
                          }}
                          className="rounded border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                        >
                          Save pending
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateClarification(
                              item.id,
                              {
                                clientResponse: draftResp.trim() || "Rejected by stakeholder",
                                decisionOutcome: "Rejected",
                                status: "Resolved",
                                answeredAt: new Date().toISOString(),
                              },
                              "Marked Rejected & Resolved."
                            );
                            notify("Decision recorded: Rejected. Click Reanalyse to update brief.");
                          }}
                          className="rounded border border-status-critical-border bg-status-critical-bg px-2.5 py-1 text-xs font-medium text-status-critical hover:opacity-90"
                        >
                          Mark rejected
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateClarification(
                              item.id,
                              {
                                clientResponse: draftResp.trim() || "Confirmed by stakeholder",
                                decisionOutcome: "Confirmed",
                                status: "Resolved",
                                answeredAt: new Date().toISOString(),
                              },
                              "Marked Confirmed & Resolved."
                            );
                            notify("Decision recorded: Confirmed. Click Reanalyse to update brief.");
                          }}
                          className="rounded border border-status-success-border bg-status-success-bg px-2.5 py-1 text-xs font-medium text-status-success hover:opacity-90"
                        >
                          Mark confirmed
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Add manual question */}
        <aside className="rounded-md border border-border bg-surface p-4 space-y-3 h-fit">
          <h2 className="text-sm font-semibold text-ink">Add Clarification Question</h2>
          <form onSubmit={handleAddQuestion} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Question</label>
              <textarea
                rows={3}
                required
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="Ask a clear, non-technical question..."
                className="w-full rounded border border-border bg-canvas px-2.5 py-2 text-xs text-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Why it matters</label>
              <input
                type="text"
                value={newWhy}
                onChange={(e) => setNewWhy(e.target.value)}
                placeholder="Impact on scope, cost, or timeline"
                className="w-full rounded border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as PriorityLevel)}
                className="w-full rounded border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-ink py-2 text-xs font-medium text-surface hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add question
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
