import crypto from 'crypto';
import {
  AccessPolicy,
  AuditLogEntry,
  ComplianceTag,
  PepEvaluationRequest,
  PepEvaluationResponse,
  PepObligation,
  ServiceName,
  UserIdentity
} from '../src/types.js';
import { tenantManager } from './tenants.js';

// ============================================================================
// PIP — Policy Information Point
// Retrieves stored security policies and subject/resource attributes per tenant
// ============================================================================

export function pipQueryPolicies(
  tenantId: string,
  filters?: {
    status?: string;
    category?: string;
    tag?: string;
    resource?: string;
    code?: string;
  }
): {
  tenantId: string;
  tenantName: string;
  retrievedAt: string;
  totalCount: number;
  policies: AccessPolicy[];
} {
  const tenant = tenantManager.getTenant(tenantId);
  if (!tenant) {
    throw new Error(`Tenant '${tenantId}' not found`);
  }

  let policies = tenant.vectorStore.getAllPolicies();

  if (filters?.status && filters.status !== 'ALL') {
    policies = policies.filter(p => p.status === filters.status);
  }
  if (filters?.category && filters.category !== 'ALL') {
    policies = policies.filter(p => p.category === filters.category);
  }
  if (filters?.tag) {
    const tagLower = filters.tag.toLowerCase();
    policies = policies.filter(p => p.tags.some(t => t.toLowerCase() === tagLower));
  }
  if (filters?.code) {
    const codeLower = filters.code.toLowerCase();
    policies = policies.filter(p => p.code.toLowerCase().includes(codeLower));
  }
  if (filters?.resource) {
    const resLower = filters.resource.toLowerCase();
    policies = policies.filter(p =>
      p.rules.some(r => r.targetResources.some(tr => tr.toLowerCase().includes(resLower))) ||
      p.fullText.toLowerCase().includes(resLower)
    );
  }

  return {
    tenantId: tenant.config.id,
    tenantName: tenant.config.name,
    retrievedAt: new Date().toISOString(),
    totalCount: policies.length,
    policies
  };
}

export function pipGetPolicyByCode(tenantId: string, policyCode: string): AccessPolicy | null {
  const tenant = tenantManager.getTenant(tenantId);
  if (!tenant) {
    throw new Error(`Tenant '${tenantId}' not found`);
  }
  return (
    tenant.vectorStore
      .getAllPolicies()
      .find(p => p.code.toLowerCase() === policyCode.toLowerCase() || p.id === policyCode) || null
  );
}

export function pipResolveSubject(
  tenantId: string,
  idOrEmail: string
): UserIdentity | null {
  const tenant = tenantManager.getTenant(tenantId);
  if (!tenant) {
    throw new Error(`Tenant '${tenantId}' not found`);
  }
  const q = idOrEmail.trim().toLowerCase();
  if (!q) return null;

  return (
    tenant.users.find(
      u =>
        u.id.toLowerCase() === q ||
        u.email.toLowerCase() === q ||
        u.name.toLowerCase() === q ||
        u.name.toLowerCase().includes(q)
    ) || null
  );
}

// ============================================================================
// PDP — Policy Definition Point
// Creates, updates, versions, and deletes security policies per tenant & syncs RAG
// ============================================================================

