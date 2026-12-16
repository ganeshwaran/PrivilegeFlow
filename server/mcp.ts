import crypto from 'crypto';
import { 
  UserIdentity, 
  PrivilegeRecommendation, 
  PrivilegeDiffItem, 
  AuditLogEntry, 
  ReconciliationItem, 
  AccessActionType, 
  McpExecutionStep,
  SodConflict,
  ServiceName
} from '../src/types.js';
import { 
  INITIAL_USERS, 
  INITIAL_AUDIT_LOGS, 
  INITIAL_RECONCILIATION_ITEMS, 
  CONNECTED_SERVICES 
} from './data.js';
import { vectorStore } from './rag.js';

// Stateful in-memory stores for runtime
let usersDatabase: UserIdentity[] = JSON.parse(JSON.stringify(INITIAL_USERS));
let auditLogsDatabase: AuditLogEntry[] = JSON.parse(JSON.stringify(INITIAL_AUDIT_LOGS));
let reconciliationDatabase: ReconciliationItem[] = JSON.parse(JSON.stringify(INITIAL_RECONCILIATION_ITEMS));
let pendingRecommendations = new Map<string, PrivilegeRecommendation>();

export function getUsers(): UserIdentity[] {
  return usersDatabase;
}

export function getAuditLogs(): AuditLogEntry[] {
  return auditLogsDatabase;
}

export function getReconciliationItems(): ReconciliationItem[] {
  return reconciliationDatabase;
}

export function getConnectedServices() {
  return CONNECTED_SERVICES;
}

// MCP Tool 1: Resolve User Identity from enterprise directory
export function resolveUserIdentityTool(query: string): { user: UserIdentity | null; trace: McpExecutionStep } {
  const startTime = Date.now();
  const lower = query.toLowerCase();
  
  let matchedUser = usersDatabase.find(u => 
    lower.includes(u.name.toLowerCase()) || 
    lower.includes(u.name.split(' ')[0].toLowerCase()) ||
    lower.includes(u.email.toLowerCase()) ||
    u.id === query
  ) || null;

  // Fallback heuristic: check for standard names mentioned
  if (!matchedUser) {
    if (lower.includes('john')) matchedUser = usersDatabase.find(u => u.name === 'John Doe') || null;
    else if (lower.includes('elena')) matchedUser = usersDatabase.find(u => u.name === 'Elena Rostova') || null;
    else if (lower.includes('marcus')) matchedUser = usersDatabase.find(u => u.name === 'Marcus Vance') || null;
    else if (lower.includes('priya')) matchedUser = usersDatabase.find(u => u.name === 'Priya Patel') || null;
    else if (lower.includes('david')) matchedUser = usersDatabase.find(u => u.name === 'David Miller') || null;
    else if (lower.includes('alex')) matchedUser = usersDatabase.find(u => u.name === 'Alex Kim') || null;
    else if (lower.includes('sara')) matchedUser = usersDatabase.find(u => u.name === 'Sara Chen') || null;
  }

  const durationMs = Date.now() - startTime;
  const trace: McpExecutionStep = {
    stepId: `step-${Date.now()}-1`,
    stepNumber: 1,
    toolName: 'mcp:identity_directory_resolver',
    label: 'Resolve Target User Identity & Entitlement Baseline',
    status: matchedUser ? 'completed' : 'failed',
    inputSummary: `Query: "${query}"`,
    outputSummary: matchedUser 
      ? `Found ${matchedUser.name} (${matchedUser.title}, ${matchedUser.department}). Active roles: ${matchedUser.currentRoles.length}`
      : 'No target employee matched in directory.',
    durationMs,
    timestamp: new Date().toISOString()
  };

  return { user: matchedUser, trace };
}

// MCP Tool 2: Semantic Policy Search & RAG retrieval
export function semanticPolicySearchTool(intentText: string, targetUser?: UserIdentity): { citations: any[]; trace: McpExecutionStep } {
  const startTime = Date.now();
  const citations = vectorStore.search(intentText, targetUser, 3);
  const durationMs = Date.now() - startTime;

  const topCode = citations.length > 0 ? citations[0].policyCode : 'None';
  const trace: McpExecutionStep = {
    stepId: `step-${Date.now()}-2`,
    stepNumber: 2,
    toolName: 'mcp:rag_policy_vector_search',
    label: 'RAG Semantic Search over Corporate Access Policies',
    status: citations.length > 0 ? 'completed' : 'failed',
    inputSummary: `Embedding semantic search for: "${intentText.substring(0, 45)}..."`,
    outputSummary: `Retrieved ${citations.length} governing policies. Primary: ${topCode} (Match: ${citations[0]?.similarityScore || 0})`,
    durationMs,
    timestamp: new Date().toISOString()
  };

  return { citations, trace };
}

