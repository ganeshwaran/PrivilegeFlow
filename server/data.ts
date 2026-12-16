import { UserIdentity, AccessPolicy, AuditLogEntry, ReconciliationItem, ServiceName } from '../src/types.js';

export const INITIAL_POLICIES: AccessPolicy[] = [
  {
    id: 'pol-fin-402',
    code: 'POL-FIN-402',
    title: 'Enterprise Financial & Payroll Summary Data Access Governance',
    category: 'Financial Governance',
    version: '3.2',
    status: 'ACTIVE',
    description: 'Defines mandatory authorization controls for viewing organizational payroll summaries, general ledger reports, and aggregated labor cost distributions.',
    enforcementLevel: 'STRICT_ENFORCE',
    tags: ['SOX-404', 'SOC2-Type2', 'GDPR-Art32'],
    lastUpdated: '2026-06-15',
    rules: [
      {
        id: 'rule-fin-01',
        ruleTitle: 'Payroll Aggregated Summary vs Raw PII Separation',
        conditionDescription: 'Financial Analysts and FP&A team members may be granted Read-Only access to Aggregated Payroll Summaries (departmental totals, budget vs actuals, overtime rates). Direct access to individual banking details, SSN/tax IDs, and executive compensation records is strictly PROHIBITED without C-level exception.',
        allowedDepartments: ['Finance', 'IT & Security', 'Executive'],
        allowedRoles: ['Financial Analyst', 'FP&A Manager', 'Senior Financial Analyst', 'Controller', 'Security Admin'],
        targetResources: ['Workday:Reports.Payroll.Summary', 'Snowflake:DB_FINANCE.ANALYTICS.PAYROLL_SUMMARY_V', 'Okta:Group-Workday-Payroll-Viewers'],
        requiresMFA: true,
        requiresJustification: true,
        requiresTwoPersonApproval: false,
        sodConflictRoles: ['Payroll Disbursement Approver', 'Vendor Bank Master Editor']
      },
      {
        id: 'rule-fin-02',
        ruleTitle: 'Time-Bound Access for Cross-Departmental Audits',
        conditionDescription: 'Non-Finance personnel requesting payroll summary access must have an active audit or operational mandate and maximum duration capped at 30 days.',
        allowedDepartments: ['Legal', 'Engineering', 'Human Resources', 'IT & Security'],
        allowedRoles: ['Internal Auditor', 'Compliance Officer', 'Legal Counsel'],
        targetResources: ['Workday:Reports.Payroll.Summary'],
        maxDurationHours: 720,
        requiresMFA: true,
        requiresJustification: true,
        requiresTwoPersonApproval: true
      }
    ],
    fullText: `POL-FIN-402: Organization Financial & Payroll Data Access Standard
Section 1. Purpose: Establish least-privilege access rules for sensitive financial metrics and payroll summaries.
Section 2. Scope: Applies to Workday ERP, Snowflake Financial Data Marts, and Okta Application Assignments.
Section 3. Eligibility: Senior Financial Analysts (such as John Doe) and FP&A leads may be provisioned with Read-Only entitlement to 'Workday:Reports.Payroll.Summary' and 'Snowflake:DB_FINANCE.ANALYTICS.PAYROLL_SUMMARY_V' with column-level masking on individual salary line items and tax identifiers.
Section 4. Constraints: Must never grant modification privileges (Workday:Payroll.Run, Workday:Compensation.Edit) to financial reporting roles to preserve SOX 404 Segregation of Duties.`
  },
  {
    id: 'sec-701',
    code: 'SEC-701',
    title: 'Cloud Infrastructure & AWS Production Break-Glass Standard',
    category: 'Infrastructure & Cloud',
    version: '4.1',
    status: 'ACTIVE',
    description: 'Mandates strict controls, multi-factor hardware keys, and maximum 24-hour time-to-live for AWS and Kubernetes production infrastructure access.',
    enforcementLevel: 'TIME_BOUND_ONLY',
    tags: ['SOC2-Type2', 'ISO-27001'],
    lastUpdated: '2026-07-20',
    rules: [
      {
        id: 'rule-sec-01',
        ruleTitle: 'Production Cloud Jump-Box & Role Elevation',
        conditionDescription: 'Direct root or AWS Admin access is forbidden. Temporary break-glass roles must expire within 24 hours, require explicit incident ticket ID justification, and automatically de-provision.',
        allowedDepartments: ['Engineering', 'IT & Security'],
        allowedRoles: ['DevOps Lead', 'Staff Backend Engineer', 'Security Admin', 'Site Reliability Engineer'],
        targetResources: ['AWS IAM:Role/Prod-Emergency-BreakGlass', 'AWS IAM:Policy/Prod-EKS-Cluster-Admin'],
        maxDurationHours: 24,
        requiresMFA: true,
        requiresJustification: true,
        requiresTwoPersonApproval: true,
        sodConflictRoles: ['Compliance Auditor']
      }
    ],
    fullText: `SEC-701: Cloud Infrastructure Privileged Access Standard
Section 1. Production cloud environments (AWS Account 882049102) require Just-In-Time (JIT) ephemeral credential leasing.
Section 2. Permanent admin credentials to production clusters are prohibited under SOC2 Trust Services Criteria CC6.2.
Section 3. Engineers requesting production deployment or debugging access must specify an active incident or change ticket, with lease duration defaulting to 8 hours and maximum capped at 24 hours.`
  },
  {
    id: 'pol-hr-109',
    code: 'POL-HR-109',
    title: 'HR Confidential Employee Records & Compensation Review Governance',
    category: 'HR & Compensation',
    version: '2.8',
    status: 'ACTIVE',
    description: 'Governs access to personnel files, performance appraisals, individual compensation bands, and equity allocations.',
    enforcementLevel: 'STRICT_ENFORCE',
    tags: ['GDPR-Art32', 'SOC2-Type2'],
    lastUpdated: '2026-05-10',
    rules: [
      {
        id: 'rule-hr-01',
        ruleTitle: 'HR Information System (Workday HCM) Compensation Module Access',
        conditionDescription: 'Only active Human Resources personnel and People Operations leads may access unmasked compensation review worksheets.',
        allowedDepartments: ['Human Resources', 'Executive'],
        allowedRoles: ['HR Lead', 'People Ops Specialist', 'Chief People Officer'],
        targetResources: ['Workday:HCM.Compensation.Review', 'Workday:HCM.Worker.Confidential'],
        requiresMFA: true,
        requiresJustification: true,
        requiresTwoPersonApproval: false
      }
    ],
    fullText: `POL-HR-109: Human Resources Data Privacy and Access Protocol
Section 1. Personnel records containing candidate offers, performance ratings, and equity grants require explicit HR role entitlement.
Section 2. Non-HR administrators cannot view peer compensation figures unless granted temporary masked auditor role under POL-FIN-402.`
  },
  {
    id: 'sec-204',
    code: 'SEC-204',
    title: 'Segregation of Duties (SoD) & Toxic Combination Access Matrix',
    category: 'Financial Governance',
    version: '5.0',
    status: 'ACTIVE',
    description: 'Enforces automated detection of toxic entitlement combinations under SOX Section 404 and ISO 27001.',
    enforcementLevel: 'STRICT_ENFORCE',
    tags: ['SOX-404', 'ISO-27001'],
    lastUpdated: '2026-08-01',
    rules: [
      {
        id: 'rule-sod-01',
        ruleTitle: 'Financial Requester vs Payment Releaser Conflict',
        conditionDescription: 'A user with permissions to create or edit vendor invoices cannot also hold permissions to approve wire releases or modify bank routing numbers in Workday.',
        allowedDepartments: ['Finance'],
        allowedRoles: ['AP Specialist', 'Treasurer'],
        targetResources: ['Workday:Banking.Wire.Release', 'Workday:AP.Invoice.Create'],
        requiresMFA: true,
        requiresJustification: true,
        requiresTwoPersonApproval: true,
        sodConflictRoles: ['Workday:AP.Invoice.Create <-> Workday:Banking.Wire.Release']
      },
      {
        id: 'rule-sod-02',
        ruleTitle: 'Developer Code Authoring vs Direct Prod Deployment Conflict',
        conditionDescription: 'Engineers who author code repositories in GitHub Enterprise cannot bypass pull request branch protection to force-push directly to Production AWS workloads without automated CI/CD pipeline approval.',
        allowedDepartments: ['Engineering'],
        allowedRoles: ['Software Engineer', 'DevOps Lead'],
        targetResources: ['GitHub:Repo.Admin.Bypass', 'AWS IAM:Policy/Prod-Direct-Deploy'],
        requiresMFA: true,
        requiresJustification: true,
        requiresTwoPersonApproval: true
      }
    ],
    fullText: `SEC-204: Segregation of Duties Standard
Section 1. Zero tolerance for toxic role combinations that permit unauthorized financial transfers or unreviewed code deployments.
Section 2. The orchestration engine must actively reject or flag any authorization grant that bridges conflicting security domains.`
  },
  {
    id: 'data-303',
    code: 'DATA-303',
    title: 'Snowflake Analytics Warehouse & Sensitive Data Masking Policy',
    category: 'Customer PII',
    version: '2.1',
    status: 'ACTIVE',
    description: 'Specifies role-based access control, dynamic data masking policies, and row-level filtering across enterprise analytical databases.',
    enforcementLevel: 'STRICT_ENFORCE',
    tags: ['GDPR-Art32', 'HIPAA', 'SOC2-Type2'],
    lastUpdated: '2026-04-18',
    rules: [
      {
        id: 'rule-data-01',
        ruleTitle: 'Financial and Customer Data Mart Masking',
        conditionDescription: 'Analytics roles querying payroll, customer banking, or healthcare data marts receive SHA256 hashed identifiers and aggregated summaries unless explicitly de-anonymized by Data Governance Board.',
        allowedDepartments: ['Finance', 'Engineering', 'Sales', 'Customer Support'],
        allowedRoles: ['Senior Financial Analyst', 'Data Engineer', 'BI Analyst'],
        targetResources: ['Snowflake:ROLE_FINANCE_ANALYST', 'Snowflake:DB_FINANCE.ANALYTICS.PAYROLL_SUMMARY_V'],
        requiresMFA: true,
        requiresJustification: false,
        requiresTwoPersonApproval: false
      }
    ],
    fullText: `DATA-303: Enterprise Data Warehouse Access Framework
Section 1. All analytical access to Snowflake must utilize RBAC role hierarchies mapped from Okta groups.
Section 2. Direct access to DB_FINANCE.RAW_PAYROLL_PII is restricted to automated ETL service accounts. Human analysts must use DB_FINANCE.ANALYTICS.PAYROLL_SUMMARY_V with dynamic row-level security.`
  }
];

