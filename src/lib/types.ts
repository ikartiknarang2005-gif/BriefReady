export type WorkflowStage =
  | "paste"
  | "understand"
  | "analyse"
  | "clarify"
  | "validate"
  | "consolidate";

export type RequirementCategory =
  | "Functional"
  | "Non-functional"
  | "Deliverable"
  | "Design and UX"
  | "Technical constraint"
  | "Business requirement"
  | "Timeline"
  | "Responsibility"
  | "Dependency";

export type RequirementStatus =
  | "Explicitly stated"
  | "Needs clarification"
  | "Missing information"
  | "Ambiguous"
  | "Contradictory"
  | "Provisional interpretation"
  | "Confirmed"
  | "Rejected";

export type PriorityLevel = "Critical" | "High" | "Medium" | "Low";

export interface PriorityAssessment {
  aiSuggested: PriorityLevel;
  userConfirmed?: PriorityLevel;
  effective: PriorityLevel;
  basis: string;
  factors: {
    scopeEffect: string;
    technicalDependency: string;
    timelineImpact: string;
    businessImportance: string;
    costImplication: string;
    blocksOtherWork: boolean;
  };
}

export interface RequirementItem {
  id: string;
  projectId: string;
  code: string; // e.g., REQ-001
  title: string;
  description: string;
  sourceQuote: string;
  category: RequirementCategory;
  status: RequirementStatus;
  priority: PriorityAssessment;
  explanation: string;
  dependencies: string[]; // array of requirement codes or IDs
  potentialImpact: string;
  acceptanceCriteria: string[];
  stakeholderDecision?: string;
  sourceOrigin: "client-request" | "clarification" | "niche-recommendation" | "readiness-scenario" | "scope-change";
  createdAt: string;
  updatedAt: string;
}

export interface AmbiguityItem {
  id: string;
  projectId: string;
  requirementId?: string;
  originalSentence: string;
  whyAmbiguous: string;
  possibleInterpretations: string[];
  informationNeeded: string;
  suggestedQuestion: string;
  resolved: boolean;
  resolutionNote?: string;
}

export type MissingInfoType =
  | "Not communicated"
  | "Decision not made"
  | "Requires investigation";

export interface MissingInfoItem {
  id: string;
  projectId: string;
  topic: string;
  type: MissingInfoType;
  whyItMatters: string;
  decisionNeeded: string;
  priority: PriorityLevel;
  resolved: boolean;
  resolutionNote?: string;
}

export interface ContradictionItem {
  id: string;
  projectId: string;
  title: string;
  statementA: string;
  sourceA: string;
  statementB: string;
  sourceB: string;
  explanation: string;
  severity: PriorityLevel;
  resolved: boolean;
  resolutionNote?: string;
}

export interface AssumptionItem {
  id: string;
  projectId: string;
  assumption: string;
  whyItExists: string;
  supportingSource: string;
  consequenceIfIncorrect: string;
  validationQuestion: string;
  status: "Unvalidated" | "Confirmed" | "Invalidated";
}

export interface DecisionOption {
  id: string;
  label: string;
  description: string;
  benefits: string[];
  limitations: string[];
  costComplexity: string;
}

export interface ClarificationItem {
  id: string;
  projectId: string;
  requirementId?: string;
  question: string;
  whyItMatters: string;
  priority: PriorityLevel;
  status: "Draft" | "Sent" | "Answered" | "Resolved";
  clientResponse?: string;
  decisionOutcome?: "Confirmed" | "Rejected" | "Pending";
  decisionOptions?: DecisionOption[];
  selectedOptionId?: string;
  guidingQuestions?: string[];
  sentAt?: string;
  answeredAt?: string;
  history: Array<{
    timestamp: string;
    note: string;
    actor: "User" | "Client" | "System";
  }>;
}

export interface StakeholderStatement {
  id: string;
  projectId: string;
  stakeholderRole: string; // e.g., Business owner, Project manager, Customer, Development team
  stakeholderName: string;
  topic: string;
  statement: string;
  priorityClaim: PriorityLevel;
  createdAt: string;
}

export interface StakeholderConflict {
  id: string;
  projectId: string;
  topic: string;
  statementIds: string[];
  conflictType: "Conflicting requirement" | "Different interpretation" | "Competing priority" | "Decision required";
  summary: string;
  decisionRequired: string;
  status: "Open" | "Resolved";
  resolutionNote?: string;
}

export interface ReadinessScenario {
  id: string;
  projectId: string;
  scenario: string;
  category: string;
  status: "Covered" | "Partially covered" | "Not addressed" | "Requires clarification";
  assessment: string;
  supportingRequirementCodes: string[];
  suggestedRequirementTitle?: string;
  suggestedRequirementDescription?: string;
  addedAsRequirement?: boolean;
}

export interface NicheProfile {
  category: string;
  subcategory: string;
  targetAudience: string;
  geographicalMarket: string;
  businessModel: string;
  mainObjective: string;
}

export interface MarketResearchSource {
  id: string;
  name: string;
  url: string;
  status: "Available" | "Unavailable";
  retrievedAt: string;
  isDemoData: boolean;
  summary: string;
  publicCapabilities: string[];
  uxNotes: string;
  pricingModel: string;
  customerComplaints: string[];
  evidenceType: "Observed fact" | "Public claim" | "Interpretation" | "Recommendation";
}

export interface CompetitiveRow {
  capability: string;
  category: "Common" | "Distinctive" | "Weakness" | "Pain point" | "Opportunity";
  notes: string;
  evidenceType: "Observed fact" | "Public claim" | "Interpretation" | "Recommendation";
  sourceNames: string[];
}

