"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  AlertTriangle,
  Plus,
  RefreshCw,
  Edit3,
  Save,
  ShieldAlert,
} from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import {
  EmptyProjectState,
  PageHeader,
  PriorityBadge,
  StatusBadge,
  WorkflowStepper,
} from "@/components/ui";
import { RequirementDrawer } from "@/components/RequirementDrawer";
import {
  PriorityLevel,
  RequirementCategory,
  RequirementItem,
  RequirementStatus,
} from "@/lib/types";
import { getOrganizerStatus, validateProjectAnalysis } from "@/lib/pipeline/validator";

type TabKey =
  | "summary"
  | "requirements"
  | "ambiguities"
  | "missing"
  | "contradictions"
  | "assumptions"
  | "readiness"
  | "stakeholders";

function UnderstandContent() {
  const searchParams = useSearchParams();
  const { activeProject, updateProject, reanalyse, notify, loading } = useWorkspace();
  const initialTab = (searchParams.get("tab") as TabKey) || "summary";
  const initialReqId = searchParams.get("req");

  const [tab, setTab] = useState<TabKey>(initialTab);
  const [catFilter, setCatFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [selectedReq, setSelectedReq] = useState<RequirementItem | null>(null);
  const [editingSummary, setEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState("");
  const [objectiveDraft, setObjectiveDraft] = useState("");
  const [reanalysing, setReanalysing] = useState(false);

  // Add stakeholder statement form
  const [stRole, setStRole] = useState("Business owner");
  const [stName, setStName] = useState("");
  const [stTopic, setStTopic] = useState("");
  const [stText, setStText] = useState("");
  const [stPriority, setStPriority] = useState<PriorityLevel>("High");

  useEffect(() => {
    const paramTab = searchParams.get("tab") as TabKey | null;
    if (paramTab) setTab(paramTab);
  }, [searchParams]);

  useEffect(() => {
    if (activeProject && initialReqId) {
      const found = activeProject.requirements.find((r) => r.id === initialReqId);
      if (found) setSelectedReq(found);
    }
  }, [activeProject, initialReqId]);

  useEffect(() => {
    if (activeProject) {
      setSummaryDraft(activeProject.understanding.summaryNarrative);
      setObjectiveDraft(activeProject.understanding.statedObjective);
    }
  }, [activeProject]);

  if (loading) {
    return <div className="h-64 rounded-md bg-surface-muted animate-pulse" />;
  }
  if (!activeProject) {
    return (
      <>
        <PageHeader title="Understand & Analyse" />
        <EmptyProjectState />
      </>
    );
  }

  const tabs: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: "summary", label: "How we understood" },
    { key: "requirements", label: "Requirements", count: activeProject.requirements.length },
    { key: "ambiguities", label: "Ambiguities", count: activeProject.ambiguities.filter((a) => !a.resolved).length },
    { key: "missing", label: "Missing Info", count: activeProject.missingItems.filter((m) => !m.resolved).length },
    { key: "contradictions", label: "Contradictions", count: activeProject.contradictions.filter((c) => !c.resolved).length },
    { key: "assumptions", label: "Assumptions", count: activeProject.assumptions.length },
    { key: "stakeholders", label: "Stakeholders", count: activeProject.stakeholderConflicts.filter((c) => c.status === "Open").length },
  ];

  const categories = ["All", ...Array.from(new Set(activeProject.requirements.map((r) => r.category)))];
  const statuses = ["All", ...Array.from(new Set(activeProject.requirements.map((r) => r.status)))];

  const filteredReqs = activeProject.requirements.filter((r) => {
    const matchCat = catFilter === "All" || r.category === catFilter;
    const matchStatus = statusFilter === "All" || r.status === statusFilter;
    return matchCat && matchStatus;
  });

  const handleSaveSummary = async () => {
    await updateProject(activeProject.id, {
      understanding: {
        ...activeProject.understanding,
        summaryNarrative: summaryDraft,
        statedObjective: objectiveDraft,
      },
    });
    setEditingSummary(false);
    notify("Interpretation updated.");
  };

  const handleSaveRequirement = async (updated: RequirementItem) => {
    const next = activeProject.requirements.map((r) => (r.id === updated.id ? updated : r));
    await updateProject(activeProject.id, { requirements: next });
    setSelectedReq(null);
    notify(`${updated.code} updated.`);
  };

  const handleDeleteRequirement = async (id: string) => {
    const next = activeProject.requirements.filter((r) => r.id !== id);
    await updateProject(activeProject.id, { requirements: next });
    setSelectedReq(null);
    notify("Requirement removed.", "info");
  };

  const handleAddScenarioAsRequirement = async (scenarioId: string) => {
    const sc = activeProject.readinessScenarios.find((s) => s.id === scenarioId);
    if (!sc) return;
    const nextNum = activeProject.requirements.length + 1;
    const newReq: RequirementItem = {
      id: `req-${Date.now()}`,
      projectId: activeProject.id,
      code: `REQ-${String(nextNum).padStart(3, "0")}`,
      title: sc.suggestedRequirementTitle || sc.scenario,
      description: sc.suggestedRequirementDescription || sc.assessment,
      sourceQuote: `Added from Readiness Simulator scenario: "${sc.scenario}"`,
      category: "Functional" as RequirementCategory,
      status: "Needs clarification" as RequirementStatus,
      priority: {
        aiSuggested: "High",
        effective: "High",
        basis: "Identified as an unaddressed scenario during requirement-readiness review.",
        factors: {
          scopeEffect: "Covers gap in operational flow.",
          technicalDependency: "Review against related requirements.",
          timelineImpact: "Evaluate effort before freezing launch scope.",
          businessImportance: "Prevents edge-case failure or support issues.",
          costImplication: "Moderate.",
          blocksOtherWork: false,
        },
      },
      explanation: sc.assessment,
      dependencies: sc.supportingRequirementCodes,
      potentialImpact: "Addresses a scenario currently marked not addressed or needing clarification.",
      acceptanceCriteria: [],
      sourceOrigin: "readiness-scenario",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updatedScenarios = activeProject.readinessScenarios.map((s) =>
      s.id === scenarioId ? { ...s, addedAsRequirement: true, status: "Requires clarification" as const } : s
    );
    await updateProject(activeProject.id, {
      requirements: [...activeProject.requirements, newReq],
      readinessScenarios: updatedScenarios,
    });
    notify(`Added ${newReq.code} to requirements.`);
  };

  const handleAddStakeholder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stName.trim() || !stText.trim()) return;
    const newSt = {
      id: `st-${Date.now()}`,
      projectId: activeProject.id,
      stakeholderRole: stRole,
      stakeholderName: stName.trim(),
      topic: stTopic.trim() || "General expectation",
      statement: stText.trim(),
      priorityClaim: stPriority,
      createdAt: new Date().toISOString(),
    };
    await updateProject(activeProject.id, {
      stakeholderStatements: [...activeProject.stakeholderStatements, newSt],
    });
    setStName("");
    setStTopic("");
    setStText("");
    notify("Stakeholder statement recorded.");
  };

  return (
    <div>
      <PageHeader
        title={tab === "readiness" ? "Validate — Readiness" : "Understand & Analyse"}
        description={
          tab === "readiness"
            ? `${activeProject.name} — Review realistic project scenarios to verify requirement coverage before finalising the brief.`
            : `${activeProject.name} — Inspect context, trace extracted requirements to verbatim source text, and uncover hidden risks.`
        }
        actions={
          <button
            type="button"
            disabled={reanalysing}
            onClick={async () => {
              setReanalysing(true);
              await reanalyse(activeProject.id);
              setReanalysing(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${reanalysing ? "animate-spin" : ""}`} />
            Reanalyse project
          </button>
        }
      />

      <WorkflowStepper current={tab === "readiness" ? "validate" : tab === "summary" ? "understand" : "analyse"} />

      {/* Sub-navigation tabs (shown only for Understand & Analyse; Validate shows Readiness exclusively) */}
      {tab !== "readiness" ? (
        <div className="mb-5 overflow-x-auto border-b border-border">
          <div className="flex items-center gap-1 min-w-max">
            {tabs.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`relative flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                    active ? "text-accent" : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {t.label}
                  {typeof t.count === "number" && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10.5px] tabular-nums ${
                        active ? "bg-accent-soft text-accent" : "bg-surface-muted text-ink-muted"
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                  {active && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mb-5 border-b border-border pb-2.5">
          <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-accent">
            Readiness
            <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10.5px] tabular-nums text-accent">
              {activeProject.readinessScenarios.length}
            </span>
          </span>
        </div>
      )}

      {/* TAB 1: How we understood this request */}
      {tab === "summary" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <section className="rounded-md border border-border bg-surface p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-ink">How we understood this request</h2>
                {editingSummary ? (
                  <button
                    type="button"
                    onClick={handleSaveSummary}
                    className="inline-flex items-center gap-1 rounded bg-ink px-2.5 py-1 text-xs font-medium text-surface"
                  >
                    <Save className="h-3 w-3" />
                    Save
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingSummary(true)}
                    className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit interpretation
                  </button>
                )}
              </div>

              {editingSummary ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-ink-secondary mb-1">
                      Stated Objective
                    </label>
                    <textarea
                      rows={2}
                      value={objectiveDraft}
                      onChange={(e) => setObjectiveDraft(e.target.value)}
                      className="w-full rounded border border-border bg-canvas p-2.5 text-[13px] text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-secondary mb-1">
                      Understanding Narrative
                    </label>
                    <textarea
                      rows={4}
                      value={summaryDraft}
                      onChange={(e) => setSummaryDraft(e.target.value)}
                      className="w-full rounded border border-border bg-canvas p-2.5 text-[13px] text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-[13.5px] leading-relaxed text-ink-secondary">
                  <p className="text-ink font-medium">{activeProject.understanding.statedObjective}</p>
                  <p>{activeProject.understanding.summaryNarrative}</p>
                </div>
              )}

              <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border pt-4 text-[13px]">
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Identified Domain
                  </dt>
                  <dd className="mt-1 text-ink font-medium">{activeProject.understanding.domain}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Target Audience
                  </dt>
                  <dd className="mt-1 text-ink">{activeProject.understanding.targetAudience}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Stakeholders Identified
                  </dt>
                  <dd className="mt-1 text-ink-secondary space-y-0.5">
                    {activeProject.understanding.stakeholders.map((s) => (
                      <div key={s}>• {s}</div>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Explicitly Stated Constraints
                  </dt>
                  <dd className="mt-1 text-ink-secondary space-y-0.5">
                    {activeProject.understanding.explicitConstraints.length
                      ? activeProject.understanding.explicitConstraints.map((c) => <div key={c}>• {c}</div>)
                      : "None explicitly stated."}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Explicit facts vs Provisional interpretations */}
            <section className="rounded-md border border-border bg-surface overflow-hidden">
              <div className="border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold text-ink">
                  Explicit Information vs. Interpretations
                </h2>
                <p className="text-xs text-ink-muted">
                  Interpretations are never promoted to confirmed requirements without client approval.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-canvas/70 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Statement & Note</th>
                      <th className="px-4 py-2.5">Source Excerpt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-[12.5px]">
                    {activeProject.understanding.explicitVsInterpretation.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-3 whitespace-nowrap align-top">
                          <StatusBadge
                            status={item.type === "Explicit fact" ? "Explicitly stated" : "Provisional interpretation"}
                          />
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="font-medium text-ink">{item.statement}</div>
                          <div className="text-ink-muted mt-0.5">{item.note}</div>
                        </td>
                        <td className="px-4 py-3 align-top italic text-ink-secondary max-w-xs">
                          &ldquo;{item.sourceExcerpt}&rdquo;
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Right rail: Verbatim original request + Deterministic Validation Gate */}
          <aside className="space-y-5 h-fit">
            <div className="rounded-md border border-border bg-surface p-5">
              <h2 className="text-sm font-semibold text-ink">Original Client Request</h2>
              <p className="mt-0.5 text-xs text-ink-muted">Preserved verbatim as submitted.</p>
              <div className="mt-3 rounded border border-border bg-canvas p-3.5 text-[12.5px] leading-relaxed text-ink-secondary whitespace-pre-wrap max-h-[380px] overflow-y-auto">
                {activeProject.originalRequest}
              </div>
            </div>

            {(() => {
              const report = activeProject.validationReport ?? validateProjectAnalysis(activeProject);
              return (
                <div className="rounded-md border border-border bg-surface p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Deterministic Validation
                    </h2>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10.5px] font-medium ${
                        report.passed
                          ? "border-status-success-border bg-status-success-bg text-status-success"
                          : "border-status-warning-border bg-status-warning-bg text-status-warning"
                      }`}
                    >
                      {report.traceabilityScore}% traced
                    </span>
                  </div>
                  <ul className="space-y-2 text-[11.5px]">
                    {report.checks.map((c) => (
                      <li key={c.id} className="flex items-start gap-2">
                        <span
                          className={`mt-1 h-1.5 w-1.5 rounded-full shrink-0 ${
                            c.passed ? "bg-status-success" : "bg-status-warning"
                          }`}
                        />
                        <div>
                          <div className="font-medium text-ink">{c.label}</div>
                          <div className="text-ink-muted leading-snug">{c.detail}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}
          </aside>
        </div>
      )}

      {/* TAB 2: Requirements Table */}
      {tab === "requirements" && (
        <div className="space-y-4">
          {/* Organizer 3-tier status summary */}
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                {
                  key: "Confirmed",
                  label: "Confirmed / Explicit",
                  count: activeProject.requirements.filter((r) => getOrganizerStatus(r.status) === "Confirmed").length,
                  cls: "border-status-success-border bg-status-success-bg/50 text-status-success",
                },
                {
                  key: "Unclear",
                  label: "Unclear / Needs Review",
                  count: activeProject.requirements.filter((r) => getOrganizerStatus(r.status) === "Unclear").length,
                  cls: "border-status-warning-border bg-status-warning-bg/50 text-status-warning",
                },
                {
                  key: "Missing",
                  label: "Missing Information",
                  count:
                    activeProject.requirements.filter((r) => getOrganizerStatus(r.status) === "Missing").length +
                    activeProject.missingItems.filter((m) => !m.resolved).length,
                  cls: "border-status-info-border bg-status-info-bg/50 text-status-info",
                },
              ] as const
            ).map((card) => (
              <div key={card.key} className={`rounded-md border px-3.5 py-2.5 ${card.cls}`}>
                <div className="text-[11px] font-medium uppercase tracking-wider opacity-85">{card.label}</div>
                <div className="text-xl font-semibold tabular-nums mt-0.5">{card.count}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by category"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  Status: {s}
                </option>
              ))}
            </select>
            <span className="text-xs text-ink-muted">
              Showing {filteredReqs.length} of {activeProject.requirements.length} requirements · Click any row to inspect & edit
            </span>
          </div>

          <div className="rounded-md border border-border bg-surface overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-canvas/70 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-2.5">ID</th>
                  <th className="px-4 py-2.5">Requirement</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Priority</th>
                  <th className="px-4 py-2.5">Deps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[13px]">
                {filteredReqs.map((req) => (
                  <tr
                    key={req.id}
                    onClick={() => setSelectedReq(req)}
                    className="cursor-pointer hover:bg-canvas/80 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-[11.5px] text-ink-muted whitespace-nowrap">
                      {req.code}
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <div className="font-medium text-ink">{req.title}</div>
                      <div className="text-[11.5px] text-ink-muted mt-0.5 italic line-clamp-1">
                        &ldquo;{req.sourceQuote}&rdquo;
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary whitespace-nowrap">
                      {req.category}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <PriorityBadge priority={req.priority.effective} />
                        {req.priority.userConfirmed && (
                          <span className="text-[10px] text-accent font-medium">confirmed</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {req.dependencies.length > 0 ? req.dependencies.join(", ") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Ambiguities */}
      {tab === "ambiguities" && (
        <div className="space-y-3">
          {activeProject.ambiguities.length === 0 ? (
            <div className="rounded-md border border-border bg-surface p-8 text-center text-sm text-ink-secondary">
              No ambiguous statements flagged.
            </div>
          ) : (
            activeProject.ambiguities.map((amb) => (
              <div key={amb.id} className="rounded-md border border-border bg-surface p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <blockquote className="text-[13.5px] font-medium text-ink italic">
                    &ldquo;{amb.originalSentence}&rdquo;
                  </blockquote>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = activeProject.ambiguities.map((a) =>
                        a.id === amb.id ? { ...a, resolved: !a.resolved } : a
                      );
                      await updateProject(activeProject.id, { ambiguities: next });
                    }}
                    className={`rounded border px-2.5 py-1 text-xs font-medium ${
                      amb.resolved
                        ? "border-status-success-border bg-status-success-bg text-status-success"
                        : "border-border bg-surface text-ink hover:bg-surface-muted"
                    }`}
                  >
                    {amb.resolved ? "Resolved" : "Mark resolved"}
                  </button>
                </div>
                <p className="text-[13px] text-ink-secondary">{amb.whyAmbiguous}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border text-[12.5px]">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
                      Possible Interpretations
                    </div>
                    <ul className="space-y-1 text-ink-secondary list-disc pl-4">
                      {amb.possibleInterpretations.map((i, idx) => (
                        <li key={idx}>{i}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
                      Suggested Clarification Question
                    </div>
                    <p className="text-ink">{amb.suggestedQuestion}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: Missing Info */}
      {tab === "missing" && (
        <div className="rounded-md border border-border bg-surface overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-canvas/70 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-2.5">Topic</th>
                <th className="px-4 py-2.5">Gap Type</th>
                <th className="px-4 py-2.5">Why It Matters & Decision Needed</th>
                <th className="px-4 py-2.5">Priority</th>
                <th className="px-4 py-2.5 text-right">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[13px]">
              {activeProject.missingItems.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 font-medium text-ink align-top">{m.topic}</td>
                  <td className="px-4 py-3 whitespace-nowrap align-top">
                    <span className="rounded border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                      {m.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top max-w-md">
                    <div className="text-ink-secondary">{m.whyItMatters}</div>
                    <div className="mt-1 text-xs text-ink font-medium">Decision: {m.decisionNeeded}</div>
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <PriorityBadge priority={m.priority} />
                  </td>
                  <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={async () => {
                        const next = activeProject.missingItems.map((item) =>
                          item.id === m.id ? { ...item, resolved: !item.resolved } : item
                        );
                        await updateProject(activeProject.id, { missingItems: next });
                      }}
                      className={`rounded border px-2.5 py-1 text-xs font-medium ${
                        m.resolved
                          ? "border-status-success-border bg-status-success-bg text-status-success"
                          : "border-border bg-surface text-ink hover:bg-surface-muted"
                      }`}
                    >
                      {m.resolved ? "Resolved" : "Mark resolved"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: Contradictions */}
      {tab === "contradictions" && (
        <div className="space-y-4">
          {activeProject.contradictions.length === 0 ? (
            <div className="rounded-md border border-border bg-surface p-8 text-center text-sm text-ink-secondary">
              No conflicting statements detected in this request. BriefReady does not manufacture contradictions.
            </div>
          ) : (
            activeProject.contradictions.map((con) => (
              <div
                key={con.id}
                className="rounded-md border border-status-critical-border bg-surface p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-status-critical" />
                    <h3 className="text-sm font-semibold text-ink">{con.title}</h3>
                    <PriorityBadge priority={con.severity} />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = activeProject.contradictions.map((c) =>
                        c.id === con.id ? { ...c, resolved: !c.resolved } : c
                      );
                      await updateProject(activeProject.id, { contradictions: next });
                    }}
                    className={`rounded border px-2.5 py-1 text-xs font-medium ${
                      con.resolved
                        ? "border-status-success-border bg-status-success-bg text-status-success"
                        : "border-border bg-surface text-ink hover:bg-surface-muted"
                    }`}
                  >
                    {con.resolved ? "Resolved" : "Mark resolved"}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded border border-border bg-canvas p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
                      Statement A · {con.sourceA}
                    </div>
                    <p className="text-[12.5px] italic text-ink">&ldquo;{con.statementA}&rdquo;</p>
                  </div>
                  <div className="rounded border border-border bg-canvas p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
                      Statement B · {con.sourceB}
                    </div>
                    <p className="text-[12.5px] italic text-ink">&ldquo;{con.statementB}&rdquo;</p>
                  </div>
                </div>
                <p className="text-[13px] text-ink-secondary leading-relaxed">{con.explanation}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 6: Assumptions & Hidden Risks */}
      {tab === "assumptions" && (
        <div className="space-y-3">
          <div className="rounded border border-status-info-border bg-status-info-bg px-3.5 py-2.5 text-xs text-status-info">
            Assumptions are strictly separated from confirmed requirements until validated by a stakeholder.
          </div>
          {activeProject.assumptions.map((a) => (
            <div key={a.id} className="rounded-md border border-border bg-surface p-4 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 text-status-warning shrink-0 mt-0.5" />
                  <h3 className="text-[13.5px] font-semibold text-ink">{a.assumption}</h3>
                </div>
                <select
                  aria-label="Assumption validation status"
                  value={a.status}
                  onChange={async (e) => {
                    const next = activeProject.assumptions.map((item) =>
                      item.id === a.id
                        ? { ...item, status: e.target.value as "Unvalidated" | "Confirmed" | "Invalidated" }
                        : item
                    );
                    await updateProject(activeProject.id, { assumptions: next });
                  }}
                  className="rounded border border-border bg-canvas px-2 py-1 text-xs text-ink"
                >
                  <option value="Unvalidated">Unvalidated</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Invalidated">Invalidated</option>
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-border text-[12px]">
                <div>
                  <span className="font-semibold text-ink-muted block uppercase text-[10.5px]">Why it exists</span>
                  <span className="text-ink-secondary">{a.whyItExists}</span>
                </div>
                <div>
                  <span className="font-semibold text-ink-muted block uppercase text-[10.5px]">If incorrect</span>
                  <span className="text-ink-secondary">{a.consequenceIfIncorrect}</span>
                </div>
                <div>
                  <span className="font-semibold text-ink-muted block uppercase text-[10.5px]">Validation question</span>
                  <span className="text-ink">{a.validationQuestion}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 7: Readiness Simulator */}
      {tab === "readiness" && (
        <div className="space-y-4">
          <div className="rounded border border-border bg-surface-muted/70 px-3.5 py-2.5 text-xs text-ink-secondary">
            <strong>Note:</strong> This is a project requirement-readiness exercise to check edge-case coverage—not a simulation of finished software.
          </div>
          <div className="rounded-md border border-border bg-surface overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-canvas/70 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-2.5">Scenario</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Assessment & Supporting Reqs</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[13px]">
                {activeProject.readinessScenarios.map((sc) => (
                  <tr key={sc.id}>
                    <td className="px-4 py-3 align-top">
                      <div className="font-medium text-ink">{sc.scenario}</div>
                      <div className="text-[11px] text-ink-muted mt-0.5">{sc.category}</div>
                    </td>
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      <StatusBadge status={sc.status} />
                    </td>
                    <td className="px-4 py-3 align-top max-w-md">
                      <p className="text-ink-secondary text-[12.5px] leading-relaxed">{sc.assessment}</p>
                      {sc.supportingRequirementCodes.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {sc.supportingRequirementCodes.map((code) => (
                            <span
                              key={code}
                              className="rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[10.5px] text-ink"
                            >
                              {code}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      {sc.addedAsRequirement ? (
                        <span className="inline-flex items-center gap-1 text-xs text-status-success font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Added
                        </span>
                      ) : sc.status !== "Covered" ? (
                        <button
                          type="button"
                          onClick={() => handleAddScenarioAsRequirement(sc.id)}
                          className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                        >
                          <Plus className="h-3 w-3" />
                          Add requirement
                        </button>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 8: Multi-Stakeholder Conflict Detector */}
      {tab === "stakeholders" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {activeProject.stakeholderConflicts.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold text-ink">Identified Stakeholder Conflicts</h2>
                {activeProject.stakeholderConflicts.map((cf) => (
                  <div key={cf.id} className="rounded-md border border-status-critical-border bg-surface p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={cf.status} />
                        <span className="text-sm font-semibold text-ink">{cf.topic}</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = activeProject.stakeholderConflicts.map((c) =>
                            c.id === cf.id ? { ...c, status: c.status === "Open" ? "Resolved" as const : "Open" as const } : c
                          );
                          await updateProject(activeProject.id, { stakeholderConflicts: next });
                        }}
                        className="rounded border border-border px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                      >
                        {cf.status === "Open" ? "Mark resolved" : "Reopen"}
                      </button>
                    </div>
                    <p className="text-[12.5px] text-ink-secondary">{cf.summary}</p>
                    <p className="text-xs text-ink">
                      <strong>Decision required:</strong> {cf.decisionRequired}
                    </p>
                  </div>
                ))}
              </section>
            )}

            <section className="rounded-md border border-border bg-surface overflow-hidden">
              <div className="border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold text-ink">Recorded Stakeholder Expectations</h2>
              </div>
              {activeProject.stakeholderStatements.length === 0 ? (
                <div className="p-6 text-center text-xs text-ink-muted">
                  No stakeholder statements recorded yet. Add expectations from business owners, PMs, customers, or devs.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {activeProject.stakeholderStatements.map((st) => (
                    <li key={st.id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="text-xs font-semibold text-ink">
                          {st.stakeholderName}{" "}
                          <span className="font-normal text-ink-muted">· {st.stakeholderRole}</span>
                        </div>
                        <PriorityBadge priority={st.priorityClaim} />
                      </div>
                      <div className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">
                        {st.topic}
                      </div>
                      <p className="text-[13px] italic text-ink-secondary">&ldquo;{st.statement}&rdquo;</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <form onSubmit={handleAddStakeholder} className="rounded-md border border-border bg-surface p-4 space-y-3 h-fit">
            <h2 className="text-sm font-semibold text-ink">Record Stakeholder Statement</h2>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Role</label>
              <select
                value={stRole}
                onChange={(e) => setStRole(e.target.value)}
                className="w-full rounded border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
              >
                <option>Business owner</option>
                <option>Project manager</option>
                <option>Customer</option>
                <option>Development team</option>
                <option>Operations</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Name</label>
              <input
                type="text"
                required
                value={stName}
                onChange={(e) => setStName(e.target.value)}
                placeholder="e.g., Operations Lead"
                className="w-full rounded border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Topic</label>
              <input
                type="text"
                value={stTopic}
                onChange={(e) => setStTopic(e.target.value)}
                placeholder="e.g., Launch deadline"
                className="w-full rounded border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Priority claim</label>
              <select
                value={stPriority}
                onChange={(e) => setStPriority(e.target.value as PriorityLevel)}
                className="w-full rounded border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Original statement</label>
              <textarea
                rows={3}
                required
                value={stText}
                onChange={(e) => setStText(e.target.value)}
                placeholder="Enter what the stakeholder stated..."
                className="w-full rounded border border-border bg-canvas px-2.5 py-2 text-xs text-ink"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-ink py-2 text-xs font-medium text-surface hover:opacity-90"
            >
              Add statement
            </button>
          </form>
        </div>
      )}

      <RequirementDrawer
        requirement={selectedReq}
        onClose={() => setSelectedReq(null)}
        onSave={handleSaveRequirement}
        onDelete={handleDeleteRequirement}
      />
    </div>
  );
}

export default function UnderstandPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-md bg-surface-muted animate-pulse" />}>
      <UnderstandContent />
    </Suspense>
  );
}
