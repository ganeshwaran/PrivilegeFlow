export type AccessActionType = 'GRANT' | 'REVOKE' | 'ELEVATE' | 'BREAK_GLASS' | 'MODIFY' | 'PEP_ENFORCE';

export type ComplianceTag = 'SOX-404' | 'SOC2-Type2' | 'GDPR-Art32' | 'HIPAA' | 'ISO-27001' | 'PCI-DSS';

export type ServiceName = 'Workday' | 'Okta' | 'Snowflake' | 'AWS IAM' | 'GitHub Enterprise' | 'Salesforce';

export interface TenantConfig {
  id: string;
  name: string;
  slug: string;
  industry: string;
  tier: 'Enterprise' | 'Regulated Enterprise' | 'Scale';
  primaryDomain: string;
  createdAt: string;
  adminActor: {
    name: string;
    email: string;
    role: string;
    avatar: string;
  };
  complianceFrameworks: ComplianceTag[];
  pdpConfig: {
    engineMode: 'RAG_HYBRID_ABAC' | 'STRICT_RBAC_ABAC';
    defaultEffect: 'DENY' | 'ALLOW_WITH_MASKING';
    polpThreshold: number;
  };
  pipConfig: {
    endpointPath: string;
    cacheTtlSeconds: number;
    attributesSynced: string[];
  };
  pepConfig: {
    endpointPath: string;
    apiKey: string;
    enforcementMode: 'ENFORCE' | 'PERMISSIVE_AUDIT';
    rateLimitRpm: number;
  };
  promptPresets: {
    title: string;
    prompt: string;
    tag: string;
  }[];
}

export interface TenantSummary extends TenantConfig {
  stats: {
    userCount: number;
    policyCount: number;
    activePolicyCount: number;
    vectorChunkCount: number;
    auditLogCount: number;
    driftCount: number;
    pepEvaluationsCount: number;
  };
}

export interface UserIdentity {
  id: string;
  tenantId?: string;
  name: string;
  email: string;
  department: 'Finance' | 'Engineering' | 'Human Resources' | 'IT & Security' | 'Customer Support' | 'Legal' | 'Sales';
  title: string;
  manager: string;
  securityClearance: 'Confidential' | 'Secret' | 'Top Secret' | 'Standard';
  avatar: string;
  status: 'ACTIVE' | 'ON_LEAVE' | 'PROBATION';
  currentRoles: string[];
  activeEntitlements: Entitlement[];
  riskScore: number; // 0 to 100
}

export interface Entitlement {
  id: string;
  service: ServiceName;
  resourceName: string;
  permissionType: 'Read' | 'Write' | 'Admin' | 'BreakGlass' | 'Execute' | 'Masked_Read';
  privilegeName: string;
  scope: string;
  isSensitive: boolean;
  complianceTags: ComplianceTag[];
  grantedAt?: string;
  expiresAt?: string | null;
}

export interface AccessPolicyRule {
  id: string;
  ruleTitle: string;
  conditionDescription: string;
  allowedDepartments: string[];
  allowedRoles: string[];
  targetResources: string[];
  maxDurationHours?: number;
  requiresMFA: boolean;
  requiresJustification: boolean;
  requiresTwoPersonApproval: boolean;
  sodConflictRoles?: string[];
}

export interface AccessPolicy {
  id: string;
  tenantId?: string;
  code: string;
  title: string;
  category: 'Financial Governance' | 'Infrastructure & Cloud' | 'HR & Compensation' | 'Customer PII' | 'Emergency Access';
  version: string;
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED';
  description: string;
  enforcementLevel: 'STRICT_ENFORCE' | 'REQUIRES_APPROVAL' | 'TIME_BOUND_ONLY' | 'PROHIBITED';
  rules: AccessPolicyRule[];
  fullText: string;
  tags: ComplianceTag[];
  lastUpdated: string;
  createdBy?: string;
}

export interface PolicyCitationMatch {
  policyId: string;
  policyCode: string;
  policyTitle: string;
  snippet: string;
  similarityScore: number;
  isSatisfied: boolean;
  enforcementNotice: string;
  complianceTags: ComplianceTag[];
}

export interface SodConflict {
  existingRoleOrPermission: string;
  conflictingProposedPermission: string;
  riskDescription: string;
  severity: 'HIGH' | 'CRITICAL' | 'MEDIUM';
}

