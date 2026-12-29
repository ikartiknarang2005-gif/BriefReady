"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ArrowUpRight, FolderKanban } from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { ConfirmDialog, PageHeader } from "@/components/ui";

export default function ProjectsPage() {
  const router = useRouter();
  const { projects, activeProjectId, selectProject, deleteProject, resetWorkspace, loading } = useWorkspace();
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Manage client requests, reopen previous analyses, or paste a new informal brief to start validation."
        actions={
          <Link
            href="/projects/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-surface hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            New project request
          </Link>
        }
      />

      {loading ? (
        <div className="h-48 rounded-md bg-surface-muted animate-pulse" />
      ) : projects.length === 0 ? (
        <div className="rounded-md border border-border bg-surface p-10 text-center">
          <FolderKanban className="mx-auto h-7 w-7 text-ink-muted" />
          <h2 className="mt-3 text-base font-semibold text-ink">No projects yet</h2>
          <p className="mt-1 text-sm text-ink-secondary max-w-md mx-auto">
            Create a project from any client email, RFP, or informal message—or load the sample e-commerce project to explore.
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            <Link
              href="/projects/new"
              className="rounded-md bg-ink px-4 py-2 text-xs font-medium text-surface hover:opacity-90"
            >
              Create project
            </Link>
            <button
              type="button"
              onClick={resetWorkspace}
              className="rounded-md border border-border bg-surface px-4 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
            >
              Load sample project
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-border bg-surface overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-canvas/70 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Domain</th>
                <th className="px-4 py-3">Requirements</th>
                <th className="px-4 py-3">Unresolved</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[13px]">
              {projects.map((p) => {
                const isActive = p.id === activeProjectId;
                const confirmed = p.requirements.filter(
                  (r) => r.status === "Confirmed" || r.status === "Explicitly stated"
                ).length;
                const unresolved = p.requirements.filter((r) =>
                  ["Needs clarification", "Missing information", "Ambiguous", "Contradictory"].includes(r.status)
                ).length;
                return (
                  <tr key={p.id} className={isActive ? "bg-accent-soft/40" : "hover:bg-canvas/60"}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-ink">{p.name}</span>
                        {isActive && (
                          <span className="rounded border border-accent-border bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-ink-muted mt-0.5 line-clamp-1 max-w-md">
                        {p.originalRequest}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-ink-secondary whitespace-nowrap">
                      {p.understanding.domain}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink">
                      {confirmed}/{p.requirements.length} confirmed
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className={unresolved > 0 ? "text-status-warning font-medium" : "text-status-success"}>
                        {unresolved}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="rounded border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-secondary capitalize">
                        {p.analysisMode}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">
                      {new Date(p.updatedAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await selectProject(p.id);
                            router.push("/understand");
                          }}
                          className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                        >
                          Open
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: p.id, name: p.name })}
                          className="rounded border border-border p-1.5 text-ink-muted hover:text-status-critical hover:border-status-critical-border"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={`This will permanently remove "${deleteTarget?.name}" and all extracted requirements, clarifications, and brief versions.`}
        confirmLabel="Delete project"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteProject(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
