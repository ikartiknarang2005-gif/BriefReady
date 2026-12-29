import crypto from "crypto";
import {
  AmbiguityItem,
  AssumptionItem,
  ClarificationItem,
  ContradictionItem,
  MissingInfoItem,
  NicheIntelligenceData,
  PriorityLevel,
  Project,
  ProjectUnderstanding,
  ReadinessScenario,
  RequirementCategory,
  RequirementItem,
  RequirementStatus,
} from "@/lib/types";
import { buildBriefSectionsFromProject } from "@/lib/sample-data";
import { buildDeliverablesChecklist, validateProjectAnalysis } from "@/lib/pipeline/validator";

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

export interface AnalyzeRequestInput {
  name: string;
  originalRequest: string;
  optionalDomain?: string;
  optionalAudience?: string;
  optionalBusinessContext?: string;
  optionalMarket?: string;
}

const VAGUE_TERMS: Array<{ pattern: RegExp; label: string; why: string; interpretations: string[]; needed: string }> = [
  {
    pattern: /\b(fast|super fast|quick|quickly|snappy|instant|real[- ]?time)\b/i,
    label: "performance / speed expectation",
    why: "Relative speed words are subjective and cannot be tested without a measurable target.",
    interpretations: [
      "Standard responsive performance (page load < 2.5s LCP on mobile 4G).",
      "Sub-second or real-time streaming SLA requiring dedicated infrastructure.",
    ],
    needed: "Measurable load time or latency target and peak traffic estimate.",
  },
  {
    pattern: /\b(modern|fresh|clean|sleek|beautiful|premium|trustworthy|nice|professional)\b/i,
    label: "visual design direction",
    why: "Aesthetic adjectives such as 'modern' or 'professional' mean different things to different stakeholders.",
    interpretations: [
      "Minimalist editorial layout using existing brand assets.",
      "Custom visual identity refresh, illustration system, and motion design.",
    ],
    needed: "Reference sites, brand guidelines, or approved style direction.",
  },
  {
    pattern: /\b(all the necessary features|necessary features|all standard features|standard features|everything needed|full features|complete features)\b/i,
    label: "undefined feature scope",
    why: "'All the necessary features' is open-ended and hides unstated expectations about catalogue, accounts, wishlist, search, coupons, reviews, and admin tools.",
    interpretations: [
      "Lean storefront core (product listing, product page, cart, checkout, order emails).",
      "Full commerce suite including accounts, wishlists, promo codes, reviews, analytics, and inventory alerts.",
    ],
    needed: "Explicit list of must-have vs. optional Phase 2 features.",
  },
  {
    pattern: /\b(good user experience|great user experience|good ux|great ux|smooth experience|best experience|easy|simple|user[- ]?friendly|intuitive|effortless)\b/i,
    label: "usability & UX expectation",
    why: "Without specifying which user journey, device priority, or measurable task flow, UX quality cannot be verified objectively.",
    interpretations: [
      "Mobile-first checkout with guest checkout, clear navigation, and accessible contrast (WCAG AA).",
      "Guided product discovery, personalized recommendations, and custom micro-interactions.",
    ],
    needed: "Priority device/audience, key conversion journey, and measurable UX acceptance criteria.",
  },
  {
    pattern: /\b(affordable|cheap|lean|reasonable budget|low cost|cost[- ]?effective)\b/i,
    label: "budget expectation",
    why: "Indicates cost sensitivity without fixing a hard ceiling or contingency.",
    interpretations: [
      "Prioritize off-the-shelf SaaS tools to keep build cost low.",
      "Fixed upper budget cap requiring strict MVP scope cuts.",
    ],
    needed: "Approved budget range and ongoing monthly SaaS fee tolerance.",
  },
  {
    pattern: /\b(as soon as possible|soon|asap|quickly|maybe|possibly|ideally|whatever|etc\.?|similar)\b/i,
    label: "open-ended timing or non-committal scope",
    why: "Leaves delivery dates, inclusion criteria, or feature boundaries undefined and unenforceable.",
    interpretations: [
      "Fixed target launch date driving strict MVP scope reduction.",
      "Flexible rollout allowing optional items to be deferred to Phase 2.",
    ],
    needed: "Exact target launch date (or milestone window) and firm Phase 1 scope boundary.",
  },
  {
    pattern: /\b(payment integration|payments|accept payments)\b/i,
    label: "unspecified payment gateway & methods",
    why: "Mentions payment integration without specifying the provider, currencies, cards/wallets, or BNPL methods.",
    interpretations: [
      "Stripe / Shopify Payments with standard cards and Apple/Google Pay.",
      "Multi-method checkout adding PayPal, BNPL (Klarna/Afterpay), or regional bank redirects.",
    ],
    needed: "Chosen payment provider, required payment methods, currencies, and refund rules.",
  },
];

