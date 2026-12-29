"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Project, ProviderStatus } from "@/lib/types";

interface ToastMessage {
  id: string;
  text: string;
  tone: "success" | "error" | "info";
}

interface WorkspaceContextValue {
  projects: Project[];
  activeProject: Project | null;
  activeProjectId: string | null;
  workspaceName: string;
  providers: ProviderStatus | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  selectProject: (id: string) => Promise<void>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<Project | null>;
  createProject: (input: {
    name: string;
    originalRequest: string;
    optionalDomain?: string;
    optionalAudience?: string;
    optionalBusinessContext?: string;
    optionalMarket?: string;
  }) => Promise<{ project?: Project; error?: string }>;
  deleteProject: (id: string) => Promise<boolean>;
  reanalyse: (id: string) => Promise<Project | null>;
  compareScope: (id: string, sourceLabel: string, rawMessage: string) => Promise<Project | null>;
  runLiveResearch: (id: string, customQuery?: string) => Promise<{ project?: Project; error?: string }>;
  renameWorkspace: (name: string) => Promise<void>;
  resetWorkspace: () => Promise<void>;
  notify: (text: string, tone?: "success" | "error" | "info") => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState("BriefReady Workspace");
  const [providers, setProviders] = useState<ProviderStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: "success" | "error" | "info" = "success") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/projects", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load workspace data");
      const data = await res.json();
      setProjects(data.projects ?? []);
      setActiveProjectId(data.activeProjectId ?? data.projects?.[0]?.id ?? null);
      if (data.workspaceName) setWorkspaceName(data.workspaceName);
      if (data.providers) setProviders(data.providers);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load workspace");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selectProject = useCallback(async (id: string) => {
    setActiveProjectId(id);
    await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activeProjectId: id }),
    });
  }, []);

  const updateProject = useCallback(
    async (id: string, patch: Partial<Project>): Promise<Project | null> => {
      try {
        const res = await fetch(`/api/projects/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Update failed");
        const updated: Project = data.project;
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        return updated;
      } catch (err) {
        notify(err instanceof Error ? err.message : "Failed to save changes", "error");
        return null;
      }
    },
    [notify]
  );

  const createProject = useCallback(
    async (input: {
      name: string;
      originalRequest: string;
      optionalDomain?: string;
      optionalAudience?: string;
      optionalBusinessContext?: string;
      optionalMarket?: string;
    }) => {
      try {
        const res = await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) {
          return { error: data.error || "Could not analyse request" };
        }
        const created: Project = data.project;
        setProjects((prev) => [created, ...prev]);
        setActiveProjectId(created.id);
        notify("Request analysed and project created.", "success");
        return { project: created };
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Network error" };
      }
    },
    [notify]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Delete failed");
        setProjects((prev) => {
          const remaining = prev.filter((p) => p.id !== id);
          if (activeProjectId === id) {
            setActiveProjectId(remaining[0]?.id ?? null);
          }
          return remaining;
        });
        notify("Project deleted.", "info");
        return true;
      } catch {
        notify("Failed to delete project.", "error");
        return false;
      }
    },
    [activeProjectId, notify]
  );

  const reanalyse = useCallback(
    async (id: string): Promise<Project | null> => {
      try {
        const res = await fetch(`/api/projects/${id}/reanalyse`, { method: "POST" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Reanalysis failed");
        const updated: Project = data.project;
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        notify("Project reanalysed and brief draft updated.", "success");
        return updated;
      } catch (err) {
        notify(err instanceof Error ? err.message : "Reanalysis failed", "error");
        return null;
      }
    },
    [notify]
  );

  const compareScope = useCallback(
    async (id: string, sourceLabel: string, rawMessage: string): Promise<Project | null> => {
      try {
        const res = await fetch(`/api/projects/${id}/scope-compare`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sourceLabel, rawMessage }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Scope comparison failed");
        const updated: Project = data.project;
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        notify("Scope comparison complete.", "success");
        return updated;
      } catch (err) {
        notify(err instanceof Error ? err.message : "Scope comparison failed", "error");
        return null;
      }
    },
    [notify]
  );

  const runLiveResearch = useCallback(
    async (id: string, customQuery?: string): Promise<{ project?: Project; error?: string }> => {
      try {
        const res = await fetch(`/api/projects/${id}/research`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(customQuery ? { query: customQuery } : {}),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          return { error: data.error || "Live market research failed" };
        }
        const updated: Project = data.project;
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        notify(`Retrieved ${data.sourcesCount ?? 0} live public source(s) via Tavily.`, "success");
        return { project: updated };
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Network error during live research" };
      }
    },
    [notify]
  );

  const renameWorkspace = useCallback(
    async (name: string) => {
      const res = await fetch("/api/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceName: name }),
      });
      if (res.ok) {
        const data = await res.json();
        setWorkspaceName(data.workspaceName);
        notify("Workspace updated.", "success");
      }
    },
    [notify]
  );

  const resetWorkspace = useCallback(async () => {
    const res = await fetch("/api/workspace", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setProjects(data.projects ?? []);
      setActiveProjectId(data.activeProjectId ?? null);
      setWorkspaceName(data.workspaceName ?? "BriefReady Workspace");
      notify("Workspace reset to demonstration sample data.", "info");
    }
  }, [notify]);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  return (
    <WorkspaceContext.Provider
      value={{
        projects,
        activeProject,
        activeProjectId: activeProject?.id ?? null,
        workspaceName,
        providers,
        loading,
        error,
        refresh,
        selectProject,
        updateProject,
        createProject,
        deleteProject,
        reanalyse,
        compareScope,
        runLiveResearch,
        renameWorkspace,
        resetWorkspace,
        notify,
      }}
    >
      {children}
      {/* Subtle toast stack */}
      <div className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-md border px-3.5 py-2.5 text-sm shadow-sm bg-surface ${
              t.tone === "error"
                ? "border-status-critical-border text-status-critical"
                : t.tone === "success"
                ? "border-status-success-border text-status-success"
                : "border-border-strong text-ink"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
