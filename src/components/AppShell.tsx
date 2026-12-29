"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Compass,
  GitCompareArrows,
  FileText,
  Send,
  Settings,
  Menu,
  X,
  Plus,
} from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";

const NAV_ITEMS = [
  { href: "/", label: "New", icon: Plus },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/niche", label: "Niche Intelligence", icon: Compass },
  { href: "/scope-changes", label: "Scope Changes", icon: GitCompareArrows },
  { href: "/briefs", label: "Final Briefs", icon: FileText },
  { href: "/client-connect", label: "Client Connect", icon: Send },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { projects, activeProject, selectProject, workspaceName, providers } = useWorkspace();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pendingClarifyCount = activeProject
    ? activeProject.clarifications.filter((c) => c.status !== "Resolved").length
    : 0;
  const pendingScopeCount = activeProject
    ? activeProject.scopeChanges.reduce(
        (acc, sc) => acc + sc.items.filter((i) => i.decision === "Pending").length,
        0
      )
    : 0;

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/" || pathname === "/projects/new"
      : pathname.startsWith(href);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-surface border-r border-border">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-border">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-ink text-surface text-xs font-semibold tracking-tight">
            BR
          </div>
          <div>
            <div className="text-[15px] font-semibold tracking-tight text-ink leading-none">
              BriefReady
            </div>
            <div className="text-[11px] text-ink-muted mt-0.5 leading-none truncate max-w-[140px]">
              {workspaceName}
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded p-1 text-ink-secondary hover:bg-surface-muted"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Active project selector */}
      <div className="px-3 pt-3 pb-2 border-b border-border">
        <div className="flex items-center justify-between mb-1.5 px-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Active Project
          </span>
          <Link
            href="/projects/new"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-accent hover:text-accent-hover"
          >
            <Plus className="h-3 w-3" />
            New
          </Link>
        </div>
        {projects.length > 0 ? (
          <select
            aria-label="Select active project"
            value={activeProject?.id ?? ""}
            onChange={(e) => selectProject(e.target.value)}
            className="w-full rounded-md border border-border bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink focus:border-accent focus:outline-none truncate"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        ) : (
          <Link
            href="/projects/new"
            className="block rounded-md border border-dashed border-border-strong px-2.5 py-2 text-xs text-ink-secondary hover:border-accent hover:text-accent text-center"
          >
            Create first project
          </Link>
        )}
      </div>

      {/* Primary navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          const badge =
            item.href === "/client-connect" && pendingClarifyCount > 0
              ? pendingClarifyCount
              : item.href === "/scope-changes" && pendingScopeCount > 0
              ? pendingScopeCount
              : null;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                active
                  ? "bg-accent-soft text-accent"
                  : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 ${active ? "text-accent" : "text-ink-muted"}`} />
                {item.label}
              </span>
              {badge !== null && (
                <span
                  className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                    active ? "bg-surface text-accent" : "bg-surface-muted text-ink-secondary"
                  }`}
                >
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Mode indicator */}
      <div className="p-3 border-t border-border bg-canvas/60">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-ink-muted font-medium">Analysis Engine</span>
          <span
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium ${
              providers?.aiConfigured
                ? "bg-status-success-bg text-status-success border border-status-success-border"
                : "bg-status-warning-bg text-status-warning border border-status-warning-border"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                providers?.aiConfigured ? "bg-status-success" : "bg-status-warning"
              }`}
            />
            {providers?.aiConfigured ? "Live AI" : "Demo mode"}
          </span>
        </div>
        {!providers?.aiConfigured && (
          <p className="mt-1 text-[11px] text-ink-muted leading-snug">
            Deterministic local analyzer. Add API key in env for live AI.
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col z-30">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex w-64 max-w-[85vw] flex-col z-50">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-1 flex-col lg:pl-60 min-w-0">
        {/* Mobile header bar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-border bg-surface/95 backdrop-blur px-4 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-1.5 text-ink-secondary hover:bg-surface-muted"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold tracking-tight text-ink">BriefReady</span>
          <Link
            href="/projects/new"
            className="rounded-md bg-ink px-2.5 py-1 text-xs font-medium text-surface"
          >
            New
          </Link>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7 max-w-[1320px] w-full mx-auto print-full">
          {children}
        </main>
      </div>
    </div>
  );
}