function detectDomain(text: string, hint?: string): string {
  if (hint?.trim()) return hint.trim();
  const lower = text.toLowerCase();
  if (/\b(shop|store|e-?commerce|checkout|cart|sku|product|shipping|subscription|retail|shopify|clothing|apparel|fashion|boutique)\b/.test(lower)) {
    return "E-commerce / Direct-to-Consumer";
  }
  if (/\b(booking|appointment|clinic|patient|hospital|telehealth|doctor|health)\b/.test(lower)) {
    return "Healthcare / Booking Platform";
  }
  if (/\b(saas|dashboard|workspace|billing|seat|tenant|analytics|b2b|crm|erp)\b/.test(lower)) {
    return "B2B SaaS / Internal Software";
  }
  if (/\b(course|student|lms|quiz|teacher|learning|education|cohort)\b/.test(lower)) {
    return "Education / Learning Platform";
  }
  if (/\b(marketplace|vendor|buyer|seller|commission|listing|payout)\b/.test(lower)) {
    return "Two-Sided Marketplace";
  }
  if (/\b(mobile app|ios|android|push notification)\b/.test(lower)) {
    return "Mobile Application";
  }
  return "Digital Product / Web Application";
}

function classifySentence(sentence: string): RequirementCategory {
  const s = sentence.toLowerCase();
  if (/\b(deadline|week|month|launch|date|quarter|asap|timeline|before)\b/.test(s)) return "Timeline";
  if (/\b(erp|api|legacy|integrate|integration|webhook|database|sync|hosting|cloud|sso)\b/.test(s)) return "Dependency";
  if (/\b(budget|cost|£|\$|€|pricing|revenue|roi|compliance|vat|gdpr|hipaa)\b/.test(s)) return "Business requirement";
  if (/\b(design|ui|ux|modern|clean|brand|theme|mobile[- ]first|accessible|layout)\b/.test(s)) return "Design and UX";
  if (/\b(fast|performance|security|scalable|uptime|easy to update|self-service|cms|load)\b/.test(s)) return "Non-functional";
  if (/\b(we'?ll provide|client will|internal team|ops|stakeholder|owner|supply|approve)\b/.test(s)) return "Responsibility";
  if (/\b(deliverable|ios|android|native app|portal|report|dashboard|documentation)\b/.test(s)) return "Deliverable";
  if (/\b(constraint|must use|no api|only|without|legacy|existing)\b/.test(s)) return "Technical constraint";
  return "Functional";
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(/(?<=[.!?])\s+|\n{2,}/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length >= 20 && !/^(hi|hello|dear|thanks|best|regards|cheers)[,!\s]/i.test(s));
}

function derivePriority(
  sentence: string,
  category: RequirementCategory,
  status: RequirementStatus
): { level: PriorityLevel; basis: string; blocksOtherWork: boolean } {
  const lower = sentence.toLowerCase();
  const blocks =
    category === "Timeline" ||
    category === "Dependency" ||
    /\b(hard deadline|payment|checkout|security|erp|api|budget|auth|login|compliance)\b/.test(lower);

  if (status === "Contradictory" || (blocks && (status === "Ambiguous" || status === "Missing information"))) {
    return {
      level: "Critical",
      basis: `${category} item with unresolved uncertainty that blocks architecture, estimation, or delivery scheduling.`,
      blocksOtherWork: true,
    };
  }
  if (
    category === "Functional" &&
    (status === "Needs clarification" || status === "Ambiguous" || status === "Missing information")
  ) {
    return {
      level: "High",
      basis: "Core functional scope requires confirmation before UX flows and acceptance criteria can be frozen.",
      blocksOtherWork: false,
    };
  }
  if (/\b(maybe|later|optional|nice to have|future)\b/.test(lower)) {
    return {
      level: "Low",
      basis: "Client phrased this as optional or potentially deferrable to a later phase.",
      blocksOtherWork: false,
    };
  }
  if (category === "Timeline" || category === "Business requirement") {
    return {
      level: "High",
      basis: "Commercial constraint that shapes scope trade-offs across the project.",
      blocksOtherWork: blocks,
    };
  }
  return {
    level: "Medium",
    basis: "Important for complete project delivery; can be refined alongside primary blockers.",
    blocksOtherWork: false,
  };
}

function shortTitle(sentence: string): string {
  const cleaned = sentence.replace(/^[-•*\d.)\s]+/, "").trim();
  const words = cleaned.split(/\s+/).slice(0, 9).join(" ");
  return words.length < cleaned.length ? `${words}…` : words;
}

export function runDeterministicAnalysis(input: AnalyzeRequestInput): Project {
  const now = new Date().toISOString();
  const projectId = uid("proj");
  const domain = detectDomain(input.originalRequest, input.optionalDomain);
  const sentences = splitSentences(input.originalRequest);

  // Build requirements from sentences (cap to 12 concise items for readability)
  const rawSentences = sentences.slice(0, 12);
  const requirements: RequirementItem[] = rawSentences.map((sentence, idx) => {
    const category = classifySentence(sentence);
    const hasVague = VAGUE_TERMS.some((v) => v.pattern.test(sentence));
    const isOptional = /\b(maybe|later|optional|if it doesn'?t add much)\b/i.test(sentence);
    const isMissingDetail = /\b(no api|not yet|tbd|unknown|soon|whatever|expect nowadays)\b/i.test(sentence);

    let status: RequirementStatus = "Explicitly stated";
    if (isMissingDetail) status = "Missing information";
    else if (hasVague) status = "Ambiguous";
    else if (isOptional) status = "Needs clarification";

    const priorityInfo = derivePriority(sentence, category, status);
    const code = `REQ-${String(idx + 1).padStart(3, "0")}`;

    return {
      id: uid("req"),
      projectId,
      code,
      title: shortTitle(sentence),
      description: sentence,
      sourceQuote: sentence,
      category,
      status,
      priority: {
        aiSuggested: priorityInfo.level,
        effective: priorityInfo.level,
        basis: priorityInfo.basis,
        factors: {
          scopeEffect: category === "Dependency" || category === "Deliverable" ? "High impact on build scope." : "Moderate scope impact.",
          technicalDependency: priorityInfo.blocksOtherWork ? "Likely blocks downstream engineering tasks." : "No confirmed hard blocker identified yet.",
          timelineImpact: category === "Timeline" ? "Directly governs launch target." : "Affects delivery estimate if clarified late.",
          businessImportance: status === "Explicitly stated" ? "Core stated client request." : "Requires stakeholder confirmation.",
          costImplication: /\b(native|ar|erp|custom|real[- ]?time|ai)\b/i.test(sentence)
            ? "High potential cost implication."
            : "Standard delivery cost profile.",
          blocksOtherWork: priorityInfo.blocksOtherWork,
        },
      },
      explanation:
        status === "Explicitly stated"
          ? "Extracted directly from the client request. Confirm acceptance criteria during validation."
          : status === "Ambiguous"
          ? "Contains subjective or open-ended wording that allows multiple reasonable interpretations."
          : status === "Missing information"
          ? "References a capability or dependency where key technical/operational details are absent."
          : "Stated conditionally; confirm whether included in Phase 1 or deferred.",
      dependencies: [],
      potentialImpact: priorityInfo.basis,
      acceptanceCriteria: [],
      sourceOrigin: "client-request",
      createdAt: now,
      updatedAt: now,
    };
  });

  // Deterministic dependency linking
  const timelineReq = requirements.find((r) => r.category === "Timeline");
  requirements.forEach((req) => {
    if (timelineReq && req.id !== timelineReq.id && (req.category === "Dependency" || req.category === "Deliverable")) {
      req.dependencies.push(timelineReq.code);
    }
    if (req.category === "Business requirement" && requirements[0] && req.id !== requirements[0].id) {
      req.dependencies.push(requirements[0].code);
    }
  });

  // Ambiguity detection — capture ALL distinct vague patterns per sentence
  const ambiguities: AmbiguityItem[] = [];
  const seenLabels = new Set<string>();
  rawSentences.forEach((sentence, idx) => {
    for (const term of VAGUE_TERMS) {
      if (term.pattern.test(sentence) && !seenLabels.has(term.label) && ambiguities.length < 8) {
        seenLabels.add(term.label);
        const phraseMatch = sentence.match(term.pattern)?.[0] ?? sentence;
        ambiguities.push({
          id: uid("amb"),
          projectId,
          requirementId: requirements[idx]?.id,
          originalSentence: sentence,
          whyAmbiguous: `${term.label} ("${phraseMatch}"): ${term.why}`,
          possibleInterpretations: term.interpretations,
          informationNeeded: term.needed,
          suggestedQuestion: `You mentioned "${phraseMatch}" — could you clarify ${term.needed.toLowerCase()}?`,
          resolved: false,
        });
      }
    }
  });

  // Contradiction detection (only when real evidence exists)
  const contradictions: ContradictionItem[] = [];
  const tightTimelineMatch = rawSentences.find((s) =>
    /\b([1-6]\s*weeks?|urgent|asap|hard deadline|tight timeline)\b/i.test(s)
  );
  const heavyScopeMatch = rawSentences.find((s) =>
    /\b(native\s*(ios|android|app)|ar\b|legacy.*erp|no api|custom.*engine|real[- ]?time.*sync)\b/i.test(s)
  );
  if (tightTimelineMatch && heavyScopeMatch) {
    contradictions.push({
      id: uid("con"),
      projectId,
      title: "Tight delivery constraint vs. high-complexity scope request",
      statementA: tightTimelineMatch,
      sourceA: "Original client request",
      statementB: heavyScopeMatch,
      sourceB: "Original client request",
      explanation:
        "A compressed launch window conflicts with high-uncertainty or multi-platform items (such as native apps, AR, or undocumented legacy integrations).",
      severity: "Critical",
      resolved: false,
    });
    const heavyReq = requirements.find((r) => r.sourceQuote === heavyScopeMatch);
    if (heavyReq) {
      heavyReq.status = "Contradictory";
      heavyReq.priority.aiSuggested = "Critical";
      heavyReq.priority.effective = "Critical";
    }
  }

  // Missing information detection
  const missingItems: MissingInfoItem[] = [];
  const lowerAll = input.originalRequest.toLowerCase();
  if (!/\b(success|kpi|metric|conversion|measure|goal is)\b/.test(lowerAll)) {
    missingItems.push({
      id: uid("mis"),
      projectId,
      topic: "Measurable success criteria / KPIs",
      type: "Decision not made",
      whyItMatters: "Without measurable outcomes, the team cannot verify whether the launched solution solves the business problem.",
      decisionNeeded: "Agree 2–3 launch success metrics (e.g., conversion rate, task completion, time saved).",
      priority: "High",
      resolved: false,
    });
  }
  if (!/\b(budget|£|\$|€|cost|price)\b/.test(lowerAll)) {
    missingItems.push({
      id: uid("mis"),
      projectId,
      topic: "Budget envelope & ongoing operating costs",
      type: "Not communicated",
      whyItMatters: "Directly determines SaaS vs. custom architecture decisions and phase scoping.",
      decisionNeeded: "Confirm indicative build budget and monthly software/hosting fee tolerance.",
      priority: "High",
      resolved: false,
    });
  }
  if (!/\b(wcag|accessibility|gdpr|privacy|compliance|security|sso|role|permission)\b/.test(lowerAll)) {
    missingItems.push({
      id: uid("mis"),
      projectId,
      topic: "Security, privacy & compliance expectations",
      type: "Requires investigation",
      whyItMatters: "Regulatory requirements (e.g., GDPR, accessibility, PCI) affect architecture and legal disclosures.",
      decisionNeeded: "Confirm applicable jurisdictions, data handling rules, and required user roles/permissions.",
      priority: "Medium",
      resolved: false,
    });
  }
  if (!/\b(asset|copy|photo|content|brand guideline|design system)\b/.test(lowerAll)) {
    missingItems.push({
      id: uid("mis"),
      projectId,
      topic: "Content, copywriting & brand asset readiness",
      type: "Not communicated",
      whyItMatters: "Late client content frequently delays staging QA even when engineering is on schedule.",
      decisionNeeded: "Confirm who is responsible for copy, imagery, and legal text — and by what date.",
      priority: "Medium",
      resolved: false,
    });
  }
  if (/\b(as soon as possible|asap)\b/.test(lowerAll) || !/\b(\d{1,2}\s*(weeks?|months?|days?)|q[1-4]|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|202\d)\b/.test(lowerAll)) {
    missingItems.push({
      id: uid("mis"),
      projectId,
      topic: "Firm target launch date / deadline",
      type: "Decision not made",
      whyItMatters: "Expressions like 'as soon as possible' cannot anchor sprint planning, QA, or scope trade-offs.",
      decisionNeeded: "Agree a concrete target launch date or acceptable launch window.",
      priority: "Critical",
      resolved: false,
    });
  }
  if (domain.toLowerCase().includes("e-commerce")) {
    if (!/\b(stripe|paypal|klarna|shopify payments|apple pay|google pay|razorpay|card|upi)\b/.test(lowerAll)) {
      missingItems.push({
        id: uid("mis"),
        projectId,
        topic: "Payment provider & supported payment methods",
        type: "Decision not made",
        whyItMatters: "Gateway selection drives checkout integration, merchant KYC lead time, currencies, and fees.",
        decisionNeeded: "Confirm which payment provider(s) and methods (cards, wallets, PayPal, BNPL) are required for launch.",
        priority: "Critical",
        resolved: false,
      });
    }
    if (!/\b(shipping|delivery|courier|return|refund|exchange)\b/.test(lowerAll)) {
      missingItems.push({
        id: uid("mis"),
        projectId,
        topic: "Shipping regions, rates & returns policy",
        type: "Not communicated",
        whyItMatters: "Cross-border taxes, shipping calculations, and return rules directly affect checkout and post-purchase UX.",
        decisionNeeded: "Specify launch shipping regions, rate model (flat/free/live), and return window rules.",
        priority: "High",
        resolved: false,
      });
    }
    if (!/\b(sku|catalog|catalogue|size|variant|\d+\s*products?)\b/.test(lowerAll)) {
      missingItems.push({
        id: uid("mis"),
        projectId,
        topic: "Product catalogue size, variants & inventory",
        type: "Not communicated",
        whyItMatters: "Catalogue size and variant complexity (e.g., sizes, colours) determine data modeling and migration effort.",
        decisionNeeded: "Confirm approximate number of products, variant attributes, and who maintains inventory data.",
        priority: "High",
        resolved: false,
      });
    }
  }
  if (!/\b(maintain|maintenance|support|handover|hosting owner)\b/.test(lowerAll)) {
    missingItems.push({
      id: uid("mis"),
      projectId,
      topic: "Post-launch maintenance & ownership",
      type: "Not communicated",
      whyItMatters: "Avoids disputes over bug fixes, updates, hosting ownership, and ongoing support after launch.",
      decisionNeeded: "Confirm who owns ongoing content updates, hosting accounts, and technical maintenance.",
      priority: "Medium",
      resolved: false,
    });
  }

  // Assumptions
  const assumptions: AssumptionItem[] = [
    {
      id: uid("ass"),
      projectId,
      assumption: "Initial launch targets a single primary language unless otherwise confirmed.",
      whyItExists: "No explicit localization or multi-language requirement was identified in the request.",
      supportingSource: "Original client request (absence of localization terms)",
      consequenceIfIncorrect: "Adds translation management, locale routing, and QA effort.",
      validationQuestion: "Is a single language acceptable for launch, or are multiple languages required?",
      status: "Unvalidated",
    },
    {
      id: uid("ass"),
      projectId,
      assumption: "Standard managed cloud/SaaS services are acceptable where they accelerate delivery.",
      whyItExists: "Request does not mandate self-hosted or strictly custom infrastructure.",
      supportingSource: "Original client request",
      consequenceIfIncorrect: "Strict self-hosting increases infrastructure setup, security hardening, and maintenance cost.",
      validationQuestion: "Are managed SaaS services approved, or do you have internal hosting restrictions?",
      status: "Unvalidated",
    },
  ];

  // Clarifications ordered by priority
  const clarifications: ClarificationItem[] = [
    ...ambiguities.slice(0, 4).map((a) => ({
      id: uid("clr"),
      projectId,
      requirementId: a.requirementId,
      question: a.suggestedQuestion,
      whyItMatters: a.whyAmbiguous,
      priority: "High" as PriorityLevel,
      status: "Draft" as const,
      history: [{ timestamp: now, note: "Generated from ambiguity analysis (deterministic mode).", actor: "System" as const }],
    })),
    ...missingItems.slice(0, 3).map((m) => ({
      id: uid("clr"),
      projectId,
      question: m.decisionNeeded,
      whyItMatters: m.whyItMatters,
      priority: m.priority,
      status: "Draft" as const,
      history: [{ timestamp: now, note: `Generated from missing info: ${m.topic}.`, actor: "System" as const }],
    })),
  ];

  // Readiness scenarios adapted by domain
  const readinessScenarios: ReadinessScenario[] =
    domain.toLowerCase().includes("e-commerce")
      ? [
          {
            id: uid("scn"),
            projectId,
            scenario: "Payment succeeds",
            category: "Checkout",
            status: "Requires clarification",
            assessment: "Confirm receipt emails, tax invoices, and order handoff timing.",
            supportingRequirementCodes: requirements.slice(0, 1).map((r) => r.code),
          },
          {
            id: uid("scn"),
            projectId,
            scenario: "Payment fails or is abandoned",
            category: "Checkout",
            status: "Not addressed",
            assessment: "No retry or user recovery message specified in the request.",
            supportingRequirementCodes: [],
            suggestedRequirementTitle: "Failed payment recovery messaging",
            suggestedRequirementDescription: "Display clear error guidance and allow customers to retry payment without losing cart contents.",
          },
          {
            id: uid("scn"),
            projectId,
            scenario: "Product goes out of stock",
            category: "Inventory",
            status: "Not addressed",
            assessment: "Inventory sync and restock notification behaviour are not defined.",
            supportingRequirementCodes: [],
            suggestedRequirementTitle: "Out-of-stock handling & alerts",
            suggestedRequirementDescription: "Disable purchase of unavailable SKUs and allow optional restock notifications.",
          },
          {
            id: uid("scn"),
            projectId,
            scenario: "Customer requests return or cancellation",
            category: "Post-purchase",
            status: "Requires clarification",
            assessment: "Return window, refund rules, and cancellation cutoffs require confirmation.",
            supportingRequirementCodes: [],
          },
        ]
      : [
          {
            id: uid("scn"),
            projectId,
            scenario: "User submits incomplete or invalid data",
            category: "Error Handling",
            status: "Not addressed",
            assessment: "Form validation rules and recovery messaging are not explicitly documented.",
            supportingRequirementCodes: [],
            suggestedRequirementTitle: "Input validation & clear error feedback",
            suggestedRequirementDescription: "Provide inline field validation and helpful error messages without losing entered progress.",
          },
          {
            id: uid("scn"),
            projectId,
            scenario: "Third-party service or integration is temporarily unavailable",
            category: "Reliability",
            status: "Requires clarification",
            assessment: "Fallback behaviour and retry logic are not yet defined.",
            supportingRequirementCodes: requirements.filter((r) => r.category === "Dependency").map((r) => r.code),
          },
          {
            id: uid("scn"),
            projectId,
            scenario: "Unauthorized user attempts to access restricted data",
            category: "Security & Access",
            status: "Not addressed",
            assessment: "Roles, permissions, and authentication expectations should be confirmed.",
            supportingRequirementCodes: [],
            suggestedRequirementTitle: "Role-based access control (RBAC)",
            suggestedRequirementDescription: "Restrict administrative and sensitive actions to explicitly authorized stakeholder roles.",
          },
        ];

  const understanding: ProjectUnderstanding = {
    domain,
    statedObjective:
      rawSentences[0] ||
      "Objective could not be isolated cleanly — please review and edit the summary.",
    targetAudience:
      input.optionalAudience?.trim() || "Not explicitly specified in project request — requires clarification.",
    stakeholders: ["Request author (Primary stakeholder)", "Project delivery team"],
    explicitConstraints: requirements
      .filter((r) => r.category === "Timeline" || r.category === "Business requirement" || r.category === "Technical constraint")
      .map((r) => r.title),
    knownDeliverables: requirements
      .filter((r) => r.category === "Deliverable" || r.category === "Functional")
      .slice(0, 5)
      .map((r) => r.title),
    unestablishedInfo: missingItems.map((m) => m.topic),
    explicitVsInterpretation: [
      ...requirements.slice(0, 3).map((r) => ({
        statement: r.title,
        type: (r.status === "Explicitly stated" ? "Explicit fact" : "Provisional interpretation") as
          | "Explicit fact"
          | "Provisional interpretation",
        sourceExcerpt: r.sourceQuote,
        note: r.explanation,
      })),
    ],
    summaryNarrative: `Deterministic analysis extracted ${requirements.length} requirements, ${ambiguities.length} ambiguities, ${missingItems.length} missing information areas, and ${contradictions.length} potential contradiction(s) from the original request. Review items in Understand and resolve high-priority questions in Clarify before treating this brief as approved.`,
  };

  const niche: NicheIntelligenceData = {
    profile: {
      category: domain,
      subcategory: input.optionalBusinessContext?.trim() || "General — refine subcategory",
      targetAudience: input.optionalAudience?.trim() || "To be confirmed",
      geographicalMarket: input.optionalMarket?.trim() || "To be confirmed",
      businessModel: "To be confirmed with client",
      mainObjective: understanding.statedObjective,
    },
    researchMode: "demonstration",
    researchDisclaimer:
      "Live web research API is not configured. Add TAVILY_API_KEY or SERPER_API_KEY on the server to retrieve live public market sources. Below entries are structural placeholders for planning.",
    lastResearchedAt: now,
    sources: [
      {
        id: uid("src"),
        name: "Configure live research provider to populate competitors",
        url: "https://example.com/configure-search-provider",
        status: "Unavailable",
        retrievedAt: now,
        isDemoData: true,
        summary: "No live web search was performed for this project because search credentials are not configured.",
        publicCapabilities: [],
        uxNotes: "Unavailable — live research not performed.",
        pricingModel: "Unavailable",
        customerComplaints: [],
        evidenceType: "Observed fact",
      },
    ],
    competitiveMatrix: [
      {
        capability: "Core domain workflow clarity",
        category: "Common",
        notes: "Baseline expectation — validate against 3–5 real competitors once research is run.",
        evidenceType: "Interpretation",
        sourceNames: ["Planning placeholder"],
      },
    ],
    opportunities: [
      {
        id: uid("opp"),
        title: "Validate top 3 customer pain points in niche",
        description: "Review verified customer feedback for competing products before finalizing optional Phase 1 features.",
        supportingEvidence: "No live market data attached yet.",
        targetAudience: input.optionalAudience?.trim() || "Primary target audience",
        potentialValue: "Prevents building low-impact features ahead of core differentiators.",
        needsValidation: "Requires live market research or direct customer interviews.",
        isDemoData: true,
      },
    ],
    recommendations: [
      {
        id: uid("rec"),
        title: "Core stated workflow (MVP baseline)",
        bucket: "Essential market capabilities",
        description: "Deliver explicitly stated functional requirements first with clean error handling.",
        rationale: "Reduces launch risk and validates core value proposition.",
        tradeOffs: "Advanced differentiators wait until core flow is verified.",
        alignment: "High",
        complexity: "Medium",
        dependencies: requirements.slice(0, 2).map((r) => r.code),
        decision: "Pending",
      },
      {
        id: uid("rec"),
        title: "Optional / speculative wish-list features",
        bucket: "Optional future features",
        description: "Move unconfirmed or 'maybe later' capabilities to a Phase 2 backlog.",
        rationale: "Protects budget and launch deadline.",
        tradeOffs: "Stakeholders must agree on phased rollout.",
        alignment: "Medium",
        complexity: "Low",
        dependencies: [],
        decision: "Pending",
      },
    ],
    scopeAlternatives: [
      {
        id: uid("scope"),
        key: "lean-mvp",
        name: "A. Lean MVP",
        subtitle: "Minimum meaningful launch scope",
        proposedCapabilities: requirements.slice(0, Math.max(2, Math.ceil(requirements.length * 0.5))).map((r) => r.title),
        excludedCapabilities: ["Unconfirmed optional additions", "Unverified third-party custom syncs"],
        expectedValue: "Fastest validated learning with minimal risk.",
        relativeComplexity: "Low",
        estimatedTimeline: "TBD after clarification",
        dependencies: ["Confirmed priorities & assets"],
        potentialRisks: ["May defer convenience features."],
        supportingEvidence: "Derived strictly from core stated requirements.",
      },
      {
        id: uid("scope"),
        key: "market-aligned",
        name: "B. Market-Aligned Product",
        subtitle: "Balanced scope addressing key user expectations",
        recommended: true,
        proposedCapabilities: requirements.map((r) => r.title).slice(0, 7),
        excludedCapabilities: ["High-cost speculative items lacking ROI evidence"],
        expectedValue: "Strong user confidence and operational readiness.",
        relativeComplexity: "Medium",
        estimatedTimeline: "TBD after clarification",
        dependencies: ["Clarify open questions & integrations"],
        potentialRisks: ["Sensitive to late scope additions."],
        supportingEvidence: "Balances explicit request with readiness gaps.",
      },
      {
        id: uid("scope"),
        key: "differentiated",
        name: "C. Differentiated Product",
        subtitle: "Expanded scope with validated niche opportunities",
        proposedCapabilities: [...requirements.map((r) => r.title).slice(0, 7), "Selected differentiation enhancements (post-research)"],
        excludedCapabilities: ["None pending executive prioritization"],
        expectedValue: "Highest competitive distinction if budget and timeline allow.",
        relativeComplexity: "High",
        estimatedTimeline: "Extended multi-phase roadmap",
        dependencies: ["Live competitor validation & expanded budget"],
        potentialRisks: ["Highest schedule and cost overrun risk."],
        supportingEvidence: "Requires explicit stakeholder sign-off.",
      },
    ],
    selectedScopeKey: "market-aligned",
  };

  const base: Omit<Project, "finalBrief"> = {
    id: projectId,
    name: input.name.trim(),
    originalRequest: input.originalRequest,
    optionalDomain: input.optionalDomain?.trim() || undefined,
    optionalAudience: input.optionalAudience?.trim() || undefined,
    optionalBusinessContext: input.optionalBusinessContext?.trim() || undefined,
    optionalMarket: input.optionalMarket?.trim() || undefined,
    stage: "understand",
    analysisMode: "demonstration",
    lastAnalysedAt: now,
    createdAt: now,
    updatedAt: now,
    understanding,
    requirements,
    ambiguities,
    missingItems,
    contradictions,
    assumptions,
    clarifications,
    stakeholderStatements: [],
    stakeholderConflicts: [],
    readinessScenarios,
    niche,
    scopeChanges: [],
    activity: [
      {
        id: uid("act"),
        projectId,
        timestamp: now,
        action: "Project analysed",
        detail: `Extracted ${requirements.length} requirements, ${ambiguities.length} ambiguities, ${missingItems.length} missing items, and ${contradictions.length} contradiction(s) using deterministic mode.`,
        category: "analysis" as const,
      },
    ],
  };

  const createdProject: Project = {
    ...base,
    finalBrief: {
      id: uid("brief"),
      projectId,
      version: 1,
      updatedAt: now,
      sections: buildBriefSectionsFromProject(base),
      deliverablesChecklist: buildDeliverablesChecklist({
        requirements: base.requirements,
        understanding: base.understanding,
        finalBrief: {
          id: uid("brief"),
          projectId,
          version: 1,
          updatedAt: now,
          sections: [],
        },
      }),
    },
  };

  return {
    ...createdProject,
    validationReport: validateProjectAnalysis(createdProject),
  };
}

/** Deterministic reanalysis after client clarifications/status edits. */
export function reanalyseProject(project: Project): Project {
  const now = new Date().toISOString();
  const updatedReqs = project.requirements.map((req) => {
    const relatedClar = project.clarifications.find((c) => c.requirementId === req.id && c.clientResponse);
    if (relatedClar && relatedClar.decisionOutcome === "Confirmed" && req.status !== "Confirmed") {
      return {
        ...req,
        status: "Confirmed" as RequirementStatus,
        stakeholderDecision: relatedClar.clientResponse,
        updatedAt: now,
      };
    }
    if (relatedClar && relatedClar.decisionOutcome === "Rejected" && req.status !== "Rejected") {
      return {
        ...req,
        status: "Rejected" as RequirementStatus,
        stakeholderDecision: relatedClar.clientResponse,
        updatedAt: now,
      };
    }
    return req;
  });

  // Update contradictions resolved state if underlying reqs are confirmed/rejected
  const updatedContradictions = project.contradictions.map((con) => {
    const resolvedByReq = updatedReqs.some(
      (r) =>
        (r.status === "Rejected" || r.status === "Confirmed") &&
        r.sourceQuote &&
        con.statementB.toLowerCase().includes(r.sourceQuote.toLowerCase().slice(0, 20))
    );
    return resolvedByReq ? { ...con, resolved: true, resolutionNote: "Re-evaluated after clarification decision." } : con;
  });

  // Validate dependency references exist
  const validCodes = new Set(updatedReqs.map((r) => r.code));
  const cleanedReqs = updatedReqs.map((r) => ({
    ...r,
    dependencies: r.dependencies.filter((d) => validCodes.has(d) && d !== r.code),
  }));

  const nextBase: Omit<Project, "finalBrief"> = {
    ...project,
    requirements: cleanedReqs,
    contradictions: updatedContradictions,
    lastAnalysedAt: now,
    updatedAt: now,
    activity: [
      {
        id: uid("act"),
        projectId: project.id,
        timestamp: now,
        action: "Project reanalysed",
        detail: `Validated ${cleanedReqs.length} requirements, dependencies, and ${updatedContradictions.filter((c) => !c.resolved).length} open contradiction(s).`,
        category: "analysis" as const,
      },
      ...project.activity,
    ].slice(0, 30),
  };

  const rebuiltProject: Project = {
    ...nextBase,
    finalBrief: {
      ...project.finalBrief,
      version: project.finalBrief.version + 1,
      updatedAt: now,
      sections: buildBriefSectionsFromProject(nextBase),
      deliverablesChecklist: buildDeliverablesChecklist({
        requirements: cleanedReqs,
        understanding: nextBase.understanding,
        finalBrief: project.finalBrief,
      }),
    },
  };

  return {
    ...rebuiltProject,
    validationReport: validateProjectAnalysis(rebuiltProject),
  };
}
