"use client";

import React, { useEffect, useState } from "react";
import { X, Trash2, Check, Quote, Link2 } from "lucide-react";
import {
  PriorityLevel,
  RequirementCategory,
  RequirementItem,
  RequirementStatus,
} from "@/lib/types";
import { PriorityBadge, StatusBadge } from "@/components/ui";

const CATEGORIES: RequirementCategory[] = [
  "Functional",
  "Non-functional",
  "Deliverable",
  "Design and UX",
  "Technical constraint",
  "Business requirement",
  "Timeline",
  "Responsibility",
  "Dependency",
];

const STATUSES: RequirementStatus[] = [
  "Explicitly stated",
  "Needs clarification",
  "Missing information",
  "Ambiguous",
  "Contradictory",
  "Provisional interpretation",
  "Confirmed",
  "Rejected",
];

const PRIORITIES: PriorityLevel[] = ["Critical", "High", "Medium", "Low"];

export function RequirementDrawer({
  requirement,
  onClose,
  onSave,
  onDelete,
}: {
  requirement: RequirementItem | null;
  onClose: () => void;
  onSave: (updated: RequirementItem) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<RequirementCategory>("Functional");
  const [status, setStatus] = useState<RequirementStatus>("Needs clarification");
  const [userPriority, setUserPriority] = useState<PriorityLevel | "">("");
  const [decision, setDecision] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (requirement) {
      setTitle(requirement.title);
      setDescription(requirement.description);
      setCategory(requirement.category);
      setStatus(requirement.status);
      setUserPriority(requirement.priority.userConfirmed ?? "");
      setDecision(requirement.stakeholderDecision ?? "");
    }
  }, [requirement]);

  if (!requirement) return null;

  const handleSave = async () => {
    setSaving(true);
    const nextPriority = userPriority
      ? {
          ...requirement.priority,
          userConfirmed: userPriority,
          effective: userPriority,
        }
      : {
          ...requirement.priority,
          userConfirmed: undefined,
          effective: requirement.priority.aiSuggested,
        };

    await onSave({
      ...requirement,
      title: title.trim() || requirement.title,
      description: description.trim() || requirement.description,
      category,
      status,
      priority: nextPriority,
      stakeholderDecision: decision.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30">
      <div className="flex h-full w-full max-w-xl flex-col bg-surface border-l border-border shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-medium text-ink-muted">
                {requirement.code}
              </span>
              <StatusBadge status={requirement.status} />
              <PriorityBadge priority={requirement.priority.effective} />
            </div>
            <h2 className="mt-1.5 text-base font-semibold text-ink leading-snug">
              {requirement.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Source quotation */}
          <div className="rounded-md border border-border bg-canvas p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              <Quote className="h-3 w-3" />
              Original Source Quotation
            </div>
            <blockquote className="text-[13px] text-ink italic leading-relaxed">
              &ldquo;{requirement.sourceQuote}&rdquo;
            </blockquote>
          </div>

          {/* Editable fields */}
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-[13px] text-ink leading-relaxed focus:border-accent focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as RequirementCategory)}
                  className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as RequirementStatus)}
                  className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Explanation & Priority Engine breakdown */}
          <div className="rounded-md border border-border p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Impact & Priority Engine
              </h3>
              <span className="text-[11px] text-ink-muted">
                AI suggested: <strong className="text-ink">{requirement.priority.aiSuggested}</strong>
                {requirement.priority.userConfirmed && (
                  <>
                    {" "}· User confirmed:{" "}
                    <strong className="text-accent">{requirement.priority.userConfirmed}</strong>
                  </>
                )}
              </span>
            </div>
            <p className="text-[12.5px] text-ink-secondary leading-relaxed">
              {requirement.priority.basis}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] pt-1 border-t border-border">
              <div>
                <span className="text-ink-muted">Scope effect: </span>
                <span className="text-ink">{requirement.priority.factors.scopeEffect}</span>
              </div>
              <div>
                <span className="text-ink-muted">Timeline impact: </span>
                <span className="text-ink">{requirement.priority.factors.timelineImpact}</span>
              </div>
              <div>
                <span className="text-ink-muted">Technical dependency: </span>
                <span className="text-ink">{requirement.priority.factors.technicalDependency}</span>
              </div>
              <div>
                <span className="text-ink-muted">Cost implication: </span>
                <span className="text-ink">{requirement.priority.factors.costImplication}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-border">
              <label className="block text-xs font-medium text-ink-secondary mb-1">
                Override priority (User-confirmed)
              </label>
              <select
                value={userPriority}
                onChange={(e) => setUserPriority(e.target.value as PriorityLevel | "")}
                className="w-full rounded-md border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="">Use AI-suggested priority ({requirement.priority.aiSuggested})</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    Confirm as {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Explanation & Dependencies */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Analysis Explanation
            </h3>
            <p className="text-[13px] text-ink-secondary leading-relaxed">{requirement.explanation}</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" />
              Related Dependencies
            </h3>
            {requirement.dependencies.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {requirement.dependencies.map((dep) => (
                  <span
                    key={dep}
                    className="rounded border border-border bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink"
                  >
                    {dep}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-muted">No upstream dependencies identified.</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              Recorded Stakeholder Decision
            </label>
            <textarea
              rows={2}
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
              placeholder="Record any confirmed client or team decision here..."
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border bg-canvas/70 px-5 py-3">
          <button
            type="button"
            onClick={() => onDelete(requirement.id)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-status-critical hover:border-status-critical-border hover:bg-status-critical-bg"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-md bg-ink px-4 py-1.5 text-xs font-medium text-surface hover:opacity-90 disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