export interface PrivilegeDiffItem {
  service: ServiceName;
  resourceName: string;
  privilegeName: string;
  permissionType: 'Read' | 'Write' | 'Admin' | 'BreakGlass' | 'Execute' | 'Masked_Read';
  scope: string;
  action: 'ADD' | 'REMOVE' | 'UPGRADE' | 'TIME_BOUND';
  isSensitive: boolean;
  rationale: string;
}

export interface RecommendationRiskAssessment {
  overallRisk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskScore: number;
  leastPrivilegeAdherence: number;
  reasons: string[];
  sodConflicts: SodConflict[];
  recommendedSafeguards: string[];
}

export interface PrivilegeRecommendation {
  id: string;
  tenantId?: string;
  actionType: AccessActionType;
  actor: string;
  targetUser: UserIdentity;
  intentSummary: string;
  proposedChanges: PrivilegeDiffItem[];
  policyCitations: PolicyCitationMatch[];
  riskAssessment: RecommendationRiskAssessment;
  defaultDurationHours: number | null;
  requiresJustification: boolean;
  suggestedJustification: string;
  readyForExecution: boolean;
}

export interface AuditLogEntry {
  id: string;
  tenantId?: string;
  timestamp: string;
  actor: string;
  targetUserId: string;
  targetUserName: string;
  targetUserDept: string;
  actionType: AccessActionType;
  summary: string;
  servicesAffected: ServiceName[];
  entitlementsDiff: PrivilegeDiffItem[];
  policyReferences: string[];
  justification: string;
  status: 'EXECUTED' | 'REVERTED' | 'FAILED' | 'RECONCILED' | 'PERMIT' | 'DENY';
  integrityHash: string;
  previousHash?: string;
}

export interface ReconciliationItem {
  id: string;
  tenantId?: string;
  service: ServiceName;
  resource: string;
  userId: string;
  userName: string;
  userDept: string;
  currentPrivilege: string;
  baselinePolicyPrivilege: string;
  driftStatus: 'IN_SYNC' | 'DRIFT_DETECTED' | 'ORPHAN_ACCESS' | 'EXPIRED_ACTIVE';
  driftDetails: string;
  lastChecked: string;
  remediationAction: string;
}

export interface McpExecutionStep {
  stepId: string;
  stepNumber: number;
  toolName: string;
  label: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  inputSummary?: string;
  outputSummary?: string;
  durationMs?: number;
  timestamp: string;
  tenantId?: string;
}

export interface ChatMessage {
  id: string;
  tenantId?: string;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  mcpSteps?: McpExecutionStep[];
  recommendation?: PrivilegeRecommendation;
  isExecuting?: boolean;
  executedAuditId?: string;
}

export interface PepEvaluationRequest {
  subject: {
    idOrEmail: string;
    department?: string;
    role?: string;
    mfaVerified?: boolean;
  };
  action: 'READ' | 'WRITE' | 'ADMIN' | 'EXECUTE' | 'EXPORT' | 'BREAK_GLASS';
  resource: string;
  service?: ServiceName;
  applicationName?: string;
  context?: {
    ipAddress?: string;
    environment?: 'production' | 'staging' | 'analytics';
    justification?: string;
    requestedDurationHours?: number;
  };
}

export interface PepObligation {
  type: 'COLUMN_MASKING' | 'REQUIRE_MFA' | 'TIME_BOUND_TTL' | 'DUAL_APPROVAL' | 'AUDIT_SIEM';
  detail: string;
}

export interface PepEvaluationResponse {
  decisionId: string;
  tenantId: string;
  tenantName: string;
  decision: 'PERMIT' | 'DENY' | 'PERMIT_WITH_OBLIGATIONS';
  enforcementMode: 'ENFORCE' | 'PERMISSIVE_AUDIT';
  evaluatedAt: string;
  latencyMs: number;
  subject: {
    resolved: boolean;
    id?: string;
    name?: string;
    email?: string;
    department?: string;
    title?: string;
    riskScore?: number;
  };
  requestedAction: string;
  requestedResource: string;
  matchedPolicies: {
    policyId: string;
    policyCode: string;
    policyTitle: string;
    enforcementLevel: string;
    similarityScore: number;
    ruleMatched?: string;
  }[];
  obligations: PepObligation[];
  sodViolations: string[];
  polpScore: number;
  reason: string;
  auditLogId: string;
  integrityHash: string;
}
