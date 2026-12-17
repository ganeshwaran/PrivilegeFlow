import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  AccessPolicy,
  AuditLogEntry,
  ComplianceTag,
  PrivilegeRecommendation,
  ReconciliationItem,
  ServiceName,
  TenantConfig,
  TenantSummary,
  UserIdentity
} from '../src/types.js';
import {
  CONNECTED_SERVICES,
  INITIAL_AUDIT_LOGS,
  INITIAL_POLICIES,
  INITIAL_RECONCILIATION_ITEMS,
  INITIAL_USERS
} from './data.js';
import { PolicyVectorStore } from './rag.js';

export interface ConnectedServiceInfo {
  name: ServiceName;
  type: 'Identity Provider' | 'Human Capital ERP' | 'Cloud Data Warehouse' | 'Cloud Infrastructure' | 'Source Code SCM' | 'CRM';
  status: 'CONNECTED_HEALTHY' | 'SYNCING' | 'DRIFT_ALERT';
  latencyMs: number;
  managedEntitlementsCount: number;
  lastSynced: string;
}

export interface TenantInstance {
  config: TenantConfig;
  vectorStore: PolicyVectorStore;
  users: UserIdentity[];
  auditLogs: AuditLogEntry[];
  reconciliationItems: ReconciliationItem[];
  connectedServices: ConnectedServiceInfo[];
  pendingRecommendations: Map<string, PrivilegeRecommendation>;
  pepEvaluationsCount: number;
}

interface PersistedTenantSnapshot {
  config: TenantConfig;
  policies: AccessPolicy[];
  users: UserIdentity[];
  auditLogs: AuditLogEntry[];
  reconciliationItems: ReconciliationItem[];
  connectedServices: ConnectedServiceInfo[];
  pepEvaluationsCount: number;
}

const STORE_FILE_PATH = path.join(process.cwd(), 'server', '.tenant-store.json');

function generateApiKey(slug: string): string {
  const suffix = crypto.createHash('sha256').update(`${slug}-${Date.now()}-${Math.random()}`).digest('hex').slice(0, 24);
  return `pf_live_${slug.replace(/[^a-z0-9]/gi, '').slice(0, 10)}_${suffix}`;
}

