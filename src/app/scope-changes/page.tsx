"use client";

import React, { useState } from "react";
import { GitCompareArrows, ArrowRight } from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { EmptyProjectState, PageHeader, StatusBadge } from "@/components/ui";

export default function ScopeChangesPage() {
  const { activeProject, compareScope, updateProject, notify, loading } = useWorkspace();
  const [sourceLabel, setSourceLabel] = useState("");
  const [rawMessage, setRawMessage] = useState("");
  const [comparing, setComparing] = useState(false);

  if (loading) return <div className="h-64 rounded-md bg-surface-muted animate-pulse" />;
  if (!activeProject) {
    return (
      <>
        <PageHeader title="Scope Change Sentinel" />
        <EmptyProjectState />
      </>
    );
  }

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rawMessage.trim().length < 10) return;
    setComparing(true);
    await compareScope(activeProject.id, sourceLabel || "Follow-up client message", rawMessage);
    setComparing(false);
    setSourceLabel("");
    setRawMessage("");
  };

  const updateDecision = async (recordId: string, itemId: string, decision: "Pending" | "Accepted" | "Rejected") => {
    const next = activeProject.scopeChanges.map((rec) => {
      if (rec.id !== recordId) return rec;
      return {
        ...rec,
        items: rec.items.map((item) =>
          item.id === itemId
            ? { ...item, decision, decidedAt: new Date().toISOString() }
            : item
        ),
      };
    });
    await updateProject(activeProject.id, { scopeChanges: next });
    notify(`Change marked as ${decision}. Approved baseline is never silently modified.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scope Change Sentinel"
        description="Paste any follow-up email or Slack message to compare it against the approved project baseline. Changes are never applied silently."
      />

      {/* Compare form */}
      <form onSubmit={handleCompare} className="rounded-md border border-border bg-surface p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1">
            <label className="block text-xs font-medium text-ink-secondary mb-1">Source label</label>
            <input
              type="text"
              value={sourceLabel}
              onChange={(e) => setSourceLabel(e.target.value)}
              placeholder="e.g., Slack note from Founder"
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              New client message / change request <span className="text-status-critical">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={rawMessage}
              onChange={(e) => setRawMessage(e.target.value)}
              placeholder="Paste the new message here (e.g., 'Could we also add a multi-currency B2B portal or drop the loyalty program for now?')"
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-[13px] text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={comparing}
            className="inline-flex items-center gap-1.5 rounded-md bg-ink px-4 py-2 text-xs font-medium text-surface hover:opacity-90 disabled:opacity-60"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            {comparing ? "Comparing against baseline…" : "Compare against baseline"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>

      {/* Comparison records */}
      <div className="space-y-5">
        {activeProject.scopeChanges.length === 0 ? (
          <div className="rounded-md border border-border bg-surface p-8 text-center text-sm text-ink-secondary">
            No follow-up messages analysed yet.
          </div>
        ) : (
          activeProject.scopeChanges.map((rec) => (
            <section key={rec.id} className="rounded-md border border-border bg-surface overflow-hidden">
              <div className="border-b border-border bg-canvas/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-ink">{rec.sourceLabel}</h2>
                  <p className="text-[11.5px] text-ink-muted">
                    Analysed {new Date(rec.createdAt).toLocaleString("en-GB")}
                  </p>
                </div>
                <span className="text-xs text-ink-secondary font-medium">
                  {rec.items.length} flagged change{rec.items.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="px-4 py-3 border-b border-border text-[12.5px] italic text-ink-secondary">
                &ldquo;{rec.rawMessage}&rdquo;
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-border bg-canvas/40 text-[10.5px] font-medium uppercase tracking-wider text-ink-muted">
                      <th className="px-4 py-2">Type</th>
                      <th className="px-4 py-2">Proposed Change & Impact</th>
                      <th className="px-4 py-2">Timeline / Complexity</th>
                      <th className="px-4 py-2 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rec.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 align-top whitespace-nowrap">
                          <span className="rounded border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink">
                            {item.changeType}
                          </span>
                        </td>
                        <td className="px-4 py-3 align-top max-w-md">
                          <div className="font-medium text-ink">{item.title}</div>
                          <div className="text-ink-secondary mt-0.5">{item.impactSummary}</div>
                          {item.relatedRequirementCode && (
                            <span className="mt-1 inline-block rounded border border-border bg-canvas px-1.5 py-0.5 font-mono text-[10.5px] text-ink-muted">
                              Related: {item.relatedRequirementCode}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 align-top whitespace-nowrap text-[11.5px]">
                          <div className="text-ink font-medium">{item.timelineImpact}</div>
                          <div className="text-ink-muted">Complexity: {item.complexityImpact}</div>
                        </td>
                        <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                          <div className="flex flex-col items-end gap-1.5">
                            <StatusBadge status={item.decision} />
                            <div className="flex items-center gap-1">
                              {(["Accepted", "Rejected", "Pending"] as const).map((dec) => (
                                <button
                                  key={dec}
                                  type="button"
                                  onClick={() => updateDecision(rec.id, item.id, dec)}
                                  className={`rounded border px-2 py-0.5 text-[10.5px] font-medium ${
                                    item.decision === dec
                                      ? "border-accent bg-accent-soft text-accent"
                                      : "border-border bg-surface text-ink-secondary hover:bg-surface-muted"
                                  }`}
                                >
                                  {dec}
                                </button>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