// MCP Tool 3: Simulate Authorization Matrix, SoD Check & Least Privilege Diff
export function simulatePrivilegeConfigurationTool(
  rawPrompt: string, 
  targetUser: UserIdentity, 
  citations: any[]
): { recommendation: PrivilegeRecommendation; trace: McpExecutionStep } {
  const startTime = Date.now();
  const lower = rawPrompt.toLowerCase();
  
  const isRevoke = lower.includes('revoke') || lower.includes('remove') || lower.includes('deprovision') || lower.includes('offboard');
  const isBreakGlass = lower.includes('break glass') || lower.includes('break-glass') || lower.includes('emergency') || lower.includes('incident');
  
  let actionType: AccessActionType = isRevoke ? 'REVOKE' : isBreakGlass ? 'BREAK_GLASS' : 'GRANT';
  let proposedChanges: PrivilegeDiffItem[] = [];
  let sodConflicts: SodConflict[] = [];
  let reasons: string[] = [];
  let safeguards: string[] = [];
  let overallRisk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
  let riskScore = 15;
  let leastPrivilegeAdherence = 96;
  let defaultDurationHours: number | null = null;
  let requiresJustification = false;
  let suggestedJustification = 'Standard operational request aligned with department baseline.';

  // Domain Scenario A: John & Payroll Summary (The primary user scenario)
  if (lower.includes('payroll') || lower.includes('summary report') || (targetUser.name === 'John Doe' && !isRevoke)) {
    actionType = 'GRANT';
    proposedChanges = [
      {
        service: 'Workday',
        resourceName: 'Workday:Reports.Payroll.Summary',
        privilegeName: 'Payroll.Report.Summary.Read',
        permissionType: 'Masked_Read',
        scope: 'Org-wide (Aggregated Dept Totals, SSN/Direct Deposit Masked)',
        action: 'ADD',
        isSensitive: true,
        rationale: 'Enables quarterly FP&A labor cost modeling without exposing raw employee bank PII (POL-FIN-402 §3).'
      },
      {
        service: 'Snowflake',
        resourceName: 'Snowflake:DB_FINANCE.ANALYTICS.PAYROLL_SUMMARY_V',
        privilegeName: 'ROLE_FINANCE_ANALYST',
        permissionType: 'Read',
        scope: 'Finance-Mart (Row-Level Security Filtered)',
        action: 'ADD',
        isSensitive: false,
        rationale: 'Mapped to Snowflake analytical data mart with SHA256 hashed worker IDs (DATA-303 §2).'
      },
      {
        service: 'Okta',
        resourceName: 'Okta:Group-Workday-Payroll-Viewers',
        privilegeName: 'App.SAML.Assign',
        permissionType: 'Read',
        scope: 'Workday SSO Tile',
        action: 'ADD',
        isSensitive: false,
        rationale: 'Federates single sign-on access to Workday Reporting Portal with mandatory WebAuthn MFA.'
      }
    ];

    reasons = [
      `Target user ${targetUser.name} is in Finance Dept (${targetUser.title}), meeting pre-qualification under POL-FIN-402.`,
      'Principle of Least Privilege enforced: write/edit permissions to Workday Payroll Disbursement explicitly excluded.',
      'Dynamic column masking enabled to protect employee banking details and compensation outliers.'
    ];

    safeguards = [
      'Hardware token MFA required on login',
      'Export and bulk download throttled to 500 records/day',
      'Audit telemetry sent to SIEM'
    ];

    overallRisk = 'LOW';
    riskScore = 18;
    leastPrivilegeAdherence = 98;
    requiresJustification = true;
    suggestedJustification = 'FP&A financial variance analysis & quarterly labor cost forecasting.';
  }
  // Domain Scenario B: Alex Kim Revocation (Transfer drift cleanup)
  else if (isRevoke || (targetUser.name === 'Alex Kim' && lower.includes('aws'))) {
    actionType = 'REVOKE';
    proposedChanges = [
      {
        service: 'AWS IAM',
        resourceName: 'AWS IAM:Policy/Prod-ReadOnly-Legacy',
        privilegeName: 'Prod.ReadAccess.Legacy',
        permissionType: 'Read',
        scope: 'AWS Production Account',
        action: 'REMOVE',
        isSensitive: true,
        rationale: 'User transferred to Product Management; production infrastructure access no longer required (SEC-701 §2).'
      },
      {
        service: 'Okta',
        resourceName: 'Okta:Group-AWS-Prod-Viewers',
        privilegeName: 'App.SAML.Remove',
        permissionType: 'Read',
        scope: 'AWS SSO Role',
        action: 'REMOVE',
        isSensitive: false,
        rationale: 'Revokes Okta SAML federation assertion to AWS Console.'
      }
    ];

    reasons = [
      'Removes unneeded legacy cloud entitlement post-department transfer.',
      'Restores compliance with SOC2 CC6.2 and eliminates active permission drift item #rec-001.'
    ];

    safeguards = [
      'Active session tokens revoked immediately across AWS IAM Identity Center.'
    ];

    overallRisk = 'LOW';
    riskScore = 8;
    leastPrivilegeAdherence = 100;
    requiresJustification = false;
    suggestedJustification = 'Deprovisioning legacy infrastructure entitlements following internal transfer.';
  }
  // Domain Scenario C: Break-Glass / Emergency Access (e.g. Marcus or Priya or David)
  else if (isBreakGlass || lower.includes('aws') || lower.includes('incident')) {
    actionType = 'BREAK_GLASS';
    defaultDurationHours = 8;
    proposedChanges = [
      {
        service: 'AWS IAM',
        resourceName: 'AWS IAM:Role/Prod-Emergency-BreakGlass',
        privilegeName: 'EKS.Prod.EmergencyAccess',
        permissionType: 'BreakGlass',
        scope: 'Prod-EKS-Cluster-01',
        action: 'TIME_BOUND',
        isSensitive: true,
        rationale: 'Temporary elevation for critical infrastructure incident triage with automated 8-hour expiry (SEC-701).'
      }
    ];

    reasons = [
      'Emergency elevation grants elevated cluster access.',
      'Mandatory time-box strictly enforced with automatic reconciliation.'
    ];

    safeguards = [
      'Time-To-Live hard capped at 8 hours',
      'All kubectl commands recorded in CloudTrail audit trail',
      'Incident ticket ID required before approval'
    ];

    overallRisk = 'MEDIUM';
    riskScore = 55;
    leastPrivilegeAdherence = 92;
    requiresJustification = true;
    suggestedJustification = 'INC-5832 Emergency triage and pod memory investigation.';
  }
  // Domain Scenario D: Elena / HR Compensation Access
  else if (lower.includes('compensation') || lower.includes('hr') || targetUser.name === 'Elena Rostova') {
    actionType = 'GRANT';
    proposedChanges = [
      {
        service: 'Workday',
        resourceName: 'Workday:HCM.Compensation.Review',
        privilegeName: 'Compensation.Plan.Manage',
        permissionType: 'Write',
        scope: 'Human Resources Org',
        action: 'ADD',
        isSensitive: true,
        rationale: 'Required for annual compensation cycle modeling under POL-HR-109.'
      }
    ];

    reasons = [
      'Target user is in Human Resources (HR Operations Lead).',
      'Compliant with POL-HR-109 personnel data governance.'
    ];

    safeguards = [
      'Changes require secondary signoff from Chief People Officer'
    ];

    overallRisk = 'LOW';
    riskScore = 24;
    leastPrivilegeAdherence = 95;
    requiresJustification = true;
    suggestedJustification = 'Q3 Annual Merit and Equity compensation worksheet preparation.';
  }
  // Default Generic Synthesis
  else {
    actionType = 'GRANT';
    proposedChanges = [
      {
        service: 'Okta',
        resourceName: `Okta:Group-${targetUser.department}-Standard`,
        privilegeName: 'App.ReadAccess',
        permissionType: 'Read',
        scope: `${targetUser.department}-Scoped`,
        action: 'ADD',
        isSensitive: false,
        rationale: 'Standard read-only department privilege configuration.'
      }
    ];
    reasons = [`Configured minimal privilege set matching ${targetUser.name}'s profile.`];
    safeguards = ['Monitored under standard access governance'];
  }

  const recommendationId = `rec-gen-${Date.now()}`;
  const recommendation: PrivilegeRecommendation = {
    id: recommendationId,
    actionType,
    actor: 'Sara Chen (IT Admin)',
    targetUser,
    intentSummary: `${actionType === 'GRANT' ? 'Grant' : actionType === 'REVOKE' ? 'Revoke' : 'Configure'} ${actionType} access to ${targetUser.name} (${targetUser.title}) across ${proposedChanges.map(p => p.service).join(', ')}`,
    proposedChanges,
    policyCitations: citations,
    riskAssessment: {
      overallRisk,
      riskScore,
      leastPrivilegeAdherence,
      reasons,
      sodConflicts,
      recommendedSafeguards: safeguards
    },
    defaultDurationHours,
    requiresJustification,
    suggestedJustification,
    readyForExecution: true
  };

  pendingRecommendations.set(recommendationId, recommendation);

  const durationMs = Date.now() - startTime;
  const trace: McpExecutionStep = {
    stepId: `step-${Date.now()}-3`,
    stepNumber: 3,
    toolName: 'mcp:least_privilege_optimizer',
    label: 'Synthesize Granular Entitlements & Evaluate SoD Risk',
    status: 'completed',
    inputSummary: `Action: ${actionType} | Target: ${targetUser.name} | Services: ${proposedChanges.length}`,
    outputSummary: `Synthesized ${proposedChanges.length} diff items. Least-Privilege Score: ${leastPrivilegeAdherence}%. Risk: ${overallRisk} (${riskScore}/100)`,
    durationMs,
    timestamp: new Date().toISOString()
  };

  return { recommendation, trace };
}

