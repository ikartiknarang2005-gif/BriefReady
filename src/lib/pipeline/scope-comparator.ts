import crypto from "crypto";
import { Project, ScopeChangeItem, ScopeChangeRecord } from "@/lib/types";

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

export function compareScopeMessage(
  project: Project,
  sourceLabel: string,
  rawMessage: string
): ScopeChangeRecord {
  const now = new Date().toISOString();
  const sentences = rawMessage
    .replace(/\r\n/g, "\n")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  const items: ScopeChangeItem[] = [];

  for (const s of sentences) {
    const lower = s.toLowerCase();
    // Check overlap with existing requirements
    const matchingReq = project.requirements.find((r) => {
      const keywords = r.title
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length > 4);
      return keywords.some((kw) => lower.includes(kw));
    });

    if (/\b(remove|drop|cancel|skip|don'?t need|cut|exclude)\b/.test(lower)) {
      items.push({
        id: uid("sci"),
        changeType: "Removed requirement",
        title: s.slice(0, 80) + (s.length > 80 ? "…" : ""),
        excerpt: s,
        relatedRequirementCode: matchingReq?.code,
        impactSummary: matchingReq
          ? `Proposes removing or deferring ${matchingReq.code} (${matchingReq.title}).`
          : "Proposes removing an item from current scope — confirm exact requirement.",
        timelineImpact: "Potentially reduces delivery timeline",
        complexityImpact: "Low–Medium reduction",
        decision: "Pending",
      });
    } else if (/\b(instead|actually|change|replace|switch|rather than|push.*back|move deadline)\b/.test(lower)) {
      items.push({
        id: uid("sci"),
        changeType: "Modified requirement",
        title: s.slice(0, 80) + (s.length > 80 ? "…" : ""),
        excerpt: s,
        relatedRequirementCode: matchingReq?.code,
        impactSummary: matchingReq
          ? `Modifies baseline requirement ${matchingReq.code}. Verify downstream dependencies.`
          : "Changes an existing direction or assumption.",
        timelineImpact: "Moderate — re-estimate affected tasks",
        complexityImpact: "Medium",
        decision: "Pending",
      });
    } else if (/\b(also|add|plus|another|could we|would love|portal|b2b|integration|api|invoice|net-30|app)\b/.test(lower)) {
      const heavy = /\b(portal|b2b|erp|api|native|app|net-30|invoice|custom|multi-language|ai)\b/.test(lower);
      items.push({
        id: uid("sci"),
        changeType: heavy ? "New requirement" : "Scope expansion",
        title: s.slice(0, 80) + (s.length > 80 ? "…" : ""),
        excerpt: s,
        relatedRequirementCode: matchingReq?.code,
        impactSummary: heavy
          ? "Introduces significant new functionality outside the approved baseline scope."
          : "Expands existing scope; confirm effort before accepting.",
        timelineImpact: heavy ? "+1 to 3 weeks (risk to target launch)" : "+1 to 3 days",
        complexityImpact: heavy ? "High" : "Low–Medium",
        decision: "Pending",
      });
    } else if (/\b(conflict|urgent|must have|override|earlier)\b/.test(lower)) {
      items.push({
        id: uid("sci"),
        changeType: "Conflicting instruction",
        title: s.slice(0, 80) + (s.length > 80 ? "…" : ""),
        excerpt: s,
        relatedRequirementCode: matchingReq?.code,
        impactSummary: "May conflict with previously agreed priorities or constraints.",
        timelineImpact: "Requires stakeholder alignment",
        complexityImpact: "Medium",
        decision: "Pending",
      });
    }
  }

  if (items.length === 0) {
    items.push({
      id: uid("sci"),
      changeType: "Scope expansion",
      title: rawMessage.trim().slice(0, 80) + (rawMessage.trim().length > 80 ? "…" : ""),
      excerpt: rawMessage.trim(),
      impactSummary: "Manual review recommended — no direct keyword removal or major conflict automatically detected.",
      timelineImpact: "Requires review",
      complexityImpact: "Unknown until reviewed",
      decision: "Pending",
    });
  }

  return {
    id: uid("sc"),
    projectId: project.id,
    sourceLabel: sourceLabel.trim() || "New client message",
    rawMessage: rawMessage.trim(),
    createdAt: now,
    items,
  };
}
