"use client";

import React, { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { ConfirmDialog, PageHeader } from "@/components/ui";

export default function SettingsPage() {
  const { workspaceName, renameWorkspace, resetWorkspace, providers } = useWorkspace();
  const [nameDraft, setNameDraft] = useState(workspaceName);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setNameDraft(workspaceName);
  }, [workspaceName]);

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Settings" />

      {/* Workspace identity */}
      <section className="rounded-md border border-border bg-surface p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Workspace</h2>
          <p className="text-xs text-ink-muted">Shown in the left navigation header.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            className="flex-1 rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
          />
          <button
            type="button"
            onClick={() => renameWorkspace(nameDraft)}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-ink px-4 py-2 text-xs font-medium text-surface hover:opacity-90"
          >
            <Save className="h-3.5 w-3.5" />
            Save name
          </button>
        </div>
      </section>

      {/* Integration status */}
      <section className="rounded-md border border-border bg-surface overflow-hidden">
        <div className="border-b border-border px-5 py-3.5">
          <h2 className="text-sm font-semibold text-ink">AI & Market Research Integrations</h2>
        </div>
        <dl className="divide-y divide-border text-[13px]">
          <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <dt className="font-medium text-ink">LLM Analysis Provider</dt>
            </div>
            <span
              className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                providers?.aiConfigured
                  ? "border-status-success-border bg-status-success-bg text-status-success"
                  : "border-status-warning-border bg-status-warning-bg text-status-warning"
              }`}
            >
              {providers?.aiConfigured ? `${providers.aiProvider} (${providers.aiModel})` : "Demonstration mode"}
            </span>
          </div>
          <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <dt className="font-medium text-ink">Live Web Research Provider</dt>
            </div>
            <span
              className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                providers?.searchConfigured
                  ? "border-status-success-border bg-status-success-bg text-status-success"
                  : "border-border-strong bg-surface-muted text-ink-secondary"
              }`}
            >
              {providers?.searchConfigured ? providers.searchProvider : "Demonstration dataset"}
            </span>
          </div>
          <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <dt className="font-medium text-ink">Persistence</dt>
            </div>
            <span className="rounded border border-status-success-border bg-status-success-bg px-2 py-0.5 text-[11px] font-medium text-status-success">
              Active
            </span>
          </div>
        </dl>
      </section>

      {/* Data reset */}
      <section className="rounded-md border border-status-critical-border bg-surface p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Reset Demonstration Data</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Restore the workspace to the original Aurelia Botanicals sample project. This removes any custom projects you created.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-status-critical-border bg-status-critical-bg px-3.5 py-2 text-xs font-medium text-status-critical hover:opacity-90 shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset workspace
        </button>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset workspace to sample data?"
        description="All projects, recorded client responses, scope comparisons, and brief edits will be replaced with the default Aurelia Botanicals sample project."
        confirmLabel="Reset workspace"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          await resetWorkspace();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
