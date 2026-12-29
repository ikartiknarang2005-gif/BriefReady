import {
  DeliverableChecklistItem,
  Project,
  RequirementStatus,
  ValidationReport,
} from "@/lib/types";

export type OrganizerStatus = "Confirmed" | "Unclear" | "Missing";

export function getOrganizerStatus(status: RequirementStatus): OrganizerStatus {
  switch (status) {
    case "Confirmed":
    case "Explicitly stated":
      return "Confirmed";
    case "Missing information":
      return "Missing";
    case "Ambiguous":
    case "Needs clarification":
    case "Contradictory":
    case "Provisional interpretation":
    case "Rejected":
    default:
      return "Unclear";
  }
}

export function normalizeWhitespace(str: string): string {
  return str.replace(/\s+/g, " ").trim().toLowerCase();
}

export function quoteExistsInSource(sourceQuote: string, originalRequest: string): boolean {
  const q = normalizeWhitespace(sourceQuote);
  const src = normalizeWhitespace(originalRequest);
  if (!q || !src) return false;
  if (src.includes(q)) return true;
  // Handle ellipsis quotes joined from same paragraph
  const parts = q.split(/\.{3}|…/).map((p) => p.trim()).filter((p) => p.length >= 10);
  if (parts.length > 0 && parts.every((p) => src.includes(p))) return true;
  return false;
}

export function buildDeliverablesChecklist(
  project: Pick<Project, "requirements" | "understanding" | "finalBrief">
): DeliverableChecklistItem[] {
  const existingMap = new Map<string, DeliverableChecklistItem>();
  for (const item of project.finalBrief?.deliverablesChecklist ?? []) {
    const key = item.linkedRequirementCode || item.title.toLowerCase();
    existingMap.set(key, item);
  }

  const candidateReqs = project.requirements.filter(
    (r) =>
      r.category === "Deliverable" ||
      r.category === "Functional" ||
      r.category === "Design and UX" ||
      r.category === "Non-functional"
  );

  const generated: DeliverableChecklistItem[] = candidateReqs.map((r) => {
    const existing = existingMap.get(r.code);
    const derivedStatus: DeliverableChecklistItem["status"] =
      r.status === "Rejected"
        ? "Excluded"
        : r.status === "Confirmed" || r.status === "Explicitly stated"
        ? "Confirmed"
        : "To be confirmed";

    return {
      id: existing?.id ?? `del-${r.code.toLowerCase()}`,
      title: existing?.title ?? r.title,
      status: derivedStatus,
      completed: existing?.completed ?? false,
      linkedRequirementCode: r.code,
      sourceQuote: r.sourceQuote,
      note:
        derivedStatus === "To be confirmed"
          ? `Linked requirement is currently "${r.status}". Confirm before starting delivery.`
          : derivedStatus === "Excluded"
          ? "Explicitly rejected or excluded from this phase."
          : undefined,
    };
  });

  // Preserve any custom checklist items manually added by the user
  const custom = (project.finalBrief?.deliverablesChecklist ?? []).filter(
    (item) => !item.linkedRequirementCode
  );

  return [...generated, ...custom];
}

export function validateProjectAnalysis(project: Project): ValidationReport {
  const checks: ValidationReport["checks"] = [];

  // 1. Verbatim source traceability check
  const clientReqs = project.requirements.filter((r) => r.sourceOrigin === "client-request");
  const matchedQuotes = clientReqs.filter((r) =>
    quoteExistsInSource(r.sourceQuote, project.originalRequest)
  );
  const traceabilityScore =
    clientReqs.length > 0 ? Math.round((matchedQuotes.length / clientReqs.length) * 100) : 100;

  checks.push({
    id: "chk-traceability",
    label: "Verbatim source traceability",
    passed: traceabilityScore === 100,
    detail:
      clientReqs.length === 0
        ? "No client-request requirements to trace."
        : `${matchedQuotes.length}/${clientReqs.length} client-request requirements contain quotes verified verbatim in the original request (${traceabilityScore}%).`,
  });

  // 2. Unique IDs and requirement codes
  const codes = new Set<string>();
  const ids = new Set<string>();
  let dupCount = 0;
  for (const r of project.requirements) {
    if (codes.has(r.code) || ids.has(r.id)) dupCount++;
    codes.add(r.code);
    ids.add(r.id);
  }
  checks.push({
    id: "chk-unique",
    label: "Unique requirement identifiers",
    passed: dupCount === 0,
    detail: dupCount === 0 ? "All requirement codes and IDs are unique." : `${dupCount} duplicate identifier(s) found.`,
  });

  // 3. Valid dependency graph (no dangling or self references)
  let badDeps = 0;
  for (const r of project.requirements) {
    for (const d of r.dependencies) {
      if (d === r.code || !codes.has(d)) badDeps++;
    }
  }
  checks.push({
    id: "chk-deps",
    label: "Dependency reference integrity",
    passed: badDeps === 0,
    detail:
      badDeps === 0
        ? "All inter-requirement dependency links reference valid requirement codes."
        : `${badDeps} dangling or self-referencing dependency link(s) detected.`,
  });

  // 4. Priority explanation completeness
  const missingBasis = project.requirements.filter((r) => !r.priority?.basis?.trim()).length;
  checks.push({
    id: "chk-priority",
    label: "Priority justification coverage",
    passed: missingBasis === 0,
    detail:
      missingBasis === 0
        ? "Every requirement includes an explicit rationale for its priority level."
        : `${missingBasis} requirement(s) lack a priority rationale.`,
  });

  // 5. Non-empty original request preserved
  checks.push({
    id: "chk-original",
    label: "Original client request preserved",
    passed: project.originalRequest.trim().length >= 10,
    detail:
      project.originalRequest.trim().length >= 10
        ? `Original request preserved verbatim (${project.originalRequest.length} chars).`
        : "Original request text is missing or unexpectedly short.",
  });

  // 6. No unresolved requirement accidentally included in Confirmed Functional Brief section
  const confirmedFuncSection = project.finalBrief?.sections.find((s) => s.id === "sec-functional");
  const leakedUnresolved = project.requirements.filter(
    (r) =>
      ["Ambiguous", "Needs clarification", "Missing information", "Contradictory"].includes(r.status) &&
      confirmedFuncSection?.content.includes(`[${r.code}]`)
  );
  checks.push({
    id: "chk-brief-separation",
    label: "Brief confirmed vs. unresolved separation",
    passed: leakedUnresolved.length === 0,
    detail:
      leakedUnresolved.length === 0
        ? "No unresolved requirements appear inside the Confirmed Functional Requirements section."
        : `${leakedUnresolved.length} unresolved requirement(s) detected in confirmed section: ${leakedUnresolved.map((r) => r.code).join(", ")}.`,
  });

  return {
    checkedAt: new Date().toISOString(),
    passed: checks.every((c) => c.passed),
    traceabilityScore,
    checks,
  };
}
