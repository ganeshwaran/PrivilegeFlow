import React, { useState, useEffect } from 'react';
import {
  Webhook,
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
  Play,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Code2,
  Hash,
  ArrowRight
} from 'lucide-react';
import {
  AccessPolicy,
  PepEvaluationRequest,
  PepEvaluationResponse,
  TenantSummary,
  UserIdentity
} from '../types.js';

interface PepRuntimeConsoleProps {
  tenant: TenantSummary;
  users: UserIdentity[];
  policies: AccessPolicy[];
  onTenantUpdated: () => Promise<void>;
  onNavigateToAudit: () => void;
}

export const PepRuntimeConsole: React.FC<PepRuntimeConsoleProps> = ({
  tenant,
  users,
  policies,
  onTenantUpdated,
  onNavigateToAudit
}) => {
  const [revealKey, setRevealKey] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isRotating, setIsRotating] = useState(false);
  const [isUpdatingMode, setIsUpdatingMode] = useState(false);
  const [snippetLang, setSnippetLang] = useState<'curl' | 'typescript' | 'python'>('curl');

  // Simulator Form State
  const defaultSubject = users.find(u => u.department !== 'IT & Security') || users[0];
  const defaultResource =
    policies[0]?.rules[0]?.targetResources[0] || 'Workday:Reports.Payroll.Summary';

  const [appName, setAppName] = useState('Payroll Analytics Portal');
  const [subjectEmail, setSubjectEmail] = useState(defaultSubject?.email || '');
  const [action, setAction] = useState<PepEvaluationRequest['action']>('READ');
  const [resource, setResource] = useState(defaultResource);
  const [environment, setEnvironment] = useState<'production' | 'analytics' | 'staging'>('production');
  const [mfaVerified, setMfaVerified] = useState(true);
  const [requestedHours, setRequestedHours] = useState<string>('');
  const [justification, setJustification] = useState('Runtime API authorization check');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [lastResult, setLastResult] = useState<PepEvaluationResponse | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    const firstNonAdmin = users.find(u => u.department !== 'IT & Security') || users[0];
    setSubjectEmail(firstNonAdmin?.email || '');
    setResource(policies[0]?.rules[0]?.targetResources[0] || 'Snowflake:ANALYTICS.ORG_SUMMARY_V');
    setLastResult(null);
    setLastError(null);
  }, [tenant.id]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://privilegeflow.app';
  const fullEndpointUrl = `${origin}${tenant.pepConfig.endpointPath}`;

  const copyValue = (id: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleRotateKey = async () => {
    setIsRotating(true);
    try {
      const res = await fetch(`/api/tenants/${tenant.id}/pep/rotate-key`, { method: 'POST' });
      if (res.ok) {
        await onTenantUpdated();
      }
    } finally {
      setIsRotating(false);
    }
  };

  const handleToggleMode = async (mode: 'ENFORCE' | 'PERMISSIVE_AUDIT') => {
    setIsUpdatingMode(true);
    try {
      const res = await fetch(`/api/tenants/${tenant.id}/pep/mode`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode })
      });
      if (res.ok) {
        await onTenantUpdated();
      }
    } finally {
      setIsUpdatingMode(false);
    }
  };

  const runPepEvaluation = async (overridePayload?: PepEvaluationRequest) => {
    setIsEvaluating(true);
    setLastError(null);

    const payload: PepEvaluationRequest = overridePayload || {
      applicationName: appName,
      subject: {
        idOrEmail: subjectEmail,
        mfaVerified
      },
      action,
      resource,
      context: {
        environment,
        justification,
        requestedDurationHours: requestedHours ? Number(requestedHours) : undefined
      }
    };

    try {
      const res = await fetch(tenant.pepConfig.endpointPath, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': tenant.pepConfig.apiKey
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setLastResult(data);
      await onTenantUpdated();
    } catch (err: any) {
      setLastError(err.message || 'PEP evaluation failed');
    } finally {
      setIsEvaluating(false);
    }
  };

  const sampleRequestPayload: PepEvaluationRequest = {
    applicationName: appName,
    subject: {
      idOrEmail: subjectEmail || 'user@company.com',
      mfaVerified
    },
    action,
    resource,
    context: {
      environment,
      justification,
      ...(requestedHours ? { requestedDurationHours: Number(requestedHours) } : {})
    }
  };

  const codeSnippets: Record<'curl' | 'typescript' | 'python', string> = {
    curl: `curl -X POST "${fullEndpointUrl}" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${tenant.pepConfig.apiKey}" \\
  -d '${JSON.stringify(sampleRequestPayload, null, 2)}'`,
    typescript: `const response = await fetch("${fullEndpointUrl}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": "${tenant.pepConfig.apiKey}"
  },
  body: JSON.stringify(${JSON.stringify(sampleRequestPayload, null, 2)})
});

const decision = await response.json();
if (decision.decision === "DENY") {
  throw new Error(\`Blocked by \${decision.tenantName} PEP: \${decision.reason}\`);
}
// Enforce decision.obligations (e.g., COLUMN_MASKING, TIME_BOUND_TTL)`,
    python: `import requests

resp = requests.post(
    "${fullEndpointUrl}",
    headers={
        "Content-Type": "application/json",
        "X-API-Key": "${tenant.pepConfig.apiKey}"
    },
    json=${JSON.stringify(sampleRequestPayload, null, 4)}
)
decision = resp.json()
if decision["decision"] == "DENY":
    raise PermissionError(decision["reason"])`
  };

  // Build quick test scenarios from current tenant's users and policies
  const firstPolicyResource = policies[0]?.rules[0]?.targetResources[0] || 'Workday:Reports.Payroll.Summary';
  const nonAdminUser = users.find(u => u.department !== 'IT & Security') || users[0];

  const quickScenarios: {
    label: string;
    desc: string;
    apply: () => PepEvaluationRequest;
  }[] = [
    {
      label: 'Permitted Masked Read',
      desc: `${nonAdminUser?.name || 'User'} reads ${firstPolicyResource}`,
      apply: () => {
        const req: PepEvaluationRequest = {
          applicationName: 'Integrated BI Service',
          subject: { idOrEmail: nonAdminUser?.email || '', mfaVerified: true },
          action: 'READ',
          resource: firstPolicyResource,
          context: { environment: 'analytics', justification: 'Quarterly reporting query' }
        };
        setAppName(req.applicationName || '');
        setSubjectEmail(req.subject.idOrEmail);
        setAction(req.action);
        setResource(req.resource);
        setMfaVerified(true);
        setEnvironment('analytics');
        return req;
      }
    },
    {
      label: 'Block Write Escalation (PoLP)',
      desc: `Attempt WRITE on ${firstPolicyResource}`,
      apply: () => {
        const req: PepEvaluationRequest = {
          applicationName: 'Integrated BI Service',
          subject: { idOrEmail: nonAdminUser?.email || '', mfaVerified: true },
          action: 'WRITE',
          resource: firstPolicyResource,
          context: { environment: 'production', justification: 'Attempt direct mutation' }
        };
        setAppName(req.applicationName || '');
        setSubjectEmail(req.subject.idOrEmail);
        setAction(req.action);
        setResource(req.resource);
        setMfaVerified(true);
        setEnvironment('production');
        return req;
      }
    },
    {
      label: 'Missing Hardware MFA',
      desc: 'Unverified MFA assertion check',
      apply: () => {
        const req: PepEvaluationRequest = {
          applicationName: 'Partner Admin API',
          subject: { idOrEmail: nonAdminUser?.email || '', mfaVerified: false },
          action: 'READ',
          resource: firstPolicyResource,
          context: { environment: 'production', justification: 'Session without WebAuthn token' }
        };
        setAppName(req.applicationName || '');
        setSubjectEmail(req.subject.idOrEmail);
        setAction(req.action);
        setResource(req.resource);
        setMfaVerified(false);
        setEnvironment('production');
        return req;
      }
    }
  ];

  const maskedKey = `${tenant.pepConfig.apiKey.slice(0, 14)}${'•'.repeat(18)}${tenant.pepConfig.apiKey.slice(-4)}`;

  return (
    <div id="pep-runtime-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-xl bg-white border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Webhook className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-bold text-slate-900">
              {tenant.name} · Policy Enforcement Point (PEP) Runtime API
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Dedicated runtime authorization API for integrated applications. Evaluates every request against {tenant.name}&apos;s PIP attributes and PDP policies, returning Permit/Deny decisions and obligations.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-slate-500">Runtime Mode</span>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              disabled={isUpdatingMode}
              onClick={() => handleToggleMode('ENFORCE')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                tenant.pepConfig.enforcementMode === 'ENFORCE'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ENFORCE
            </button>
            <button
              type="button"
              disabled={isUpdatingMode}
              onClick={() => handleToggleMode('PERMISSIVE_AUDIT')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                tenant.pepConfig.enforcementMode === 'PERMISSIVE_AUDIT'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              PERMISSIVE_AUDIT
            </button>
          </div>
        </div>
      </div>

      {/* PEP Endpoint & Credentials Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 rounded-xl bg-white border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Tenant PEP Endpoint & API Credentials</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {tenant.stats.pepEvaluationsCount} runtime checks logged
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">PEP Runtime Decision Endpoint (POST)</label>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 truncate">
                  {fullEndpointUrl}
                </code>
                <button
                  type="button"
                  onClick={() => copyValue('endpoint', fullEndpointUrl)}
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedId === 'endpoint' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'endpoint' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tenant X-API-Key (1:1 Customer Bound)</label>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 truncate">
                  {revealKey ? tenant.pepConfig.apiKey : maskedKey}
                </code>
                <button
                  type="button"
                  onClick={() => setRevealKey(!revealKey)}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                  title={revealKey ? 'Hide API Key' : 'Reveal API Key'}
                >
                  {revealKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => copyValue('apikey', tenant.pepConfig.apiKey)}
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedId === 'apikey' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'apikey' ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRotateKey}
                  disabled={isRotating}
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1 cursor-pointer shrink-0"
                  title="Rotate tenant API key"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRotating ? 'animate-spin' : ''}`} />
                  <span>Rotate</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Integration SDK Snippets */}
        <div className="lg:col-span-5 p-5 rounded-xl bg-slate-900 text-slate-100 space-y-3 flex flex-col">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold">Application Integration Snippet</span>
            </div>
            <div className="flex items-center gap-1">
              {(['curl', 'typescript', 'python'] as const).map(lang => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setSnippetLang(lang)}
                  className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer ${
                    snippetLang === lang ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
              <button
                type="button"
                onClick={() => copyValue('snippet', codeSnippets[snippetLang])}
                className="ml-2 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] flex items-center gap-1 cursor-pointer"
              >
                {copiedId === 'snippet' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>Copy</span>
              </button>
            </div>
          </div>

          <pre className="flex-1 p-3 rounded-lg bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-auto max-h-48 leading-relaxed">
            {codeSnippets[snippetLang]}
          </pre>
        </div>
      </div>

      {/* Interactive Runtime PEP Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-5 rounded-xl bg-white border border-slate-200 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Runtime PEP API Tester</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulate an integrated application calling {tenant.name}&apos;s PEP endpoint in real time.
            </p>
          </div>

          {/* Quick Scenarios */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-500">Quick Simulation Scenarios</span>
            <div className="grid grid-cols-1 gap-1.5">
              {quickScenarios.map((sc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const req = sc.apply();
                    runPepEvaluation(req);
                  }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 text-left transition-colors cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{sc.label}</div>
                    <div className="text-[11px] text-slate-500">{sc.desc}</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Integrated Application</label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Environment</label>
                <select
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value as any)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                >
                  <option value="production">production</option>
                  <option value="analytics">analytics</option>
                  <option value="staging">staging</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subject Identity (Resolved via PIP)</label>
              <select
                value={subjectEmail}
                onChange={(e) => setSubjectEmail(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
              >
                {users.map(u => (
                  <option key={u.id} value={u.email}>
                    {u.name} · {u.department} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Action</label>
                <select
                  value={action}
                  onChange={(e) => setAction(e.target.value as any)}
                  className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 bg-white"
                >
                  <option value="READ">READ</option>
                  <option value="WRITE">WRITE</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="EXPORT">EXPORT</option>
                  <option value="EXECUTE">EXECUTE</option>
                  <option value="BREAK_GLASS">BREAK_GLASS</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Target Resource</label>
                <input
                  type="text"
                  value={resource}
                  onChange={(e) => setResource(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Requested TTL (hrs)</label>
                <input
                  type="number"
                  min="1"
                  value={requestedHours}
                  onChange={(e) => setRequestedHours(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mfaVerified}
                  onChange={(e) => setMfaVerified(e.target.checked)}
                />
                <span>Hardware MFA Verified</span>
              </label>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Context Justification</label>
              <input
                type="text"
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
              />
            </div>

            <button
              id="btn-execute-pep-check"
              type="button"
              onClick={() => runPepEvaluation()}
              disabled={isEvaluating}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isEvaluating ? 'Evaluating PIP + PDP...' : 'Execute PEP Runtime Check'}</span>
            </button>
          </div>
        </div>

        {/* PEP Decision Inspector */}
        <div className="lg:col-span-7 p-5 rounded-xl bg-white border border-slate-200 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-sm font-bold text-slate-900">PEP Runtime Authorization Decision</h2>
            {lastResult && (
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {lastResult.decisionId} · {lastResult.latencyMs}ms
              </span>
            )}
          </div>

          {lastError && (
            <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {lastError}
            </div>
          )}

          {lastResult ? (
            <div className="space-y-4">
              {/* Decision Banner */}
              <div
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  lastResult.decision === 'DENY'
                    ? 'bg-rose-50 border-rose-200'
                    : lastResult.decision === 'PERMIT_WITH_OBLIGATIONS'
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-emerald-50 border-emerald-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  {lastResult.decision === 'DENY' ? (
                    <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                  ) : lastResult.decision === 'PERMIT_WITH_OBLIGATIONS' ? (
                    <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-bold font-mono ${
                          lastResult.decision === 'DENY'
                            ? 'text-rose-800'
                            : lastResult.decision === 'PERMIT_WITH_OBLIGATIONS'
                            ? 'text-amber-900'
                            : 'text-emerald-800'
                        }`}
                      >
                        {lastResult.decision}
                      </span>
                      <span className="text-xs text-slate-600">
                        · PoLP Adherence <strong className="font-mono tabular-nums">{lastResult.polpScore}%</strong>
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1 leading-relaxed">{lastResult.reason}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onNavigateToAudit}
                  className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View in Audit Trail →
                </button>
              </div>

              {/* Matched Policies & Obligations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-semibold text-slate-800">
                    Matched PDP Policies ({lastResult.matchedPolicies.length})
                  </div>
                  {lastResult.matchedPolicies.length === 0 ? (
                    <div className="text-xs text-slate-500">No active policy matched resource.</div>
                  ) : (
                    <div className="space-y-1.5">
                      {lastResult.matchedPolicies.map((mp) => (
                        <div key={mp.policyId} className="text-xs bg-white p-2 rounded border border-slate-200">
                          <div className="flex items-center justify-between font-mono">
                            <span className="font-bold text-indigo-700">{mp.policyCode}</span>
                            <span className="text-slate-500 tabular-nums">{Math.round(mp.similarityScore * 100)}%</span>
                          </div>
                          <div className="text-[11px] text-slate-700 mt-0.5">{mp.policyTitle}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-semibold text-slate-800">
                    Runtime Obligations ({lastResult.obligations.length})
                  </div>
                  {lastResult.obligations.length === 0 ? (
                    <div className="text-xs text-slate-500">No runtime obligations attached.</div>
                  ) : (
                    <div className="space-y-1.5">
                      {lastResult.obligations.map((ob, idx) => (
                        <div key={idx} className="text-xs bg-white p-2 rounded border border-slate-200">
                          <div className="font-mono font-bold text-slate-900 text-[11px]">{ob.type}</div>
                          <div className="text-[11px] text-slate-600 mt-0.5">{ob.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Audit Hash Proof */}
              <div className="p-3 rounded-lg bg-slate-900 text-slate-200 text-[11px] font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 truncate">
                  <Hash className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">Audit {lastResult.auditLogId} · SHA256: {lastResult.integrityHash}</span>
                </div>
                <span className="text-emerald-400 shrink-0">Immutable Log Committed</span>
              </div>

              {/* Raw JSON Output */}
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">Raw PEP HTTP Response JSON</div>
                <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-200 text-[11px] font-mono overflow-auto max-h-56 leading-relaxed">
                  {JSON.stringify(lastResult, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <div className="py-20 text-center space-y-2 text-slate-400">
              <KeyRound className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs">
                Select a quick scenario or execute a custom runtime authorization check to inspect the live PEP decision.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