export const INITIAL_USERS: UserIdentity[] = [
  {
    id: 'usr-sara-chen',
    name: 'Sara Chen',
    email: 'sara.chen@enterprise.org',
    department: 'IT & Security',
    title: 'Lead Security & IT Systems Administrator',
    manager: 'CISO / VP Infrastructure',
    securityClearance: 'Top Secret',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    status: 'ACTIVE',
    riskScore: 12,
    currentRoles: ['Okta Super Admin', 'Workday Security Lead', 'AWS IAM Administrator', 'Security Operations Lead'],
    activeEntitlements: [
      {
        id: 'ent-sara-01',
        service: 'Okta',
        resourceName: 'Okta:AdminConsole',
        permissionType: 'Admin',
        privilegeName: 'SuperAdminAccess',
        scope: 'Org-wide',
        isSensitive: true,
        complianceTags: ['SOC2-Type2', 'ISO-27001'],
        grantedAt: '2025-01-10'
      },
      {
        id: 'ent-sara-02',
        service: 'AWS IAM',
        resourceName: 'AWS:Security-Audit',
        permissionType: 'Read',
        privilegeName: 'SecurityAuditReadOnly',
        scope: 'Org-wide',
        isSensitive: false,
        complianceTags: ['SOC2-Type2'],
        grantedAt: '2025-01-10'
      }
    ]
  },
  {
    id: 'usr-john-doe',
    name: 'John Doe',
    email: 'john.doe@enterprise.org',
    department: 'Finance',
    title: 'Senior Financial Analyst',
    manager: 'Marcus Sterling (VP FP&A)',
    securityClearance: 'Confidential',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    status: 'ACTIVE',
    riskScore: 28,
    currentRoles: ['Finance FP&A Member', 'General Ledger Viewer', 'Workday Finance Standard User'],
    activeEntitlements: [
      {
        id: 'ent-john-01',
        service: 'Workday',
        resourceName: 'Workday:GeneralLedger.Read',
        permissionType: 'Read',
        privilegeName: 'GL.Report.View',
        scope: 'Finance-only',
        isSensitive: false,
        complianceTags: ['SOX-404'],
        grantedAt: '2025-03-01'
      },
      {
        id: 'ent-john-02',
        service: 'Snowflake',
        resourceName: 'Snowflake:DB_FINANCE.BUDGET_MODELS',
        permissionType: 'Read',
        privilegeName: 'ROLE_FINANCE_ANALYST',
        scope: 'Finance-only',
        isSensitive: false,
        complianceTags: ['SOX-404'],
        grantedAt: '2025-04-12'
      }
    ]
  },
  {
    id: 'usr-elena-rostova',
    name: 'Elena Rostova',
    email: 'elena.rostova@enterprise.org',
    department: 'Human Resources',
    title: 'Senior HR Operations Lead',
    manager: 'Karen Black (Chief People Officer)',
    securityClearance: 'Secret',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    status: 'ACTIVE',
    riskScore: 22,
    currentRoles: ['Workday HCM Lead', 'People Ops Coordinator'],
    activeEntitlements: [
      {
        id: 'ent-elena-01',
        service: 'Workday',
        resourceName: 'Workday:HCM.Worker.Confidential',
        permissionType: 'Read',
        privilegeName: 'HCM.WorkerData.View',
        scope: 'Org-wide',
        isSensitive: true,
        complianceTags: ['GDPR-Art32', 'SOC2-Type2'],
        grantedAt: '2025-02-15'
      }
    ]
  },
  {
    id: 'usr-marcus-vance',
    name: 'Marcus Vance',
    email: 'marcus.vance@enterprise.org',
    department: 'Engineering',
    title: 'Lead DevOps & SRE Architect',
    manager: 'Dave Robinson (VP Engineering)',
    securityClearance: 'Secret',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    status: 'ACTIVE',
    riskScore: 45,
    currentRoles: ['Kubernetes Cluster Admin', 'GitHub Org Owner', 'AWS Infrastructure Lead'],
    activeEntitlements: [
      {
        id: 'ent-marcus-01',
        service: 'AWS IAM',
        resourceName: 'AWS IAM:Policy/Dev-EKS-Admin',
        permissionType: 'Admin',
        privilegeName: 'EKS.Cluster.FullAccess',
        scope: 'Dev-Environment',
        isSensitive: false,
        complianceTags: ['SOC2-Type2'],
        grantedAt: '2025-01-20'
      },
      {
        id: 'ent-marcus-02',
        service: 'GitHub Enterprise',
        resourceName: 'GitHub:Org/Core-Infra',
        permissionType: 'Admin',
        privilegeName: 'Repo.Admin',
        scope: 'Org-wide',
        isSensitive: true,
        complianceTags: ['SOC2-Type2'],
        grantedAt: '2025-01-20'
      }
    ]
  },
  {
    id: 'usr-priya-patel',
    name: 'Priya Patel',
    email: 'priya.patel@enterprise.org',
    department: 'Engineering',
    title: 'Staff Backend Engineer',
    manager: 'Marcus Vance',
    securityClearance: 'Confidential',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    status: 'ACTIVE',
    riskScore: 18,
    currentRoles: ['Backend Developer', 'GitHub Contributor'],
    activeEntitlements: [
      {
        id: 'ent-priya-01',
        service: 'GitHub Enterprise',
        resourceName: 'GitHub:Repo/Payments-Core',
        permissionType: 'Write',
        privilegeName: 'Repo.Write',
        scope: 'Payments-Team',
        isSensitive: true,
        complianceTags: ['PCI-DSS', 'SOC2-Type2'],
        grantedAt: '2025-05-02'
      }
    ]
  },
  {
    id: 'usr-david-miller',
    name: 'David Miller',
    email: 'david.miller@enterprise.org',
    department: 'Customer Support',
    title: 'Customer Support Specialist',
    manager: 'Amanda Lewis (Support Director)',
    securityClearance: 'Standard',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
    status: 'ACTIVE',
    riskScore: 15,
    currentRoles: ['Zendesk Agent', 'Salesforce Support Tier 1'],
    activeEntitlements: [
      {
        id: 'ent-david-01',
        service: 'Salesforce',
        resourceName: 'Salesforce:Cases.CustomerSupport',
        permissionType: 'Read',
        privilegeName: 'Case.ReadWrite',
        scope: 'Tier-1-Cases',
        isSensitive: false,
        complianceTags: ['GDPR-Art32'],
        grantedAt: '2025-04-10'
      }
    ]
  },
  {
    id: 'usr-alex-kim',
    name: 'Alex Kim',
    email: 'alex.kim@enterprise.org',
    department: 'Engineering',
    title: 'Senior Product Manager',
    manager: 'Sarah Jenkins (VP Product)',
    securityClearance: 'Confidential',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    status: 'ACTIVE',
    riskScore: 35,
    currentRoles: ['Product Manager', 'Jira Project Admin', 'Legacy AWS ReadOnly'],
    activeEntitlements: [
      {
        id: 'ent-alex-01',
        service: 'AWS IAM',
        resourceName: 'AWS IAM:Policy/Prod-ReadOnly-Legacy',
        permissionType: 'Read',
        privilegeName: 'Prod.ReadAccess.Legacy',
        scope: 'Org-wide',
        isSensitive: true,
        complianceTags: ['SOC2-Type2'],
        grantedAt: '2024-11-10'
      }
    ]
  }
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'audit-log-091',
    timestamp: '2026-08-25T10:14:22Z',
    actor: 'Sara Chen (IT Admin)',
    targetUserId: 'usr-marcus-vance',
    targetUserName: 'Marcus Vance',
    targetUserDept: 'Engineering',
    actionType: 'BREAK_GLASS',
    summary: 'Granted 8-hour Break-Glass AWS EKS Prod Access for Incident INC-4921',
    servicesAffected: ['AWS IAM', 'Okta'],
    entitlementsDiff: [
      {
        service: 'AWS IAM',
        resourceName: 'AWS IAM:Role/Prod-Emergency-BreakGlass',
        privilegeName: 'EKS.Prod.EmergencyAccess',
        permissionType: 'BreakGlass',
        scope: 'Prod-Cluster-01',
        action: 'TIME_BOUND',
        isSensitive: true,
        rationale: 'Temporary lease for critical pod memory leak debugging. Auto-expires in 8h.'
      }
    ],
    policyReferences: ['SEC-701 §3.1', 'SEC-204'],
    justification: 'Incident #INC-4921 active payment gateway slowdown',
    status: 'EXECUTED',
    integrityHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  },
  {
    id: 'audit-log-090',
    timestamp: '2026-08-24T16:30:00Z',
    actor: 'Sara Chen (IT Admin)',
    targetUserId: 'usr-elena-rostova',
    targetUserName: 'Elena Rostova',
    targetUserDept: 'Human Resources',
    actionType: 'GRANT',
    summary: 'Provisioned Workday HCM Confidential Worker Profile viewer access',
    servicesAffected: ['Workday', 'Okta'],
    entitlementsDiff: [
      {
        service: 'Workday',
        resourceName: 'Workday:HCM.Worker.Confidential',
        privilegeName: 'HCM.WorkerData.View',
        permissionType: 'Read',
        scope: 'Org-wide',
        action: 'ADD',
        isSensitive: true,
        rationale: 'Required for Q3 headcount normalization and organizational hierarchy sync.'
      }
    ],
    policyReferences: ['POL-HR-109 §1.2'],
    justification: 'People operations quarterly review workflow',
    status: 'EXECUTED',
    integrityHash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4'
  }
];