export interface OpportunityItem {
  id: string;
  title: string;
  description: string;
  supportingEvidence: string;
  targetAudience: string;
  potentialValue: string;
  needsValidation: string;
  isDemoData: boolean;
}

export type RecommendationBucket =
  | "Essential market capabilities"
  | "High-value improvements"
  | "Differentiation opportunities"
  | "Optional future features"
  | "Not recommended or deferred";

export interface OutcomeRecommendation {
  id: string;
  title: string;
  bucket: RecommendationBucket;
  description: string;
  rationale: string;
  tradeOffs: string;
  alignment: "High" | "Medium" | "Low";
  complexity: "High" | "Medium" | "Low";
  dependencies: string[];
  decision: "Pending" | "Accepted" | "Rejected" | "Modified";
  modifiedNote?: string;
}

export interface ScopeAlternative {
  id: string;
  key: "lean-mvp" | "market-aligned" | "differentiated";
  name: string;
  subtitle: string;
  recommended?: boolean;
  proposedCapabilities: string[];
  excludedCapabilities: string[];
  expectedValue: string;
  relativeComplexity: string;
  estimatedTimeline: string;
  dependencies: string[];
  potentialRisks: string[];
  supportingEvidence: string;
}

export interface NicheIntelligenceData {
  profile: NicheProfile;
  researchMode: "demonstration" | "live";
  researchDisclaimer: string;
  lastResearchedAt: string;
  sources: MarketResearchSource[];
  competitiveMatrix: CompetitiveRow[];
  opportunities: OpportunityItem[];
  recommendations: OutcomeRecommendation[];
  scopeAlternatives: ScopeAlternative[];
  selectedScopeKey: "lean-mvp" | "market-aligned" | "differentiated";
}

export interface ScopeChangeItem {
  id: string;
  changeType:
    | "New requirement"
    | "Modified requirement"
    | "Conflicting instruction"
    | "Removed requirement"
    | "New dependency"
    | "Scope expansion";
  title: string;
  excerpt: string;
  relatedRequirementCode?: string;
  impactSummary: string;
  timelineImpact: string;
  complexityImpact: string;
  decision: "Pending" | "Accepted" | "Rejected";
  decidedAt?: string;
}

export interface ScopeChangeRecord {
  id: string;
  projectId: string;
  sourceLabel: string;
  rawMessage: string;
  createdAt: string;
  items: ScopeChangeItem[];
}

export interface ProjectUnderstanding {
  domain: string;
  statedObjective: string;
  targetAudience: string;
  stakeholders: string[];
  explicitConstraints: string[];
  knownDeliverables: string[];
  unestablishedInfo: string[];
  explicitVsInterpretation: Array<{
    statement: string;
    type: "Explicit fact" | "Provisional interpretation";
    sourceExcerpt: string;
    note: string;
  }>;
  summaryNarrative: string;
}

export interface BriefSection {
  id: string;
  order: number;
  title: string;
  content: string;
  bucket?: "confirmed" | "provisional" | "unresolved" | "excluded" | "general";
}

export interface DeliverableChecklistItem {
  id: string;
  title: string;
  status: "Confirmed" | "To be confirmed" | "Excluded";
  completed: boolean;
  linkedRequirementCode?: string;
  sourceQuote?: string;
  note?: string;
}

export interface ValidationReport {
  checkedAt: string;
  passed: boolean;
  traceabilityScore: number; // % of client-request requirements whose sourceQuote exists verbatim in originalRequest
  checks: Array<{
    id: string;
    label: string;
    passed: boolean;
    detail: string;
  }>;
}

export interface FinalBrief {
  id: string;
  projectId: string;
  version: number;
  updatedAt: string;
  sections: BriefSection[];
  deliverablesChecklist?: DeliverableChecklistItem[];
}

export interface ActivityLogEntry {
  id: string;
  projectId: string;
  timestamp: string;
  action: string;
  detail: string;
  category: "analysis" | "clarification" | "scope" | "brief" | "niche" | "project";
}

export interface Project {
  id: string;
  name: string;
  clientName?: string;
  originalRequest: string;
  optionalDomain?: string;
  optionalAudience?: string;
  optionalBusinessContext?: string;
  optionalMarket?: string;
  stage: WorkflowStage;
  analysisMode: "demonstration" | "live";
  lastAnalysedAt: string;
  createdAt: string;
  updatedAt: string;
  understanding: ProjectUnderstanding;
  requirements: RequirementItem[];
  ambiguities: AmbiguityItem[];
  missingItems: MissingInfoItem[];
  contradictions: ContradictionItem[];
  assumptions: AssumptionItem[];
  clarifications: ClarificationItem[];
  stakeholderStatements: StakeholderStatement[];
  stakeholderConflicts: StakeholderConflict[];
  readinessScenarios: ReadinessScenario[];
  niche: NicheIntelligenceData;
  scopeChanges: ScopeChangeRecord[];
  finalBrief: FinalBrief;
  validationReport?: ValidationReport;
  activity: ActivityLogEntry[];
}

export interface BriefReadyDB {
  workspaceName: string;
  projects: Project[];
  activeProjectId: string | null;
}

export interface ProviderStatus {
  aiConfigured: boolean;
  aiProvider: string;
  aiModel: string;
  searchConfigured: boolean;
  searchProvider: string;
  mode: "live" | "demonstration";
}