export function pdpSavePolicy(
  tenantId: string,
  input: Partial<AccessPolicy> & { code: string; title: string; description: string }
): { policy: AccessPolicy; vectorChunkCount: number } {
  const tenant = tenantManager.getTenant(tenantId);
  if (!tenant) {
    throw new Error(`Tenant '${tenantId}' not found`);
  }

  const existing = tenant.vectorStore
    .getAllPolicies()
    .find(p => (input.id && p.id === input.id) || p.code.toLowerCase() === input.code.toLowerCase());

  const nowDate = new Date().toISOString().split('T')[0];
  const nextVersion = existing
    ? input.version && input.version !== existing.version
      ? input.version
      : `${(parseFloat(existing.version || '1.0') + 0.1).toFixed(1)}`
    : input.version || '1.0';

  const policy: AccessPolicy = {
    id: existing?.id || input.id || `pol-${tenant.config.slug}-${Date.now().toString().slice(-5)}`,
    tenantId,
    code: input.code.trim().toUpperCase(),
    title: input.title.trim(),
    category: input.category || 'Financial Governance',
    version: nextVersion,
    status: input.status || 'ACTIVE',
    description: input.description.trim(),
    enforcementLevel: input.enforcementLevel || 'STRICT_ENFORCE',
    tags: (input.tags && input.tags.length > 0 ? input.tags : tenant.config.complianceFrameworks) as ComplianceTag[],
    lastUpdated: nowDate,
    createdBy: input.createdBy || tenant.config.adminActor.name,
    rules:
      input.rules && input.rules.length > 0
        ? input.rules.map((r, idx) => ({
            id: r.id || `${input.code.toLowerCase()}-rule-${idx + 1}`,
            ruleTitle: r.ruleTitle || 'Primary Access Rule',
            conditionDescription: r.conditionDescription || input.description,
            allowedDepartments: r.allowedDepartments?.length ? r.allowedDepartments : ['IT & Security'],
            allowedRoles: r.allowedRoles?.length ? r.allowedRoles : ['Security Admin'],
            targetResources: r.targetResources?.length ? r.targetResources : ['Snowflake:ANALYTICS.SUMMARY_V'],
            maxDurationHours: r.maxDurationHours,
            requiresMFA: r.requiresMFA ?? true,
            requiresJustification: r.requiresJustification ?? true,
            requiresTwoPersonApproval: r.requiresTwoPersonApproval ?? false,
            sodConflictRoles: r.sodConflictRoles || []
          }))
        : [
            {
              id: `${input.code.toLowerCase()}-rule-01`,
              ruleTitle: `${input.title} Standard Rule`,
              conditionDescription: input.description,
              allowedDepartments: ['Finance', 'IT & Security'],
              allowedRoles: ['Analyst', 'Security Admin'],
              targetResources: ['Workday:Reports.Summary'],
              requiresMFA: true,
              requiresJustification: true,
              requiresTwoPersonApproval: false
            }
          ],
    fullText:
      input.fullText?.trim() ||
      `${input.code.toUpperCase()}: ${input.title}\nSection 1. ${input.description}\nSection 2. Enforcement Level: ${input.enforcementLevel || 'STRICT_ENFORCE'}.`
  };

  tenant.vectorStore.upsertPolicy(policy);

  // Record policy creation/update in tenant's Immutable Audit Trail
  const prevHash = tenant.auditLogs[0]?.integrityHash || '0'.repeat(64);
  const rawPayload = `${Date.now()}|${tenantId}|PDP_SAVE|${policy.code}|${policy.version}|${prevHash}`;
  const integrityHash = crypto.createHash('sha256').update(rawPayload).digest('hex');

  const auditEntry: AuditLogEntry = {
    id: `audit-pdp-${Date.now().toString().slice(-5)}`,
    tenantId,
    timestamp: new Date().toISOString(),
    actor: `${policy.createdBy || tenant.config.adminActor.name} (PDP Author)`,
    targetUserId: policy.id,
    targetUserName: `Policy ${policy.code}`,
    targetUserDept: policy.category,
    actionType: 'MODIFY',
    summary: `${existing ? 'Updated' : 'Created'} security policy ${policy.code} (v${policy.version}) in tenant PDP and re-indexed RAG vector store.`,
    servicesAffected: ['Okta'],
    entitlementsDiff: [],
    policyReferences: [`${policy.code} v${policy.version}`],
    justification: `PDP policy lifecycle update (${policy.enforcementLevel})`,
    status: 'EXECUTED',
    previousHash: prevHash,
    integrityHash
  };

  tenant.auditLogs.unshift(auditEntry);
  tenantManager.persist();

  return {
    policy,
    vectorChunkCount: tenant.vectorStore.getVectorChunks().length
  };
}

export function pdpDeletePolicy(tenantId: string, policyId: string): { deleted: boolean; vectorChunkCount: number } {
  const tenant = tenantManager.getTenant(tenantId);
  if (!tenant) {
    throw new Error(`Tenant '${tenantId}' not found`);
  }
  const deleted = tenant.vectorStore.deletePolicy(policyId);
  if (deleted) {
    tenantManager.persist();
  }
  return {
    deleted,
    vectorChunkCount: tenant.vectorStore.getVectorChunks().length
  };
}

// ============================================================================
// PEP — Policy Enforcement Point (Runtime API for Integrated Applications)
// ============================================================================

