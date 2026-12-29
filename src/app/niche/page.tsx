"use client";

import React, { useState } from "react";
import { ExternalLink, Check, Save, Search } from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { EmptyProjectState, PageHeader, StatusBadge } from "@/components/ui";
import { RecommendationBucket } from "@/lib/types";

const BUCKETS: RecommendationBucket[] = [
  "Essential market capabilities",
  "High-value improvements",
  "Differentiation opportunities",
  "Optional future features",
  "Not recommended or deferred",
];

export default function NicheIntelligencePage() {
  const { activeProject, updateProject, runLiveResearch, providers, notify, loading } = useWorkspace();
  const [editingProfile, setEditingProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);

  if (loading) return <div className="h-64 rounded-md bg-surface-muted animate-pulse" />;
  if (!activeProject) {
    return (
      <>
        <PageHeader title="Niche Intelligence" />
        <EmptyProjectState />
      </>
    );
  }

  const { niche } = activeProject;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Niche Intelligence & Outcome Planner"
        description="Understand the project niche, compare market evidence transparently, explore opportunities, and choose between three alternative project scopes."
        badge={
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${
              niche.researchMode === "live"
                ? "border-status-success-border bg-status-success-bg text-status-success"
                : "border-status-warning-border bg-status-warning-bg text-status-warning"
            }`}
          >
            {niche.researchMode === "live" ? "Live Tavily research" : "Demonstration dataset"}
          </span>
        }
      />

      {/* Live Tavily Research trigger */}
      <section className="rounded-md border border-border bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
              Live Market Research ({providers?.searchConfigured ? providers.searchProvider : "Not configured"})
            </h2>
            <p className="text-[13px] text-ink-secondary mt-1">
              Searches public market sources using sanitized niche keywords only — confidential client text is never sent.
            </p>
          </div>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setResearchError(null);
            setSearching(true);
            const res = await runLiveResearch(activeProject.id, searchQuery.trim() || undefined);
            setSearching(false);
            if (res.error) setResearchError(res.error);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Optional custom query (default: ${niche.profile.category} ${niche.profile.geographicalMarket !== "To be confirmed" ? niche.profile.geographicalMarket : ""})`}
            className="flex-1 min-h-[46px] rounded-md border border-border-strong bg-canvas px-4 py-2.5 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-surface hover:opacity-90 disabled:opacity-60 shrink-0"
          >
            <Search className={`h-4 w-4 ${searching ? "animate-pulse" : ""}`} />
            {searching ? "Searching…" : "Run live research"}
          </button>
        </form>
        {researchError && (
          <div className="rounded border border-status-critical-border bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
            {researchError}
          </div>
        )}
      </section>

      {/* Step 1: Niche Understanding */}
      <section className="rounded-md border border-border bg-surface p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">1. Niche Understanding</h2>
            <p className="text-xs text-ink-muted">Correct any detected category, audience, or market assumption.</p>
          </div>
          <button
            type="button"
            onClick={() => setEditingProfile(!editingProfile)}
            className="rounded border border-border px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            {editingProfile ? "Done" : "Edit niche"}
          </button>
        </div>

        {editingProfile ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {(
              [
                ["category", "Project category"],
                ["subcategory", "Subcategory"],
                ["targetAudience", "Target audience"],
                ["geographicalMarket", "Geographical market"],
                ["businessModel", "Business model"],
                ["mainObjective", "Main objective"],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block font-medium text-ink-secondary mb-1">{label}</label>
                <input
                  type="text"
                  value={niche.profile[field]}
                  onChange={(e) =>
                    updateProject(activeProject.id, {
                      niche: {
                        ...niche,
                        profile: { ...niche.profile, [field]: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink"
                />
              </div>
            ))}
            <div className="md:col-span-2 lg:col-span-3 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingProfile(false);
                  notify("Niche profile saved.");
                }}
                className="inline-flex items-center gap-1 rounded bg-ink px-3 py-1.5 text-xs font-medium text-surface"
              >
                <Save className="h-3 w-3" /> Save profile
              </button>
            </div>
          </div>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[13px]">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Category</dt>
              <dd className="mt-0.5 font-medium text-ink">{niche.profile.category}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Subcategory</dt>
              <dd className="mt-0.5 text-ink">{niche.profile.subcategory}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Market</dt>
              <dd className="mt-0.5 text-ink">{niche.profile.geographicalMarket}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Audience</dt>
              <dd className="mt-0.5 text-ink-secondary">{niche.profile.targetAudience}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Business Model</dt>
              <dd className="mt-0.5 text-ink-secondary">{niche.profile.businessModel}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Objective</dt>
              <dd className="mt-0.5 text-ink-secondary">{niche.profile.mainObjective}</dd>
            </div>
          </dl>
        )}
      </section>

      {/* Step 2: Market Research Sources */}
      <section className="rounded-md border border-border bg-surface overflow-hidden">
        <div className="border-b border-border px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">2. Market Research Sources</h2>
            <p className="text-xs text-ink-muted">
              Timestamp: {new Date(niche.lastResearchedAt).toLocaleString("en-GB")} · Unavailable sources are marked explicitly.
            </p>
          </div>
        </div>
        <div className="divide-y divide-border">
          {niche.sources.map((src) => (
            <div key={src.id} className="p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[13.5px] font-semibold text-ink">{src.name}</h3>
                  <StatusBadge status={src.status} />
                  <span className="rounded border border-border bg-canvas px-1.5 py-0.5 text-[10.5px] text-ink-muted">
                    {src.evidenceType}
                  </span>
                </div>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                >
                  Source <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <p className="text-[12.5px] text-ink-secondary">{src.summary}</p>
              {src.publicCapabilities.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {src.publicCapabilities.map((cap) => (
                    <span
                      key={cap}
                      className="rounded border border-border bg-surface-muted px-2 py-0.5 text-[11px] text-ink"
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              )}
              {src.customerComplaints.length > 0 && (
                <p className="text-[11.5px] text-status-warning">
                  <strong>Observed complaints:</strong> {src.customerComplaints.join(" · ")}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Step 3 & 4: Competitive Matrix & Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-md border border-border bg-surface overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-ink">3. Competitive Analysis Matrix</h2>
            <p className="text-xs text-ink-muted">Distinguishes observed facts, public claims, interpretations, and recommendations.</p>
          </div>
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-border bg-canvas/70 text-[10.5px] font-medium uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-2">Finding</th>
                <th className="px-4 py-2">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {niche.competitiveMatrix.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{row.capability}</div>
                    <div className="text-ink-secondary mt-0.5">{row.notes}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap align-top">
                    <div className="rounded border border-border bg-surface-muted px-2 py-0.5 text-[10.5px] font-medium text-ink-secondary inline-block">
                      {row.evidenceType}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-md border border-border bg-surface overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-ink">4. Potential Opportunities</h2>
            <p className="text-xs text-ink-muted">Labelled as potential opportunities requiring validation, not proven market gaps.</p>
          </div>
          <div className="divide-y divide-border">
            {niche.opportunities.map((opp) => (
              <div key={opp.id} className="p-4 space-y-1.5 text-[12.5px]">
                <h3 className="font-semibold text-ink">{opp.title}</h3>
                <p className="text-ink-secondary">{opp.description}</p>
                <p className="text-[11.5px] text-ink-muted">
                  <strong>Value:</strong> {opp.potentialValue} · <strong>Needs validation:</strong> {opp.needsValidation}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Step 5: Priority-based Outcome Recommendations */}
      <section className="rounded-md border border-border bg-surface p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">5. Priority-Based Outcome Recommendations</h2>
          <p className="text-xs text-ink-muted">
            No recommendation automatically becomes a confirmed requirement. Explicitly accept, reject, or leave pending.
          </p>
        </div>
        <div className="space-y-4">
          {BUCKETS.map((bucket) => {
            const recs = niche.recommendations.filter((r) => r.bucket === bucket);
            if (recs.length === 0) return null;
            return (
              <div key={bucket} className="space-y-2">
                <h3 className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-muted border-b border-border pb-1">
                  {bucket}
                </h3>
                <div className="divide-y divide-border">
                  {recs.map((rec) => (
                    <div key={rec.id} className="py-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="space-y-1 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-medium text-ink">{rec.title}</span>
                          <StatusBadge status={rec.decision} />
                        </div>
                        <p className="text-[12.5px] text-ink-secondary">{rec.description}</p>
                        <p className="text-[11.5px] text-ink-muted">
                          <strong>Rationale:</strong> {rec.rationale} · <strong>Trade-off:</strong> {rec.tradeOffs}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(["Accepted", "Rejected", "Pending"] as const).map((dec) => (
                          <button
                            key={dec}
                            type="button"
                            onClick={async () => {
                              const nextRecs = niche.recommendations.map((r) =>
                                r.id === rec.id ? { ...r, decision: dec } : r
                              );
                              await updateProject(activeProject.id, {
                                niche: { ...niche, recommendations: nextRecs },
                              });
                              notify(`Marked "${rec.title}" as ${dec}.`);
                            }}
                            className={`rounded border px-2.5 py-1 text-[11px] font-medium ${
                              rec.decision === dec
                                ? "border-accent bg-accent-soft text-accent"
                                : "border-border bg-surface text-ink-secondary hover:bg-surface-muted"
                            }`}
                          >
                            {dec === "Accepted" ? "Accept" : dec === "Rejected" ? "Reject" : "Pending"}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 6: Three Alternative Project Scopes */}
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">6. Alternative Project Scopes</h2>
          <p className="text-xs text-ink-muted">Select your preferred target scope direction. This informs the Final Brief scope summary.</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {niche.scopeAlternatives.map((alt) => {
            const selected = niche.selectedScopeKey === alt.key;
            return (
              <div
                key={alt.id}
                className={`flex flex-col rounded-md border p-5 bg-surface ${
                  selected ? "border-accent ring-1 ring-accent-border" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[14.5px] font-semibold text-ink">{alt.name}</h3>
                    <p className="text-xs text-ink-muted mt-0.5">{alt.subtitle}</p>
                  </div>
                  {alt.recommended && (
                    <span className="rounded border border-accent-border bg-accent-soft px-2 py-0.5 text-[10.5px] font-medium text-accent shrink-0">
                      Recommended
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-3 flex-1 text-[12px]">
                  <div>
                    <div className="font-semibold text-ink mb-1">Proposed capabilities</div>
                    <ul className="space-y-1 text-ink-secondary list-disc pl-4">
                      {alt.proposedCapabilities.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-ink mb-1">Excluded</div>
                    <p className="text-ink-muted">{alt.excludedCapabilities.join(", ")}</p>
                  </div>
                  <div className="pt-2 border-t border-border text-[11.5px] space-y-1">
                    <div>
                      <span className="text-ink-muted">Complexity: </span>
                      <span className="font-medium text-ink">{alt.relativeComplexity}</span>
                      <span className="text-ink-muted"> · Timeline: </span>
                      <span className="font-medium text-ink">{alt.estimatedTimeline}</span>
                    </div>
                    <div className="text-ink-secondary">{alt.expectedValue}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await updateProject(activeProject.id, {
                      niche: { ...niche, selectedScopeKey: alt.key },
                    });
                    notify(`Selected "${alt.name}" as project scope direction.`);
                  }}
                  className={`mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
                    selected
                      ? "bg-accent text-surface"
                      : "border border-border bg-surface text-ink hover:bg-surface-muted"
                  }`}
                >
                  {selected ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Selected scope
                    </>
                  ) : (
                    "Choose this scope"
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
