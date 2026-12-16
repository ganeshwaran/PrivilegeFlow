export type AccessActionType = 'GRANT' | 'REVOKE' | 'ELEVATE' | 'BREAK_GLASS' | 'MODIFY';

export type ComplianceTag = 'SOX-404' | 'SOC2-Type2' | 'GDPR-Art32' | 'HIPAA' | 'ISO-27001' | 'PCI-DSS';

export type ServiceName = 'Workday' | 'Okta' | 'Snowflake' | 'AWS IAM' | 'GitHub Enterprise' | 'Salesforce';

export interface UserIdentity {
  id: string;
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
  scope: string; // e.g. "Org-wide", "Finance-only", "Masked-PII", "Read-Only Summary"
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
  sodConflictRoles?: string[]; // Segregation of Duties conflicts
}

export interface AccessPolicy {
  id: string;
  code: string; // e.g., "POL-FIN-402"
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
  riskScore: number; // 0 to 100
  leastPrivilegeAdherence: number; // percentage (e.g. 98%)
  reasons: string[];
  sodConflicts: SodConflict[];
  recommendedSafeguards: string[];
}

export interface PrivilegeRecommendation {
  id: string;
  actionType: AccessActionType;
  actor: string; // e.g. "Sara Chen (IT Admin)"
  targetUser: UserIdentity;
  intentSummary: string;
  proposedChanges: PrivilegeDiffItem[];
  policyCitations: PolicyCitationMatch[];
  riskAssessment: RecommendationRiskAssessment;
  defaultDurationHours: number | null; // null = permanent if allowed
  requiresJustification: boolean;
  suggestedJustification: string;
  readyForExecution: boolean;
}

export interface AuditLogEntry {
  id: string;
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
  status: 'EXECUTED' | 'REVERTED' | 'FAILED' | 'RECONCILED';
  integrityHash: string;
}

export interface ReconciliationItem {
  id: string;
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
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  mcpSteps?: McpExecutionStep[];
  recommendation?: PrivilegeRecommendation;
  isExecuting?: boolean;
  executedAuditId?: string;
}