export function pepEvaluateRuntimeRequest(
  tenantId: string,
  reqBody: PepEvaluationRequest,
  providedApiKey?: string
): PepEvaluationResponse {
  const startTime = Date.now();
  const tenant = tenantManager.getTenant(tenantId);
  if (!tenant) {
    throw new Error(`Tenant '${tenantId}' not found`);
  }

  // Validate PEP API Key if provided or enforce when caller passes non-matching key
  if (providedApiKey !== undefined && providedApiKey !== tenant.config.pepConfig.apiKey) {
    const err: any = new Error('Invalid or mismatched tenant PEP API key');
    err.statusCode = 401;
    throw err;
  }

  // Step 1: PIP Subject Resolution
  const resolvedUser = pipResolveSubject(tenantId, reqBody.subject?.idOrEmail || '');
  const subjectDept = resolvedUser?.department || reqBody.subject?.department || 'Unknown';
  const subjectRole = resolvedUser?.title || reqBody.subject?.role || 'Unknown';
  const subjectRisk = resolvedUser?.riskScore ?? 30;

  // Step 2: PIP Policy Retrieval + RAG Semantic Vector Search on Tenant PDP
  const activePolicies = tenant.vectorStore.getAllPolicies().filter(p => p.status === 'ACTIVE');
  const queryText = `${reqBody.action} ${reqBody.resource} ${reqBody.service || ''} ${subjectDept} ${subjectRole}`;
  const ragMatches = tenant.vectorStore.search(queryText, resolvedUser || undefined, 3);

  // Also check direct resource substring matches in PDP rules
  const resourceLower = (reqBody.resource || '').toLowerCase();
  const directPolicies = activePolicies.filter(p =>
    p.rules.some(r =>
      r.targetResources.some(tr => {
        const trLower = tr.toLowerCase();
        return resourceLower.includes(trLower) || trLower.includes(resourceLower) ||
          resourceLower.split(/[:./_-]/).some(tok => tok.length > 3 && trLower.includes(tok));
      })
    )
  );

  // Combine direct + semantic matches cleanly
  const matchedPolicyMap = new Map<string, { policy: AccessPolicy; score: number }>();
  for (const dp of directPolicies) {
    matchedPolicyMap.set(dp.id, { policy: dp, score: 0.96 });
  }
  for (const rm of ragMatches) {
    const found = activePolicies.find(p => p.id === rm.policyId);
    if (found && !matchedPolicyMap.has(found.id)) {
      matchedPolicyMap.set(found.id, { policy: found, score: rm.similarityScore });
    }
  }

  const matchedEntries = Array.from(matchedPolicyMap.values());
  const obligations: PepObligation[] = [];
  const sodViolations: string[] = [];
  let decision: 'PERMIT' | 'DENY' | 'PERMIT_WITH_OBLIGATIONS' = 'DENY';
  let polpScore = 95;
  const reasons: string[] = [];
  let matchedRuleTitle: string | undefined;

  if (!resolvedUser && !reqBody.subject?.department) {
    decision = 'DENY';
    polpScore = 100;
    reasons.push(`Subject '${reqBody.subject?.idOrEmail}' could not be resolved in tenant PIP directory.`);
  } else if (matchedEntries.length === 0) {
    decision = tenant.config.pdpConfig.defaultEffect === 'ALLOW_WITH_MASKING' ? 'PERMIT_WITH_OBLIGATIONS' : 'DENY';
    polpScore = 90;
    reasons.push(
      decision === 'DENY'
        ? `Default-Deny enforced by tenant PDP: no active security policy authorizes '${reqBody.action}' on '${reqBody.resource}'.`
        : `Permitted under tenant default masking fallback with audit telemetry.`
    );
  } else {
    const primary = matchedEntries[0].policy;
    const rule =
      primary.rules.find(r =>
        r.targetResources.some(tr => resourceLower.includes(tr.toLowerCase()) || tr.toLowerCase().includes(resourceLower))
      ) || primary.rules[0];
    matchedRuleTitle = rule?.ruleTitle;

    const deptAllowed = !rule || rule.allowedDepartments.length === 0 || rule.allowedDepartments.some(d => d.toLowerCase() === subjectDept.toLowerCase());
    const roleAllowed = !rule || rule.allowedRoles.length === 0 || rule.allowedRoles.some(ar =>
      subjectRole.toLowerCase().includes(ar.toLowerCase()) ||
      (resolvedUser?.currentRoles.some(cr => cr.toLowerCase().includes(ar.toLowerCase())) ?? false)
    );

    // Check Segregation of Duties (SoD) conflicts
    if (rule?.sodConflictRoles && resolvedUser) {
      for (const conflictRole of rule.sodConflictRoles) {
        const hasConflict =
          resolvedUser.currentRoles.some(cr => cr.toLowerCase().includes(conflictRole.toLowerCase())) ||
          resolvedUser.activeEntitlements.some(ent =>
            ent.privilegeName.toLowerCase().includes(conflictRole.toLowerCase()) ||
            ent.resourceName.toLowerCase().includes(conflictRole.toLowerCase())
          );
        if (hasConflict) {
          sodViolations.push(`Toxic SoD overlap with held role '${conflictRole}' (${primary.code})`);
        }
      }
    }

    // Check PoLP over-privilege (WRITE/ADMIN/EXPORT on read/masked resources or PROHIBITED policy)
    const isDestructiveOrRaw = reqBody.action === 'WRITE' || reqBody.action === 'ADMIN' || reqBody.action === 'EXPORT';
    const isSummaryOrMaskedResource =
      resourceLower.includes('summary') ||
      resourceLower.includes('masked') ||
      resourceLower.includes('deidentified') ||
      resourceLower.includes('cohort') ||
      primary.fullText.toLowerCase().includes('read-only') ||
      primary.fullText.toLowerCase().includes('prohibited');

    if (primary.enforcementLevel === 'PROHIBITED') {
      decision = 'DENY';
      polpScore = 100;
      reasons.push(`Policy ${primary.code} explicitly PROHIBITS '${reqBody.action}' access to '${reqBody.resource}'.`);
    } else if (sodViolations.length > 0) {
      decision = 'DENY';
      polpScore = 100;
      reasons.push(`Denied due to Segregation of Duties (SoD) conflict under ${primary.code}.`);
    } else if (!deptAllowed && !roleAllowed) {
      decision = 'DENY';
      polpScore = 98;
      reasons.push(
        `Denied: subject department '${subjectDept}' and role '${subjectRole}' are outside ${primary.code} allowlist (${rule?.allowedDepartments.join(', ')}).`
      );
    } else if (isDestructiveOrRaw && isSummaryOrMaskedResource) {
      decision = 'DENY';
      polpScore = 99;
      reasons.push(
        `Principle of Least Privilege (PoLP) violation: '${reqBody.action}' rejected on '${reqBody.resource}'. Policy ${primary.code} restricts this resource to Masked_Read / Read-Only scope.`
      );
      obligations.push({
        type: 'COLUMN_MASKING',
        detail: `Downgrade request to READ with dynamic PII column masking to comply with ${primary.code}.`
      });
    } else if (rule?.requiresMFA && reqBody.subject?.mfaVerified === false) {
      decision = 'DENY';
      polpScore = 96;
      reasons.push(`Hardware MFA verification is mandatory under ${primary.code} (${rule.ruleTitle}).`);
      obligations.push({
        type: 'REQUIRE_MFA',
        detail: 'Step-up WebAuthn/FIDO2 MFA token required before PEP can issue PERMIT.'
      });
    } else if (
      primary.enforcementLevel === 'TIME_BOUND_ONLY' &&
      reqBody.context?.requestedDurationHours &&
      rule?.maxDurationHours &&
      reqBody.context.requestedDurationHours > rule.maxDurationHours
    ) {
      decision = 'DENY';
      polpScore = 97;
      reasons.push(
        `Requested lease (${reqBody.context.requestedDurationHours}h) exceeds maximum TTL of ${rule.maxDurationHours}h mandated by ${primary.code}.`
      );
    } else {
      // Eligible — assemble obligations if needed
      if (isSummaryOrMaskedResource) {
        obligations.push({
          type: 'COLUMN_MASKING',
          detail: 'Mask individual SSN, bank account, MRN, and raw salary fields at query runtime.'
        });
      }
      if (rule?.requiresMFA) {
        obligations.push({
          type: 'REQUIRE_MFA',
          detail: 'Verified hardware MFA assertion bound to session.'
        });
      }
      if (rule?.maxDurationHours) {
        obligations.push({
          type: 'TIME_BOUND_TTL',
          detail: `Enforce automatic token revocation after ${Math.min(reqBody.context?.requestedDurationHours || rule.maxDurationHours, rule.maxDurationHours)} hours.`
        });
      }
      if (rule?.requiresTwoPersonApproval) {
        obligations.push({
          type: 'DUAL_APPROVAL',
          detail: 'Secondary security reviewer co-signature logged.'
        });
      }
      obligations.push({
        type: 'AUDIT_SIEM',
        detail: `Stream runtime access telemetry to ${tenant.config.name} SIEM.`
      });

      decision = obligations.length > 1 ? 'PERMIT_WITH_OBLIGATIONS' : 'PERMIT';
      polpScore = isSummaryOrMaskedResource ? 98 : 94;
      reasons.push(
        `Authorized under ${primary.code} (${primary.title}) for ${resolvedUser?.name || subjectRole} (${subjectDept}). PoLP constraints verified.`
      );
    }
  }

  // If tenant PEP is in PERMISSIVE_AUDIT mode and would have denied, log as shadow deny / permit
  const effectiveDecision =
    tenant.config.pepConfig.enforcementMode === 'PERMISSIVE_AUDIT' && decision === 'DENY'
      ? 'PERMIT_WITH_OBLIGATIONS'
      : decision;
  if (tenant.config.pepConfig.enforcementMode === 'PERMISSIVE_AUDIT' && decision === 'DENY') {
    reasons.push('PEP is running in PERMISSIVE_AUDIT mode: violation logged without blocking runtime traffic.');
  }

  const decisionId = `pep-${tenant.config.slug}-${Date.now().toString().slice(-6)}`;
  const prevHash = tenant.auditLogs[0]?.integrityHash || '0'.repeat(64);
  const rawPayload = `${Date.now()}|${tenantId}|${decisionId}|${effectiveDecision}|${reqBody.subject?.idOrEmail}|${reqBody.resource}|${prevHash}`;
  const integrityHash = crypto.createHash('sha256').update(rawPayload).digest('hex');

  const inferredService: ServiceName =
    reqBody.service ||
    (resourceLower.includes('snowflake')
      ? 'Snowflake'
      : resourceLower.includes('workday')
      ? 'Workday'
      : resourceLower.includes('aws')
      ? 'AWS IAM'
      : resourceLower.includes('github')
      ? 'GitHub Enterprise'
      : resourceLower.includes('salesforce')
      ? 'Salesforce'
      : 'Okta');

  const auditEntry: AuditLogEntry = {
    id: `audit-pep-${Date.now().toString().slice(-5)}`,
    tenantId,
    timestamp: new Date().toISOString(),
    actor: `PEP Runtime API (${reqBody.applicationName || 'Integrated App'})`,
    targetUserId: resolvedUser?.id || reqBody.subject?.idOrEmail || 'unknown',
    targetUserName: resolvedUser?.name || reqBody.subject?.idOrEmail || 'Unknown Subject',
    targetUserDept: subjectDept,
    actionType: 'PEP_ENFORCE',
    summary: `[${effectiveDecision}] ${reqBody.action} on ${reqBody.resource} via ${reqBody.applicationName || 'Runtime Consumer'}`,
    servicesAffected: [inferredService],
    entitlementsDiff: [
      {
        service: inferredService,
        resourceName: reqBody.resource,
        privilegeName: `PEP.${reqBody.action}`,
        permissionType: obligations.some(o => o.type === 'COLUMN_MASKING') ? 'Masked_Read' : 'Read',
        scope: reqBody.context?.environment || 'production',
        action: effectiveDecision === 'DENY' ? 'REMOVE' : 'ADD',
        isSensitive: true,
        rationale: reasons.join(' ')
      }
    ],
    policyReferences: matchedEntries.map(m => `${m.policy.code} (${m.policy.enforcementLevel})`),
    justification: reqBody.context?.justification || `Runtime PEP evaluation (${decisionId})`,
    status: effectiveDecision === 'DENY' ? 'DENY' : 'PERMIT',
    previousHash: prevHash,
    integrityHash
  };

  tenant.auditLogs.unshift(auditEntry);
  tenant.pepEvaluationsCount += 1;
  tenantManager.persist();

  const latencyMs = Math.max(2, Date.now() - startTime);

  return {
    decisionId,
    tenantId: tenant.config.id,
    tenantName: tenant.config.name,
    decision: effectiveDecision,
    enforcementMode: tenant.config.pepConfig.enforcementMode,
    evaluatedAt: new Date().toISOString(),
    latencyMs,
    subject: {
      resolved: Boolean(resolvedUser),
      id: resolvedUser?.id,
      name: resolvedUser?.name,
      email: resolvedUser?.email,
      department: subjectDept,
      title: subjectRole,
      riskScore: subjectRisk
    },
    requestedAction: reqBody.action,
    requestedResource: reqBody.resource,
    matchedPolicies: matchedEntries.map(m => ({
      policyId: m.policy.id,
      policyCode: m.policy.code,
      policyTitle: m.policy.title,
      enforcementLevel: m.policy.enforcementLevel,
      similarityScore: Number(m.score.toFixed(2)),
      ruleMatched: matchedRuleTitle
    })),
    obligations,
    sodViolations,
    polpScore,
    reason: reasons.join(' '),
    auditLogId: auditEntry.id,
    integrityHash
  };
}