export const INITIAL_RECONCILIATION_ITEMS: ReconciliationItem[] = [
  {
    id: 'rec-001',
    service: 'AWS IAM',
    resource: 'AWS IAM:Policy/Prod-ReadOnly-Legacy',
    userId: 'usr-alex-kim',
    userName: 'Alex Kim',
    userDept: 'Engineering / Product',
    currentPrivilege: 'Prod.ReadAccess.Legacy (Active)',
    baselinePolicyPrivilege: 'Revoked on Role Transfer (SEC-701 §2)',
    driftStatus: 'DRIFT_DETECTED',
    driftDetails: 'User transferred from DevOps Engineer to Senior Product Manager 3 months ago. Legacy AWS production read access was not de-provisioned during offboarding from infrastructure group.',
    lastChecked: '2026-08-25T11:30:00Z',
    remediationAction: 'Revoke AWS IAM legacy production read policy to restore baseline.'
  },
  {
    id: 'rec-002',
    service: 'Snowflake',
    resource: 'Snowflake:DB_FINANCE.ANALYTICS',
    userId: 'usr-john-doe',
    userName: 'John Doe',
    userDept: 'Finance',
    currentPrivilege: 'ROLE_FINANCE_ANALYST (Active)',
    baselinePolicyPrivilege: 'ROLE_FINANCE_ANALYST (Compliant with POL-FIN-402)',
    driftStatus: 'IN_SYNC',
    driftDetails: 'Entitlement strictly conforms to financial reporting matrix with dynamic data masking enabled.',
    lastChecked: '2026-08-25T11:45:00Z',
    remediationAction: 'No action required. Healthy state.'
  },
  {
    id: 'rec-003',
    service: 'Workday',
    resource: 'Workday:GeneralLedger.Read',
    userId: 'usr-john-doe',
    userName: 'John Doe',
    userDept: 'Finance',
    currentPrivilege: 'GL.Report.View (Active)',
    baselinePolicyPrivilege: 'GL.Report.View (Compliant)',
    driftStatus: 'IN_SYNC',
    driftDetails: 'Matches user department FP&A baseline privileges.',
    lastChecked: '2026-08-25T11:45:00Z',
    remediationAction: 'No action required.'
  },
  {
    id: 'rec-004',
    service: 'GitHub Enterprise',
    resource: 'GitHub:Org/Core-Infra-Unapproved',
    userId: 'usr-priya-patel',
    userName: 'Priya Patel',
    userDept: 'Engineering',
    currentPrivilege: 'Repo.Write on unmanaged fork',
    baselinePolicyPrivilege: 'Standard Payment-Core Branch Protection (SEC-204)',
    driftStatus: 'ORPHAN_ACCESS',
    driftDetails: 'Stray repository write privilege detected outside Okta-synced GitHub teams.',
    lastChecked: '2026-08-25T11:00:00Z',
    remediationAction: 'Migrate repository authorization to central Okta team group.'
  }
];