// MCP Tool 4: Provision Access (Commit changes & generate tamper-evident audit trail)
export function executeProvisionAccessTool(
  recommendationId: string, 
  actor: string, 
  customDuration?: number | null, 
  customJustification?: string
): { success: boolean; auditLog: AuditLogEntry; updatedUser: UserIdentity; trace: McpExecutionStep } {
  const startTime = Date.now();
  const rec = pendingRecommendations.get(recommendationId);

  if (!rec) {
    throw new Error(`Recommendation ${recommendationId} not found or already executed.`);
  }

  const targetUserIndex = usersDatabase.findIndex(u => u.id === rec.targetUser.id);
  if (targetUserIndex === -1) {
    throw new Error(`User ${rec.targetUser.id} not found in directory.`);
  }

  const user = usersDatabase[targetUserIndex];
  const updatedUser: UserIdentity = JSON.parse(JSON.stringify(user));

  // Apply diff items to user active entitlements
  for (const diff of rec.proposedChanges) {
    if (diff.action === 'ADD' || diff.action === 'TIME_BOUND') {
      // Avoid duplicate
      const exists = updatedUser.activeEntitlements.some(e => e.resourceName === diff.resourceName && e.service === diff.service);
      if (!exists) {
        updatedUser.activeEntitlements.push({
          id: `ent-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          service: diff.service,
          resourceName: diff.resourceName,
          permissionType: diff.permissionType,
          privilegeName: diff.privilegeName,
          scope: diff.scope,
          isSensitive: diff.isSensitive,
          complianceTags: rec.policyCitations[0]?.complianceTags || ['SOC2-Type2'],
          grantedAt: new Date().toISOString(),
          expiresAt: customDuration ? new Date(Date.now() + customDuration * 3600000).toISOString() : null
        });
      }
    } else if (diff.action === 'REMOVE') {
      updatedUser.activeEntitlements = updatedUser.activeEntitlements.filter(
        e => !(e.resourceName === diff.resourceName && e.service === diff.service)
      );
    }
  }

  // Update in-memory DB
  usersDatabase[targetUserIndex] = updatedUser;

  // Generate SHA256 integrity hash for audit trail
  const rawHashPayload = `${Date.now()}|${actor}|${updatedUser.id}|${rec.actionType}|${JSON.stringify(rec.proposedChanges)}`;
  const integrityHash = crypto.createHash('sha256').update(rawHashPayload).digest('hex');

  const auditEntry: AuditLogEntry = {
    id: `audit-log-${Date.now().toString().slice(-4)}`,
    timestamp: new Date().toISOString(),
    actor: actor || 'Sara Chen (IT Admin)',
    targetUserId: updatedUser.id,
    targetUserName: updatedUser.name,
    targetUserDept: updatedUser.department,
    actionType: rec.actionType,
    summary: `${rec.actionType === 'GRANT' ? 'Provisioned' : rec.actionType === 'REVOKE' ? 'Deprovisioned' : 'Configured'} ${rec.proposedChanges.map(p => `${p.service}: ${p.privilegeName}`).join(', ')} for ${updatedUser.name}`,
    servicesAffected: Array.from(new Set(rec.proposedChanges.map(p => p.service))) as ServiceName[],
    entitlementsDiff: rec.proposedChanges,
    policyReferences: rec.policyCitations.map(c => `${c.policyCode} (${c.policyTitle})`),
    justification: customJustification || rec.suggestedJustification || 'Approved in conversational privilege console.',
    status: 'EXECUTED',
    integrityHash
  };

  auditLogsDatabase.unshift(auditEntry);

  // Update reconciliation table if Alex Kim was remediated
  if (updatedUser.id === 'usr-alex-kim') {
    const recItem = reconciliationDatabase.find(r => r.userId === 'usr-alex-kim');
    if (recItem) {
      recItem.driftStatus = 'IN_SYNC';
      recItem.currentPrivilege = 'None (Revoked per SEC-701)';
      recItem.driftDetails = 'Remediated by IT Admin Sara Chen. Legacy cloud privileges removed.';
      recItem.lastChecked = new Date().toISOString();
    }
  }

  // If John Doe was provisioned, update reconciliation item
  if (updatedUser.id === 'usr-john-doe') {
    const workdayRec = reconciliationDatabase.find(r => r.userId === 'usr-john-doe' && r.service === 'Workday');
    if (workdayRec) {
      workdayRec.currentPrivilege = 'GL.Report.View + Payroll.Summary.Read (Compliant)';
      workdayRec.lastChecked = new Date().toISOString();
    }
  }

  pendingRecommendations.delete(recommendationId);

  const durationMs = Date.now() - startTime;
  const trace: McpExecutionStep = {
    stepId: `step-${Date.now()}-4`,
    stepNumber: 4,
    toolName: 'mcp:downstream_provisioner',
    label: 'Execute Downstream Service API Push & Record Audit Log',
    status: 'completed',
    inputSummary: `Push to: ${auditEntry.servicesAffected.join(', ')}`,
    outputSummary: `Successfully provisioned. Audit Log #${auditEntry.id} generated with integrity hash ${integrityHash.substring(0, 10)}...`,
    durationMs,
    timestamp: new Date().toISOString()
  };

  return {
    success: true,
    auditLog: auditEntry,
    updatedUser,
    trace
  };
}

// MCP Tool 5: Reconcile Drift across all integrated services
export function reconcileAllServicesTool(): { items: ReconciliationItem[]; remediatedCount: number; trace: McpExecutionStep } {
  const startTime = Date.now();
  
  let remediatedCount = 0;
  for (const item of reconciliationDatabase) {
    if (item.driftStatus === 'DRIFT_DETECTED' || item.driftStatus === 'ORPHAN_ACCESS') {
      item.driftStatus = 'IN_SYNC';
      item.currentPrivilege = item.baselinePolicyPrivilege;
      item.driftDetails = 'Auto-remediated against corporate policy baseline.';
      item.lastChecked = new Date().toISOString();
      remediatedCount++;
    }
  }

  const durationMs = Date.now() - startTime;
  const trace: McpExecutionStep = {
    stepId: `step-${Date.now()}-5`,
    stepNumber: 5,
    toolName: 'mcp:realtime_permission_reconciliation',
    label: 'Reconcile Service Entitlements Against Policy Ground Truth',
    status: 'completed',
    inputSummary: 'Scanning Okta, Workday, Snowflake, AWS IAM, GitHub, Salesforce',
    outputSummary: `Reconciled ${reconciliationDatabase.length} items. Repaired ${remediatedCount} drifted privileges.`,
    durationMs,
    timestamp: new Date().toISOString()
  };

  return { items: reconciliationDatabase, remediatedCount, trace };
}
