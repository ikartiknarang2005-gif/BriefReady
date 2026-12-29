"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Plus, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import {
  EmptyProjectState,
  PageHeader,
  PriorityBadge,
  StatusBadge,
  WorkflowStepper,
} from "@/components/ui";

export default function OverviewPage() {
  const { activeProject, loading, error, refresh, providers } = useWorkspace();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 rounded bg-surface-muted animate-pulse" />
        <div className="h-24 w-full rounded bg-surface-muted animate-pulse" />
        <div className="h-64 w-full rounded bg-surface-muted animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-status-critical-border bg-status-critical-bg p-5 text-sm text-status-critical">
        <p className="font-medium">Could not load workspace data: {error}</p>
        <button
          type="button"
          onClick={refresh}
          className="mt-3 rounded border border-status-critical-border bg-surface px-3 py-1.5 text-xs font-medium text-ink"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!activeProject) {
    return (
      <>
        <PageHeader
          title="Overview"
          description="Transform informal client requests into structured, validated project briefs."
        />
        <EmptyProjectState />
      </>
    );
  }

  const reqs = activeProject.requirements;
  const confirmedCount = reqs.filter((r) => r.status === "Confirmed" || r.status === "Explicitly stated").length;
  const unresolvedReqs = reqs.filter(
    (r) =>
      r.status === "Needs clarification" ||
      r.status === "Missing information" ||
      r.status === "Ambiguous" ||
      r.status === "Contradictory"
  );
  const openContradictions = activeProject.contradictions.filter((c) => !c.resolved);
  const openAmbiguities = activeProject.ambiguities.filter((a) => !a.resolved);
  const openMissing = activeProject.missingItems.filter((m) => !m.resolved);
  const readinessNotCovered = activeProject.readinessScenarios.filter(
    (s) => s.status === "Not addressed" || s.status === "Requires clarification"
  ).length;
  const pendingScopeChanges = activeProject.scopeChanges.reduce(
    (acc, sc) => acc + sc.items.filter((i) => i.decision === "Pending").length,
    0
  );
  const validationRatio = reqs.length ? Math.round((confirmedCount / reqs.length) * 100) : 0;

  const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  const topUnresolved = [...unresolvedReqs]
    .sort((a, b) => priorityOrder[a.priority.effective] - priorityOrder[b.priority.effective])
    .slice(0, 6);

  return (
    <div>
      <PageHeader
        title={activeProject.name}
        description={activeProject.understanding.statedObjective}
        badge={
          <span className="inline-flex items-center rounded border border-border-strong bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
            {providers?.aiConfigured ? "Live AI analysis" : "Demonstration dataset"}
          </span>
        }
        actions={
          <>
            <Link
              href="/projects/new"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
            >
              <Plus className="h-3.5 w-3.5" />
              New request
            </Link>
            <Link
              href="/clarify"
              className="inline-flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-surface hover:opacity-90"
            >
              Open Clarify Queue
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      <WorkflowStepper current={activeProject.stage} />

      {/* Compact operational metrics strip */}
      <div className="mb-6 grid grid-cols-2 lg:grid-cols-4 border border-border rounded-md bg-surface divide-y lg:divide-y-0 lg:divide-x divide-border">
        <div className="p-4">
          <div className="text-[11.5px] font-medium uppercase tracking-wider text-ink-muted">
            Requirement Clarity
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-ink">{validationRatio}%</span>
            <span className="text-xs text-ink-secondary">
              {confirmedCount}/{reqs.length} confirmed or explicit
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
            <div className="h-full bg-accent rounded-full" style={{ width: `${validationRatio}%` }} />
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11.5px] font-medium uppercase tracking-wider text-ink-muted">
            Unresolved Blockers
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-status-critical">
              {openContradictions.length}
            </span>
            <span className="text-xs text-ink-secondary">
              contradiction{openContradictions.length === 1 ? "" : "s"} · {openAmbiguities.length} ambigu{openAmbiguities.length === 1 ? "ity" : "ities"}
            </span>
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            {openMissing.length} missing decision{openMissing.length === 1 ? "" : "s"} tracked
          </p>
        </div>
        <div className="p-4">
          <div className="text-[11.5px] font-medium uppercase tracking-wider text-ink-muted">
            Readiness Gaps
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-status-warning">
              {readinessNotCovered}
            </span>
            <span className="text-xs text-ink-secondary">
              of {activeProject.readinessScenarios.length} scenarios
            </span>
          </div>
          <Link href="/understand?tab=readiness" className="mt-2 inline-block text-xs font-medium text-accent hover:underline">
            Review scenarios →
          </Link>
        </div>
        <div className="p-4">
          <div className="text-[11.5px] font-medium uppercase tracking-wider text-ink-muted">
            Scope Changes
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-ink">{pendingScopeChanges}</span>
            <span className="text-xs text-ink-secondary">pending decision{pendingScopeChanges === 1 ? "" : "s"}</span>
          </div>
          <Link href="/scope-changes" className="mt-2 inline-block text-xs font-medium text-accent hover:underline">
            Inspect changes →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Priority unresolved requirements table */}
        <section className="lg:col-span-2 rounded-md border border-border bg-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">Highest-Priority Unresolved Items</h2>
              <p className="text-xs text-ink-muted">
                Ordered by impact on scope, technical dependency, timeline, and budget.
              </p>
            </div>
            <Link
              href="/understand?tab=requirements"
              className="text-xs font-medium text-accent hover:underline"
            >
              All {reqs.length} requirements
            </Link>
          </div>
          {topUnresolved.length === 0 ? (
            <div className="p-6 text-center text-sm text-ink-secondary flex flex-col items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-status-success" />
              No unresolved requirements remain. Review and export the final brief.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-canvas/70 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-2.5">ID</th>
                    <th className="px-4 py-2.5">Requirement</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[13px]">
                  {topUnresolved.map((req) => (
                    <tr key={req.id} className="hover:bg-canvas/60">
                      <td className="px-4 py-2.5 font-mono text-[11.5px] text-ink-muted whitespace-nowrap">
                        {req.code}
                      </td>
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/understand?tab=requirements&req=${req.id}`}
                          className="font-medium text-ink hover:text-accent"
                        >
                          {req.title}
                        </Link>
                        <div className="text-[11.5px] text-ink-muted mt-0.5 line-clamp-1">
                          {req.priority.basis}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <PriorityBadge priority={req.priority.effective} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right rail: Contradictions + Activity */}
        <div className="space-y-6">
          <section className="rounded-md border border-border bg-surface">
            <div className="border-b border-border px-4 py-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Active Contradictions</h2>
              <Link href="/understand?tab=contradictions" className="text-xs font-medium text-accent hover:underline">
                Inspect
              </Link>
            </div>
            <div className="p-4 space-y-3">
              {openContradictions.length === 0 ? (
                <p className="text-xs text-ink-muted">No open contradictions detected.</p>
              ) : (
                openContradictions.slice(0, 2).map((con) => (
                  <div key={con.id} className="rounded border border-status-critical-border bg-status-critical-bg/50 p-3">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-status-critical shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-ink leading-snug">{con.title}</p>
                        <p className="mt-1 text-[11.5px] text-ink-secondary line-clamp-3">
                          {con.explanation}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-md border border-border bg-surface">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold text-ink">Recent Project Activity</h2>
            </div>
            <ul className="divide-y divide-border">
              {activeProject.activity.slice(0, 5).map((entry) => (
                <li key={entry.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink">{entry.action}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted whitespace-nowrap">
                      <Clock className="h-3 w-3" />
                      {new Date(entry.timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-ink-secondary leading-snug">{entry.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