export const CONNECTED_SERVICES: {
  name: ServiceName;
  type: 'Identity Provider' | 'Human Capital ERP' | 'Cloud Data Warehouse' | 'Cloud Infrastructure' | 'Source Code SCM' | 'CRM';
  status: 'CONNECTED_HEALTHY' | 'SYNCING' | 'DRIFT_ALERT';
  latencyMs: number;
  managedEntitlementsCount: number;
  lastSynced: string;
}[] = [
  {
    name: 'Okta',
    type: 'Identity Provider',
    status: 'CONNECTED_HEALTHY',
    latencyMs: 38,
    managedEntitlementsCount: 142,
    lastSynced: '2 mins ago'
  },
  {
    name: 'Workday',
    type: 'Human Capital ERP',
    status: 'CONNECTED_HEALTHY',
    latencyMs: 112,
    managedEntitlementsCount: 89,
    lastSynced: '1 min ago'
  },
  {
    name: 'Snowflake',
    type: 'Cloud Data Warehouse',
    status: 'CONNECTED_HEALTHY',
    latencyMs: 64,
    managedEntitlementsCount: 76,
    lastSynced: 'Just now'
  },
  {
    name: 'AWS IAM',
    type: 'Cloud Infrastructure',
    status: 'DRIFT_ALERT',
    latencyMs: 85,
    managedEntitlementsCount: 215,
    lastSynced: '15 mins ago'
  },
  {
    name: 'GitHub Enterprise',
    type: 'Source Code SCM',
    status: 'DRIFT_ALERT',
    latencyMs: 42,
    managedEntitlementsCount: 110,
    lastSynced: '5 mins ago'
  },
  {
    name: 'Salesforce',
    type: 'CRM',
    status: 'CONNECTED_HEALTHY',
    latencyMs: 95,
    managedEntitlementsCount: 64,
    lastSynced: '3 mins ago'
  }
];