function buildSeedTenants(): PersistedTenantSnapshot[] {
  // 1. Acme Global Financial
  const acmeConfig: TenantConfig = {
    id: 'tenant-acme-fin',
    name: 'Acme Global Financial',
    slug: 'acme-fin',
    industry: 'Financial Services & Banking',
    tier: 'Regulated Enterprise',
    primaryDomain: 'acme-financial.com',
    createdAt: '2026-01-12T09:00:00Z',
    adminActor: {
      name: 'Sara Chen',
      email: 'sara.chen@enterprise.org',
      role: 'Lead Security & IT Systems Admin',
      avatar: ''
    },
    complianceFrameworks: ['SOX-404', 'SOC2-Type2', 'GDPR-Art32'],
    pdpConfig: {
      engineMode: 'RAG_HYBRID_ABAC',
      defaultEffect: 'DENY',
      polpThreshold: 92
    },
    pipConfig: {
      endpointPath: '/api/v1/tenants/tenant-acme-fin/pip',
      cacheTtlSeconds: 60,
      attributesSynced: ['department', 'title', 'securityClearance', 'riskScore', 'activeEntitlements', 'mfaVerified']
    },
    pepConfig: {
      endpointPath: '/api/v1/tenants/tenant-acme-fin/pep/enforce',
      apiKey: 'pf_live_acmefin_9f8a2c4b71e04d3a92b1e8c4',
      enforcementMode: 'ENFORCE',
      rateLimitRpm: 12000
    },
    promptPresets: [
      {
        title: 'Grant Payroll Summary (John Doe)',
        prompt: 'As IT admin Sara, grant John access to read payroll summary report of the organization.',
        tag: 'POL-FIN-402'
      },
      {
        title: 'Revoke AWS Cloud Access (Alex Kim)',
        prompt: 'Revoke AWS production access from Alex who transferred to Product.',
        tag: 'SEC-701'
      },
      {
        title: 'Break-Glass Emergency Lease (Marcus)',
        prompt: 'Grant Marcus temporary 8-hour break-glass access to AWS EKS cluster for incident INC-5832.',
        tag: 'SEC-701'
      },
      {
        title: 'HR Compensation Worksheet (Elena)',
        prompt: 'Configure HR compensation review worksheet privileges for Elena in Workday.',
        tag: 'POL-HR-109'
      }
    ]
  };

  // 2. NovaCare Health Systems
  const novaPolicies: AccessPolicy[] = [
    {
      id: 'nova-hipaa-101',
      tenantId: 'tenant-novacare-health',
      code: 'HIPAA-101',
      title: 'Clinical EHR & De-Identified Patient Cohort Access Standard',
      category: 'Customer PII',
      version: '2.4',
      status: 'ACTIVE',
      description: 'Restricts clinical analytics queries to HIPAA Safe-Harbor de-identified cohort views while blocking raw MRN/SSN exports.',
      enforcementLevel: 'STRICT_ENFORCE',
      tags: ['HIPAA', 'SOC2-Type2', 'GDPR-Art32'],
      lastUpdated: '2026-08-10',
      createdBy: 'Dr. Aris Thorne',
      rules: [
        {
          id: 'nova-rule-01',
          ruleTitle: 'De-Identified Cohort Masked Read Only',
          conditionDescription: 'Clinical analysts and biostatisticians may read de-identified patient outcome cohorts in Snowflake with dynamic masking on MRN, DOB, and SSN.',
          allowedDepartments: ['Engineering', 'Finance', 'IT & Security'],
          allowedRoles: ['Clinical Data Analyst', 'Biostatistics Lead', 'CISO'],
          targetResources: ['Snowflake:CLINICAL.COHORT_DEIDENTIFIED_V', 'Workday:Clinical.Outcomes.Summary'],
          requiresMFA: true,
          requiresJustification: true,
          requiresTwoPersonApproval: false,
          sodConflictRoles: ['External Billing Exporter']
        }
      ],
      fullText: `HIPAA-101: Clinical EHR & De-Identified Patient Cohort Access Standard\nSection 1. All analytical access to patient outcomes must use Safe-Harbor de-identified views (CLINICAL.COHORT_DEIDENTIFIED_V).\nSection 2. Raw PHI exports (MRN, SSN, residential address) are strictly PROHIBITED outside emergency clinical care.`
    },
    {
      id: 'nova-clin-404',
      tenantId: 'tenant-novacare-health',
      code: 'CLIN-404',
      title: 'Emergency Trauma & ICU Break-Glass EHR Elevation',
      category: 'Emergency Access',
      version: '1.9',
      status: 'ACTIVE',
      description: 'Enforces 4-hour maximum TTL and mandatory incident tracking for emergency patient chart overrides.',
      enforcementLevel: 'TIME_BOUND_ONLY',
      tags: ['HIPAA', 'ISO-27001'],
      lastUpdated: '2026-08-18',
      createdBy: 'Dr. Aris Thorne',
      rules: [
        {
          id: 'nova-rule-02',
          ruleTitle: 'Time-Bound Emergency Clinical Override',
          conditionDescription: 'Attending physicians or clinical leads may invoke 4-hour break-glass EHR elevation during active trauma codes with immediate SIEM audit logging.',
          allowedDepartments: ['IT & Security', 'Human Resources', 'Customer Support'],
          allowedRoles: ['Chief Medical Officer', 'Trauma Lead', 'CISO'],
          targetResources: ['AWS IAM:Role/Clinical-EHR-BreakGlass', 'Salesforce:HealthCloud.EmergencyChart'],
          maxDurationHours: 4,
          requiresMFA: true,
          requiresJustification: true,
          requiresTwoPersonApproval: true
        }
      ],
      fullText: `CLIN-404: Emergency Trauma Break-Glass Standard\nSection 1. Break-glass overrides auto-expire after 4 hours.\nSection 2. Every chart view during break-glass triggers a mandatory HIPAA Privacy Officer review.`
    },
    {
      id: 'nova-sod-205',
      tenantId: 'tenant-novacare-health',
      code: 'HIPAA-205',
      title: 'Pharmacy Formulary & Claims Adjudication SoD Policy',
      category: 'Financial Governance',
      version: '3.0',
      status: 'ACTIVE',
      description: 'Prevents toxic combinations between claims submission, formulary edits, and reimbursement release.',
      enforcementLevel: 'STRICT_ENFORCE',
      tags: ['HIPAA', 'SOX-404'],
      lastUpdated: '2026-07-29',
      createdBy: 'Dr. Aris Thorne',
      rules: [
        {
          id: 'nova-rule-03',
          ruleTitle: 'Claims Approver vs Reimbursement Releaser Separation',
          conditionDescription: 'Identities holding Workday Medical Claims approval cannot concurrently hold Snowflake raw reimbursement write access.',
          allowedDepartments: ['Finance'],
          allowedRoles: ['Healthcare Finance Controller'],
          targetResources: ['Workday:Healthcare.Claims.Release'],
          requiresMFA: true,
          requiresJustification: true,
          requiresTwoPersonApproval: true,
          sodConflictRoles: ['Claims Adjudication Writer']
        }
      ],
      fullText: `HIPAA-205: Healthcare Financial & Claims Segregation of Duties\nSection 1. Zero toxic overlap between claims entry and payment disbursement.`
    }
  ];

  const novaUsers: UserIdentity[] = [
    {
      id: 'usr-nova-aris',
      tenantId: 'tenant-novacare-health',
      name: 'Dr. Aris Thorne',
      email: 'aris.thorne@novacare.org',
      department: 'IT & Security',
      title: 'Chief Information Security Officer',
      manager: 'Board Audit Committee',
      securityClearance: 'Top Secret',
      avatar: '',
      status: 'ACTIVE',
      riskScore: 10,
      currentRoles: ['CISO', 'Okta Tenant Admin', 'HIPAA Privacy Lead'],
      activeEntitlements: [
        {
          id: 'ent-nova-1',
          service: 'Okta',
          resourceName: 'Okta:NovaCare-Admin',
          permissionType: 'Admin',
          privilegeName: 'TenantSuperAdmin',
          scope: 'NovaCare-Org',
          isSensitive: true,
          complianceTags: ['HIPAA', 'SOC2-Type2'],
          grantedAt: '2025-02-01'
        }
      ]
    },
    {
      id: 'usr-nova-maya',
      tenantId: 'tenant-novacare-health',
      name: 'Maya Lin',
      email: 'maya.lin@novacare.org',
      department: 'Engineering',
      title: 'Clinical Data Analyst',
      manager: 'Dr. Aris Thorne',
      securityClearance: 'Secret',
      avatar: '',
      status: 'ACTIVE',
      riskScore: 19,
      currentRoles: ['Clinical Analytics Reader', 'Snowflake BI User'],
      activeEntitlements: [
        {
          id: 'ent-nova-2',
          service: 'Snowflake',
          resourceName: 'Snowflake:CLINICAL.READMISSIONS_AGG',
          permissionType: 'Masked_Read',
          privilegeName: 'ROLE_CLINICAL_AGG_VIEW',
          scope: 'De-Identified Only',
          isSensitive: false,
          complianceTags: ['HIPAA'],
          grantedAt: '2025-06-14'
        }
      ]
    },
    {
      id: 'usr-nova-liam',
      tenantId: 'tenant-novacare-health',
      name: 'Dr. Liam OConnor',
      email: 'liam.oconnor@novacare.org',
      department: 'Customer Support',
      title: 'Chief Medical Officer',
      manager: 'CEO',
      securityClearance: 'Top Secret',
      avatar: '',
      status: 'ACTIVE',
      riskScore: 25,
      currentRoles: ['Chief Medical Officer', 'Trauma Lead'],
      activeEntitlements: [
        {
          id: 'ent-nova-3',
          service: 'Salesforce',
          resourceName: 'Salesforce:HealthCloud.ClinicalSummary',
          permissionType: 'Read',
          privilegeName: 'Clinical.Summary.View',
          scope: 'Regional Hospitals',
          isSensitive: true,
          complianceTags: ['HIPAA'],
          grantedAt: '2025-03-22'
        }
      ]
    },
    {
      id: 'usr-nova-noah',
      tenantId: 'tenant-novacare-health',
      name: 'Noah Patel',
      email: 'noah.patel@novacare.org',
      department: 'Customer Support',
      title: 'Patient Intake Coordinator',
      manager: 'Dr. Liam OConnor',
      securityClearance: 'Confidential',
      avatar: '',
      status: 'ACTIVE',
      riskScore: 42,
      currentRoles: ['Patient Intake Tier 1', 'Legacy EHR Exporter'],
      activeEntitlements: [
        {
          id: 'ent-nova-4',
          service: 'AWS IAM',
          resourceName: 'AWS IAM:Policy/Legacy-PHI-Export-Read',
          permissionType: 'Read',
          privilegeName: 'Legacy.PHI.Read',
          scope: 'Clinic-West',
          isSensitive: true,
          complianceTags: ['HIPAA'],
          grantedAt: '2024-10-05'
        }
      ]
    }
  ];

  const novaAuditLogs: AuditLogEntry[] = [
    {
      id: 'nova-audit-102',
      tenantId: 'tenant-novacare-health',
      timestamp: '2026-08-25T09:15:00Z',
      actor: 'Dr. Aris Thorne (CISO)',
      targetUserId: 'usr-nova-maya',
      targetUserName: 'Maya Lin',
      targetUserDept: 'Engineering',
      actionType: 'GRANT',
      summary: 'Provisioned Safe-Harbor De-Identified Clinical Readmissions View in Snowflake',
      servicesAffected: ['Snowflake', 'Okta'],
      entitlementsDiff: [
        {
          service: 'Snowflake',
          resourceName: 'Snowflake:CLINICAL.READMISSIONS_AGG',
          privilegeName: 'ROLE_CLINICAL_AGG_VIEW',
          permissionType: 'Masked_Read',
          scope: 'De-Identified Cohort Only',
          action: 'ADD',
          isSensitive: true,
          rationale: 'Compliant with HIPAA-101 Safe Harbor de-identification standard.'
        }
      ],
      policyReferences: ['HIPAA-101 §1'],
      justification: 'Q3 hospital readmission analytics program',
      status: 'EXECUTED',
      integrityHash: crypto.createHash('sha256').update('nova-genesis-102').digest('hex')
    }
  ];

  const novaRecs: ReconciliationItem[] = [
    {
      id: 'nova-rec-1',
      tenantId: 'tenant-novacare-health',
      service: 'AWS IAM',
      resource: 'AWS IAM:Policy/Legacy-PHI-Export-Read',
      userId: 'usr-nova-noah',
      userName: 'Noah Patel',
      userDept: 'Customer Support',
      currentPrivilege: 'Legacy.PHI.Read (Active)',
      baselinePolicyPrivilege: 'Revoked per HIPAA-101 §2',
      driftStatus: 'DRIFT_DETECTED',
      driftDetails: 'Legacy PHI export bucket read policy remains attached after migration to Salesforce HealthCloud.',
      lastChecked: '2026-08-25T11:20:00Z',
      remediationAction: 'Revoke legacy AWS PHI read policy.'
    },
    {
      id: 'nova-rec-2',
      tenantId: 'tenant-novacare-health',
      service: 'Snowflake',
      resource: 'Snowflake:CLINICAL.READMISSIONS_AGG',
      userId: 'usr-nova-maya',
      userName: 'Maya Lin',
      userDept: 'Engineering',
      currentPrivilege: 'ROLE_CLINICAL_AGG_VIEW (Active)',
      baselinePolicyPrivilege: 'ROLE_CLINICAL_AGG_VIEW (HIPAA-101 Compliant)',
      driftStatus: 'IN_SYNC',
      driftDetails: 'Dynamic MRN/SSN masking verified active on Snowflake warehouse.',
      lastChecked: '2026-08-25T11:40:00Z',
      remediationAction: 'No action required.'
    }
  ];

  const novaConfig: TenantConfig = {
    id: 'tenant-novacare-health',
    name: 'NovaCare Health Systems',
    slug: 'novacare-health',
    industry: 'Healthcare & Clinical Informatics',
    tier: 'Regulated Enterprise',
    primaryDomain: 'novacare.org',
    createdAt: '2026-02-04T11:30:00Z',
    adminActor: {
      name: 'Dr. Aris Thorne',
      email: 'aris.thorne@novacare.org',
      role: 'CISO & HIPAA Privacy Lead',
      avatar: ''
    },
    complianceFrameworks: ['HIPAA', 'SOC2-Type2', 'ISO-27001'],
    pdpConfig: {
      engineMode: 'STRICT_RBAC_ABAC',
      defaultEffect: 'DENY',
      polpThreshold: 95
    },
    pipConfig: {
      endpointPath: '/api/v1/tenants/tenant-novacare-health/pip',
      cacheTtlSeconds: 30,
      attributesSynced: ['department', 'title', 'securityClearance', 'riskScore', 'hipaaTrainingValid', 'mfaVerified']
    },
    pepConfig: {
      endpointPath: '/api/v1/tenants/tenant-novacare-health/pep/enforce',
      apiKey: 'pf_live_novacare_4c1d9e028a7b5f31e2c89d10',
      enforcementMode: 'ENFORCE',
      rateLimitRpm: 8000
    },
    promptPresets: [
      {
        title: 'Grant De-Identified Cohort (Maya Lin)',
        prompt: 'Grant Maya Lin masked read access to de-identified patient cohort summary in Snowflake.',
        tag: 'HIPAA-101'
      },
      {
        title: 'Revoke Legacy PHI Access (Noah Patel)',
        prompt: 'Revoke legacy AWS PHI export access from Noah Patel.',
        tag: 'HIPAA-101'
      },
      {
        title: 'Trauma Break-Glass EHR (Dr. Liam)',
        prompt: 'Grant Dr. Liam emergency 4-hour break-glass EHR access for trauma incident INC-904.',
        tag: 'CLIN-404'
      }
    ]
  };

  // 3. Vertex Cloud Robotics
  const vertexPolicies: AccessPolicy[] = [
    {
      id: 'vtx-sec-100',
      tenantId: 'tenant-vertex-cloud',
      code: 'VTX-SEC-100',
      title: 'Production Robotics Firmware & Fleet Cluster Break-Glass',
      category: 'Infrastructure & Cloud',
      version: '3.1',
      status: 'ACTIVE',
      description: 'Governs ephemeral production Kubernetes and OTA firmware signing access for autonomous robotics fleets.',
      enforcementLevel: 'TIME_BOUND_ONLY',
      tags: ['ISO-27001', 'SOC2-Type2'],
      lastUpdated: '2026-08-14',
      createdBy: 'Elena Vance',
      rules: [
        {
          id: 'vtx-rule-01',
          ruleTitle: 'OTA Firmware Signing & Prod Fleet Lease',
          conditionDescription: 'Firmware engineers and SREs require dual-person approval and hardware MFA for time-bound production fleet access capped at 8 hours.',
          allowedDepartments: ['Engineering', 'IT & Security'],
          allowedRoles: ['Robotics Firmware Engineer', 'Site Reliability Engineer', 'Principal Platform Security'],
          targetResources: ['AWS IAM:Role/Fleet-OTA-Signing-JIT', 'GitHub:Repo/Firmware-Signing-Keys'],
          maxDurationHours: 8,
          requiresMFA: true,
          requiresJustification: true,
          requiresTwoPersonApproval: true
        }
      ],
      fullText: `VTX-SEC-100: Production Fleet & Firmware Signing Standard\nSection 1. Permanent firmware signing keys are strictly prohibited.\nSection 2. JIT leases expire automatically after 8 hours.`
    },
    {
      id: 'vtx-data-500',
      tenantId: 'tenant-vertex-cloud',
      code: 'VTX-DATA-500',
      title: 'Fleet Telemetry & FinOps Cost Summary Policy',
      category: 'Financial Governance',
      version: '2.0',
      status: 'ACTIVE',
      description: 'Provides FinOps analysts masked read access to cloud telemetry unit economics while protecting customer warehouse location PII.',
      enforcementLevel: 'STRICT_ENFORCE',
      tags: ['SOC2-Type2', 'GDPR-Art32', 'PCI-DSS'],
      lastUpdated: '2026-08-02',
      createdBy: 'Elena Vance',
      rules: [
        {
          id: 'vtx-rule-02',
          ruleTitle: 'FinOps Aggregated Telemetry Cost Summary',
          conditionDescription: 'FinOps analysts may query aggregated AWS/Snowflake unit cost tables with customer warehouse geo-coordinates masked.',
          allowedDepartments: ['Finance', 'IT & Security'],
          allowedRoles: ['FinOps Analyst', 'Controller'],
          targetResources: ['Snowflake:FINOPS.FLEET_UNIT_COSTS_V', 'Workday:Reports.CloudSpend.Summary'],
          requiresMFA: true,
          requiresJustification: true,
          requiresTwoPersonApproval: false
        }
      ],
      fullText: `VTX-DATA-500: Fleet Telemetry & FinOps Governance\nSection 1. FinOps analysts receive Masked_Read on Snowflake:FINOPS.FLEET_UNIT_COSTS_V.`
    }
  ];

  const vertexUsers: UserIdentity[] = [
    {
      id: 'usr-vtx-elena',
      tenantId: 'tenant-vertex-cloud',
      name: 'Elena Vance',
      email: 'elena.vance@vertexcloud.io',
      department: 'IT & Security',
      title: 'Principal Platform Security Lead',
      manager: 'CTO',
      securityClearance: 'Top Secret',
      avatar: '',
      status: 'ACTIVE',
      riskScore: 14,
      currentRoles: ['Platform Security Admin', 'Okta Root Admin'],
      activeEntitlements: [
        {
          id: 'ent-vtx-1',
          service: 'Okta',
          resourceName: 'Okta:Vertex-Admin',
          permissionType: 'Admin',
          privilegeName: 'SuperAdminAccess',
          scope: 'Vertex-Global',
          isSensitive: true,
          complianceTags: ['ISO-27001', 'SOC2-Type2'],
          grantedAt: '2025-01-15'
        }
      ]
    },
    {
      id: 'usr-vtx-kai',
      tenantId: 'tenant-vertex-cloud',
      name: 'Kai Nakamura',
      email: 'kai.nakamura@vertexcloud.io',
      department: 'Engineering',
      title: 'Robotics Firmware Engineer',
      manager: 'VP Hardware',
      securityClearance: 'Secret',
      avatar: '',
      status: 'ACTIVE',
      riskScore: 31,
      currentRoles: ['Firmware Contributor', 'GitHub Robotics Member'],
      activeEntitlements: [
        {
          id: 'ent-vtx-2',
          service: 'GitHub Enterprise',
          resourceName: 'GitHub:Repo/Autonomous-Nav-Core',
          permissionType: 'Write',
          privilegeName: 'Repo.Write',
          scope: 'Nav-Team',
          isSensitive: true,
          complianceTags: ['ISO-27001'],
          grantedAt: '2025-05-19'
        }
      ]
    },
    {
      id: 'usr-vtx-sophia',
      tenantId: 'tenant-vertex-cloud',
      name: 'Sophia Martinez',
      email: 'sophia.martinez@vertexcloud.io',
      department: 'Finance',
      title: 'FinOps Analyst',
      manager: 'VP Finance',
      securityClearance: 'Confidential',
      avatar: '',
      status: 'ACTIVE',
      riskScore: 16,
      currentRoles: ['FinOps Viewer', 'Cloud Billing Reader'],
      activeEntitlements: [
        {
          id: 'ent-vtx-3',
          service: 'Workday',
          resourceName: 'Workday:Reports.CloudSpend.Summary',
          permissionType: 'Masked_Read',
          privilegeName: 'CloudSpend.Summary.Read',
          scope: 'Aggregated Fleet Cost',
          isSensitive: false,
          complianceTags: ['SOC2-Type2'],
          grantedAt: '2025-04-08'
        }
      ]
    }
  ];

  const vertexAuditLogs: AuditLogEntry[] = [
    {
      id: 'vtx-audit-201',
      tenantId: 'tenant-vertex-cloud',
      timestamp: '2026-08-25T08:40:00Z',
      actor: 'Elena Vance (Platform Security)',
      targetUserId: 'usr-vtx-kai',
      targetUserName: 'Kai Nakamura',
      targetUserDept: 'Engineering',
      actionType: 'BREAK_GLASS',
      summary: 'Leased 6-hour OTA Firmware Signing JIT role for Release v4.12 hotfix',
      servicesAffected: ['AWS IAM', 'GitHub Enterprise'],
      entitlementsDiff: [
        {
          service: 'AWS IAM',
          resourceName: 'AWS IAM:Role/Fleet-OTA-Signing-JIT',
          privilegeName: 'OTA.Signer.Ephemeral',
          permissionType: 'BreakGlass',
          scope: 'Staging-Fleet-04',
          action: 'TIME_BOUND',
          isSensitive: true,
          rationale: 'Time-bound OTA signing release window under VTX-SEC-100.'
        }
      ],
      policyReferences: ['VTX-SEC-100 §1'],
      justification: 'Release v4.12 LIDAR calibration firmware patch',
      status: 'EXECUTED',
      integrityHash: crypto.createHash('sha256').update('vtx-genesis-201').digest('hex')
    }
  ];

  const vertexRecs: ReconciliationItem[] = [
    {
      id: 'vtx-rec-1',
      tenantId: 'tenant-vertex-cloud',
      service: 'GitHub Enterprise',
      resource: 'GitHub:Repo/Autonomous-Nav-Core',
      userId: 'usr-vtx-kai',
      userName: 'Kai Nakamura',
      userDept: 'Engineering',
      currentPrivilege: 'Repo.Write (Active)',
      baselinePolicyPrivilege: 'Repo.Write (Compliant with VTX-SEC-100)',
      driftStatus: 'IN_SYNC',
      driftDetails: 'Branch protection rules and signed commit enforcement verified.',
      lastChecked: '2026-08-25T11:30:00Z',
      remediationAction: 'No action required.'
    }
  ];

  const vertexConfig: TenantConfig = {
    id: 'tenant-vertex-cloud',
    name: 'Vertex Cloud Robotics',
    slug: 'vertex-cloud',
    industry: 'Autonomous Systems & Cloud SaaS',
    tier: 'Enterprise',
    primaryDomain: 'vertexcloud.io',
    createdAt: '2026-03-19T14:15:00Z',
    adminActor: {
      name: 'Elena Vance',
      email: 'elena.vance@vertexcloud.io',
      role: 'Principal Platform Security',
      avatar: ''
    },
    complianceFrameworks: ['ISO-27001', 'SOC2-Type2', 'PCI-DSS'],
    pdpConfig: {
      engineMode: 'RAG_HYBRID_ABAC',
      defaultEffect: 'DENY',
      polpThreshold: 90
    },
    pipConfig: {
      endpointPath: '/api/v1/tenants/tenant-vertex-cloud/pip',
      cacheTtlSeconds: 45,
      attributesSynced: ['department', 'title', 'securityClearance', 'riskScore', 'hardwareKeyPresent', 'mfaVerified']
    },
    pepConfig: {
      endpointPath: '/api/v1/tenants/tenant-vertex-cloud/pep/enforce',
      apiKey: 'pf_live_vertex_7a2e5b9104c6d3f881a0b2e7',
      enforcementMode: 'ENFORCE',
      rateLimitRpm: 15000
    },
    promptPresets: [
      {
        title: 'FinOps Unit Cost Summary (Sophia)',
        prompt: 'Grant Sophia Martinez masked read access to fleet unit cost summary in Snowflake.',
        tag: 'VTX-DATA-500'
      },
      {
        title: 'OTA Firmware Break-Glass (Kai)',
        prompt: 'Grant Kai Nakamura 8-hour emergency break-glass access for OTA firmware signing incident INC-774.',
        tag: 'VTX-SEC-100'
      }
    ]
  };

  return [
    {
      config: acmeConfig,
      policies: INITIAL_POLICIES.map(p => ({ ...p, tenantId: acmeConfig.id, createdBy: 'Sara Chen' })),
      users: INITIAL_USERS.map(u => ({ ...u, tenantId: acmeConfig.id })),
      auditLogs: INITIAL_AUDIT_LOGS.map(l => ({ ...l, tenantId: acmeConfig.id })),
      reconciliationItems: INITIAL_RECONCILIATION_ITEMS.map(r => ({ ...r, tenantId: acmeConfig.id })),
      connectedServices: JSON.parse(JSON.stringify(CONNECTED_SERVICES)),
      pepEvaluationsCount: 14
    },
    {
      config: novaConfig,
      policies: novaPolicies,
      users: novaUsers,
      auditLogs: novaAuditLogs,
      reconciliationItems: novaRecs,
      connectedServices: JSON.parse(JSON.stringify(CONNECTED_SERVICES)).map((s: ConnectedServiceInfo) => ({
        ...s,
        status: s.name === 'AWS IAM' ? 'DRIFT_ALERT' : 'CONNECTED_HEALTHY',
        managedEntitlementsCount: Math.max(18, Math.round(s.managedEntitlementsCount * 0.65))
      })),
      pepEvaluationsCount: 9
    },
    {
      config: vertexConfig,
      policies: vertexPolicies,
      users: vertexUsers,
      auditLogs: vertexAuditLogs,
      reconciliationItems: vertexRecs,
      connectedServices: JSON.parse(JSON.stringify(CONNECTED_SERVICES)).map((s: ConnectedServiceInfo) => ({
        ...s,
        status: 'CONNECTED_HEALTHY',
        managedEntitlementsCount: Math.max(12, Math.round(s.managedEntitlementsCount * 0.5))
      })),
      pepEvaluationsCount: 6
    }
  ];
}

