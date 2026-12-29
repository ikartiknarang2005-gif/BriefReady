"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, AlertTriangle } from "lucide-react";
import { PriorityLevel, RequirementStatus, WorkflowStage } from "@/lib/types";

export function PageHeader({
  title,
  description,
  actions,
  badge,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-border pb-4 no-print">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink leading-tight">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="mt-1 text-[13.5px] text-ink-secondary max-w-3xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: RequirementStatus | string }) {
  const map: Record<string, string> = {
    Confirmed: "bg-status-success-bg text-status-success border-status-success-border",
    "Explicitly stated": "bg-status-info-bg text-status-info border-status-info-border",
    "Provisional interpretation": "bg-surface-muted text-ink-secondary border-border-strong",
    "Needs clarification": "bg-status-warning-bg text-status-warning border-status-warning-border",
    "Missing information": "bg-status-warning-bg text-status-warning border-status-warning-border",
    Ambiguous: "bg-status-warning-bg text-status-warning border-status-warning-border",
    Contradictory: "bg-status-critical-bg text-status-critical border-status-critical-border",
    Rejected: "bg-surface-muted text-ink-muted border-border line-through",
    Covered: "bg-status-success-bg text-status-success border-status-success-border",
    "Partially covered": "bg-status-info-bg text-status-info border-status-info-border",
    "Not addressed": "bg-status-critical-bg text-status-critical border-status-critical-border",
    "Requires clarification": "bg-status-warning-bg text-status-warning border-status-warning-border",
    Resolved: "bg-status-success-bg text-status-success border-status-success-border",
    Answered: "bg-status-info-bg text-status-info border-status-info-border",
    Sent: "bg-status-info-bg text-status-info border-status-info-border",
    Draft: "bg-surface-muted text-ink-secondary border-border",
    Accepted: "bg-status-success-bg text-status-success border-status-success-border",
    Pending: "bg-status-warning-bg text-status-warning border-status-warning-border",
    Available: "bg-status-success-bg text-status-success border-status-success-border",
    Unavailable: "bg-surface-muted text-ink-muted border-border-strong",
    Open: "bg-status-critical-bg text-status-critical border-status-critical-border",
    Unvalidated: "bg-status-warning-bg text-status-warning border-status-warning-border",
    Invalidated: "bg-surface-muted text-ink-muted border-border line-through",
  };
  const cls = map[status] ?? "bg-surface-muted text-ink-secondary border-border";
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded border px-2 py-0.5 text-[11.5px] font-medium ${cls}`}>
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const map: Record<PriorityLevel, string> = {
    Critical: "bg-status-critical-bg text-status-critical border-status-critical-border",
    High: "bg-status-warning-bg text-status-warning border-status-warning-border",
    Medium: "bg-status-info-bg text-status-info border-status-info-border",
    Low: "bg-surface-muted text-ink-secondary border-border",
  };
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium ${map[priority]}`}>
      {priority}
    </span>
  );
}

const STAGES: Array<{ key: WorkflowStage; label: string; href: string }> = [
  { key: "paste", label: "Paste", href: "/projects/new" },
  { key: "understand", label: "Understand", href: "/understand" },
  { key: "analyse", label: "Analyse", href: "/understand?tab=requirements" },
  { key: "clarify", label: "Clarify", href: "/clarify" },
  { key: "validate", label: "Validate", href: "/understand?tab=readiness" },
  { key: "consolidate", label: "Consolidate", href: "/briefs" },
];

export function WorkflowStepper({ current }: { current: WorkflowStage }) {
  const currentIdx = STAGES.findIndex((s) => s.key === current);
  return (
    <div className="no-print mb-6 overflow-x-auto rounded-md border border-border bg-surface px-3 py-2.5">
      <div className="flex items-center gap-1 min-w-max">
        {STAGES.map((stage, idx) => {
          const isCurrent = idx === currentIdx;
          const isDone = idx < currentIdx;
          return (
            <React.Fragment key={stage.key}>
              <Link
                href={stage.href}
                className={`inline-flex items-center gap-2 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  isCurrent
                    ? "bg-accent-soft text-accent border border-accent-border"
                    : isDone
                    ? "text-ink hover:bg-surface-muted"
                    : "text-ink-muted hover:text-ink hover:bg-surface-muted"
                }`}
              >
                <span
                  className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] tabular-nums ${
                    isCurrent
                      ? "bg-accent text-surface"
                      : isDone
                      ? "bg-status-success text-surface"
                      : "bg-surface-muted text-ink-muted border border-border-strong"
                  }`}
                >
                  {idx + 1}
                </span>
                {stage.label}
              </Link>
              {idx < STAGES.length - 1 && (
                <ArrowRight className="h-3.5 w-3.5 text-border-strong shrink-0 mx-0.5" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/35">
      <div className="w-full max-w-md rounded-md border border-border bg-surface p-5 shadow-lg">
        <div className="flex items-start gap-3">
          {destructive && (
            <div className="mt-0.5 rounded bg-status-critical-bg p-1.5 text-status-critical">
              <AlertTriangle className="h-4 w-4" />
            </div>
          )}
          <div className="flex-1">
            <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
            <p className="mt-1.5 text-[13px] text-ink-secondary leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-md px-3 py-1.5 text-xs font-medium text-surface ${
              destructive
                ? "bg-status-critical hover:opacity-90"
                : "bg-ink hover:opacity-90"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EmptyProjectState() {
  return (
    <div className="rounded-md border border-border bg-surface p-10 text-center">
      <h2 className="text-base font-semibold text-ink">No active project selected</h2>
      <p className="mt-1.5 text-sm text-ink-secondary max-w-md mx-auto">
        Paste an informal client request to run requirement understanding, ambiguity detection, and brief generation.
      </p>
      <div className="mt-5 flex justify-center gap-2.5">
        <Link
          href="/projects/new"
          className="rounded-md bg-ink px-4 py-2 text-xs font-medium text-surface hover:opacity-90"
        >
          Create new project
        </Link>
        <Link
          href="/projects"
          className="rounded-md border border-border bg-surface px-4 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
        >
          View projects
        </Link>
      </div>
    </div>
  );
}