class TenantManager {
  private tenants = new Map<string, TenantInstance>();

  constructor() {
    this.loadOrSeed();
  }

  private loadOrSeed() {
    let snapshots: PersistedTenantSnapshot[] = [];
    if (fs.existsSync(STORE_FILE_PATH)) {
      try {
        const raw = fs.readFileSync(STORE_FILE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          snapshots = parsed;
        }
      } catch (err) {
        console.warn('Could not read tenant store snapshot, re-seeding:', err);
      }
    }

    if (snapshots.length === 0) {
      snapshots = buildSeedTenants();
    }

    for (const snap of snapshots) {
      this.tenants.set(snap.config.id, {
        config: snap.config,
        vectorStore: new PolicyVectorStore(snap.config.id, snap.policies),
        users: snap.users,
        auditLogs: snap.auditLogs,
        reconciliationItems: snap.reconciliationItems,
        connectedServices: snap.connectedServices,
        pendingRecommendations: new Map(),
        pepEvaluationsCount: snap.pepEvaluationsCount || 0
      });
    }

    this.persist();
  }

  public persist() {
    try {
      const snapshots: PersistedTenantSnapshot[] = Array.from(this.tenants.values()).map(t => ({
        config: t.config,
        policies: t.vectorStore.getAllPolicies(),
        users: t.users,
        auditLogs: t.auditLogs,
        reconciliationItems: t.reconciliationItems,
        connectedServices: t.connectedServices,
        pepEvaluationsCount: t.pepEvaluationsCount
      }));
      fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(snapshots, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Failed to persist tenant store:', err);
    }
  }

  public listTenants(): TenantSummary[] {
    return Array.from(this.tenants.values()).map(t => {
      const policies = t.vectorStore.getAllPolicies();
      return {
        ...t.config,
        stats: {
          userCount: t.users.length,
          policyCount: policies.length,
          activePolicyCount: policies.filter(p => p.status === 'ACTIVE').length,
          vectorChunkCount: t.vectorStore.getVectorChunks().length,
          auditLogCount: t.auditLogs.length,
          driftCount: t.reconciliationItems.filter(r => r.driftStatus !== 'IN_SYNC').length,
          pepEvaluationsCount: t.pepEvaluationsCount
        }
      };
    });
  }

  public getTenant(tenantId: string): TenantInstance | undefined {
    return this.tenants.get(tenantId);
  }

  public getDefaultTenantId(): string {
    return 'tenant-acme-fin';
  }

  public createCustomerTenant(input: {
    name: string;
    industry: string;
    primaryDomain: string;
    tier?: 'Enterprise' | 'Regulated Enterprise' | 'Scale';
    adminName: string;
    adminEmail: string;
    adminRole?: string;
    complianceFrameworks: ComplianceTag[];
    enforcementMode?: 'ENFORCE' | 'PERMISSIVE_AUDIT';
    seedStarterPolicy?: boolean;
  }): TenantSummary {
    const slug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 24) || `customer-${Date.now()}`;
    const tenantId = `tenant-${slug}-${Date.now().toString().slice(-4)}`;
    const apiKey = generateApiKey(slug);

    const starterPolicyCode = `${slug.slice(0, 4).toUpperCase()}-POL-101`;
    const starterPolicies: AccessPolicy[] = input.seedStarterPolicy !== false
      ? [
          {
            id: `${tenantId}-pol-101`,
            tenantId,
            code: starterPolicyCode,
            title: `${input.name} Baseline Least-Privilege Access Standard`,
            category: 'Financial Governance',
            version: '1.0',
            status: 'ACTIVE',
            description: `Default customer PDP baseline enforcing masked read-only analytics and hardware MFA across ${input.name} services.`,
            enforcementLevel: 'STRICT_ENFORCE',
            tags: input.complianceFrameworks.length > 0 ? input.complianceFrameworks : ['SOC2-Type2'],
            lastUpdated: new Date().toISOString().split('T')[0],
            createdBy: input.adminName,
            rules: [
              {
                id: `${tenantId}-rule-01`,
                ruleTitle: 'Standard Department Read-Only & Masked Analytics',
                conditionDescription: `Members of ${input.name} Finance or Engineering may be provisioned Read-Only / Masked_Read access to summary views with MFA enabled.`,
                allowedDepartments: ['Finance', 'Engineering', 'IT & Security'],
                allowedRoles: ['Analyst', 'Engineer', 'Security Admin', input.adminRole || 'IT Administrator'],
                targetResources: ['Snowflake:ANALYTICS.ORG_SUMMARY_V', 'Workday:Reports.Summary'],
                requiresMFA: true,
                requiresJustification: true,
                requiresTwoPersonApproval: false
              }
            ],
            fullText: `${starterPolicyCode}: ${input.name} Baseline Access Governance\nSection 1. Enforces Principle of Least Privilege (PoLP) and column-level PII masking across integrated SaaS tools.\nSection 2. All runtime PEP decisions are cryptographically logged to ${input.name}'s isolated audit ledger.`
          }
        ]
      : [];

    const adminUser: UserIdentity = {
      id: `usr-${tenantId}-admin`,
      tenantId,
      name: input.adminName,
      email: input.adminEmail,
      department: 'IT & Security',
      title: input.adminRole || 'IT & Security Administrator',
      manager: 'Executive Sponsor',
      securityClearance: 'Top Secret',
      avatar: '',
      status: 'ACTIVE',
      riskScore: 10,
      currentRoles: ['Tenant Super Admin', 'PDP Policy Author'],
      activeEntitlements: [
        {
          id: `ent-${tenantId}-1`,
          service: 'Okta',
          resourceName: `Okta:${slug}-AdminConsole`,
          permissionType: 'Admin',
          privilegeName: 'TenantAdmin',
          scope: `${input.name} Org`,
          isSensitive: true,
          complianceTags: input.complianceFrameworks.length > 0 ? input.complianceFrameworks : ['SOC2-Type2'],
          grantedAt: new Date().toISOString().split('T')[0]
        }
      ]
    };

    const genesisAudit: AuditLogEntry = {
      id: `audit-${tenantId}-001`,
      tenantId,
      timestamp: new Date().toISOString(),
      actor: `${input.adminName} (Tenant Provisioner)`,
      targetUserId: adminUser.id,
      targetUserName: adminUser.name,
      targetUserDept: adminUser.department,
      actionType: 'GRANT',
      summary: `Initialized isolated customer tenant '${input.name}' with dedicated PIP, PDP, PEP API, RAG Vector KB, and Audit Chain.`,
      servicesAffected: ['Okta'],
      entitlementsDiff: [
        {
          service: 'Okta',
          resourceName: `Okta:${slug}-AdminConsole`,
          privilegeName: 'TenantAdmin',
          permissionType: 'Admin',
          scope: `${input.name} Org`,
          action: 'ADD',
          isSensitive: true,
          rationale: 'Customer tenant genesis provisioning.'
        }
      ],
      policyReferences: starterPolicies.map(p => p.code),
      justification: `Customer onboarding for ${input.name}`,
      status: 'EXECUTED',
      integrityHash: crypto.createHash('sha256').update(`${tenantId}|genesis|${Date.now()}`).digest('hex')
    };

    const config: TenantConfig = {
      id: tenantId,
      name: input.name,
      slug,
      industry: input.industry,
      tier: input.tier || 'Enterprise',
      primaryDomain: input.primaryDomain,
      createdAt: new Date().toISOString(),
      adminActor: {
        name: input.adminName,
        email: input.adminEmail,
        role: input.adminRole || 'IT & Security Administrator',
        avatar: ''
      },
      complianceFrameworks: input.complianceFrameworks.length > 0 ? input.complianceFrameworks : ['SOC2-Type2'],
      pdpConfig: {
        engineMode: 'RAG_HYBRID_ABAC',
        defaultEffect: 'DENY',
        polpThreshold: 90
      },
      pipConfig: {
        endpointPath: `/api/v1/tenants/${tenantId}/pip`,
        cacheTtlSeconds: 60,
        attributesSynced: ['department', 'title', 'securityClearance', 'riskScore', 'activeEntitlements', 'mfaVerified']
      },
      pepConfig: {
        endpointPath: `/api/v1/tenants/${tenantId}/pep/enforce`,
        apiKey,
        enforcementMode: input.enforcementMode || 'ENFORCE',
        rateLimitRpm: 10000
      },
      promptPresets: [
        {
          title: `Baseline Read-Only Check (${input.adminName})`,
          prompt: `Review least-privilege access for ${input.adminName} under ${starterPolicyCode || 'tenant policy'}`,
          tag: starterPolicyCode || 'PDP'
        }
      ]
    };

    const instance: TenantInstance = {
      config,
      vectorStore: new PolicyVectorStore(tenantId, starterPolicies),
      users: [adminUser],
      auditLogs: [genesisAudit],
      reconciliationItems: [],
      connectedServices: JSON.parse(JSON.stringify(CONNECTED_SERVICES)).map((s: ConnectedServiceInfo) => ({
        ...s,
        status: 'CONNECTED_HEALTHY',
        managedEntitlementsCount: 1
      })),
      pendingRecommendations: new Map(),
      pepEvaluationsCount: 0
    };

    this.tenants.set(tenantId, instance);
    this.persist();
    return this.listTenants().find(t => t.id === tenantId)!;
  }

  public rotateTenantPepKey(tenantId: string): string {
    const tenant = this.tenants.get(tenantId);
    if (!tenant) throw new Error(`Tenant ${tenantId} not found`);
    const newKey = generateApiKey(tenant.config.slug);
    tenant.config.pepConfig.apiKey = newKey;
    this.persist();
    return newKey;
  }

  public updateTenantPepMode(tenantId: string, mode: 'ENFORCE' | 'PERMISSIVE_AUDIT'): TenantConfig {
    const tenant = this.tenants.get(tenantId);
    if (!tenant) throw new Error(`Tenant ${tenantId} not found`);
    tenant.config.pepConfig.enforcementMode = mode;
    this.persist();
    return tenant.config;
  }
}

export const tenantManager = new TenantManager();
