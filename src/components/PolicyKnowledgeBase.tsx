import React, { useState, useEffect } from 'react';
import {
  Search,
  ShieldCheck,
  FileText,
  Cpu,
  SlidersHorizontal,
  CheckCircle2,
  Plus,
  Edit3,
  Trash2,
  Database,
  Copy,
  Check,
  Play,
  X
} from 'lucide-react';
import { AccessPolicy, ComplianceTag, PolicyCitationMatch, TenantConfig, UserIdentity } from '../types.js';

interface PolicyKnowledgeBaseProps {
  tenant: TenantConfig;
  policies: AccessPolicy[];
  vectorChunkCount: number;
  users: UserIdentity[];
  onPoliciesChanged: () => Promise<void>;
}

const COMPLIANCE_OPTIONS: ComplianceTag[] = ['SOX-404', 'SOC2-Type2', 'GDPR-Art32', 'HIPAA', 'ISO-27001', 'PCI-DSS'];
const CATEGORY_OPTIONS: AccessPolicy['category'][] = [
  'Financial Governance',
  'Infrastructure & Cloud',
  'HR & Compensation',
  'Customer PII',
  'Emergency Access'
];

export const PolicyKnowledgeBase: React.FC<PolicyKnowledgeBaseProps> = ({
  tenant,
  policies,
  vectorChunkCount,
  users,
  onPoliciesChanged
}) => {
  const [studioTab, setStudioTab] = useState<'pdp' | 'pip'>('pdp');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedPolicy, setSelectedPolicy] = useState<AccessPolicy | null>(policies[0] || null);
  const [vectorSearchResults, setVectorSearchResults] = useState<PolicyCitationMatch[] | null>(null);
  const [isSearchingVector, setIsSearchingVector] = useState<boolean>(false);

  // PDP Policy Editor Modal State
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [editingPolicyId, setEditingPolicyId] = useState<string | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<AccessPolicy['category']>('Financial Governance');
  const [formStatus, setFormStatus] = useState<AccessPolicy['status']>('ACTIVE');
  const [formEnforcement, setFormEnforcement] = useState<AccessPolicy['enforcementLevel']>('STRICT_ENFORCE');
  const [formDescription, setFormDescription] = useState('');
  const [formTags, setFormTags] = useState<ComplianceTag[]>(['SOC2-Type2']);
  const [formRuleTitle, setFormRuleTitle] = useState('');
  const [formCondition, setFormCondition] = useState('');
  const [formAllowedDepts, setFormAllowedDepts] = useState('Finance, IT & Security');
  const [formAllowedRoles, setFormAllowedRoles] = useState('Financial Analyst, Security Admin');
  const [formTargetResources, setFormTargetResources] = useState('Snowflake:DB.ANALYTICS.SUMMARY_V');
  const [formMaxDuration, setFormMaxDuration] = useState<string>('');
  const [formRequiresMfa, setFormRequiresMfa] = useState(true);
  const [formRequiresJustification, setFormRequiresJustification] = useState(true);
  const [formRequiresDual, setFormRequiresDual] = useState(false);
  const [formSodConflicts, setFormSodConflicts] = useState('');
  const [formFullText, setFormFullText] = useState('');
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  // PIP Live Explorer State
  const [pipStatusFilter, setPipStatusFilter] = useState<string>('ACTIVE');
  const [pipResourceFilter, setPipResourceFilter] = useState<string>('');
  const [pipCodeFilter, setPipCodeFilter] = useState<string>('');
  const [pipTagFilter, setPipTagFilter] = useState<string>('');
  const [pipSubjectQuery, setPipSubjectQuery] = useState<string>(users[0]?.email || '');
  const [pipResponseJson, setPipResponseJson] = useState<string>('');
  const [pipLatencyMs, setPipLatencyMs] = useState<number | null>(null);
  const [isQueryingPip, setIsQueryingPip] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPolicy(policies[0] || null);
    setVectorSearchResults(null);
    setPipSubjectQuery(users[0]?.email || '');
    setPipResponseJson('');
  }, [tenant.id, policies.length]);

  const categories = ['ALL', ...CATEGORY_OPTIONS];

  const filteredPolicies = policies.filter(p => {
    const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
    const matchesQuery =
      !searchQuery ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesQuery;
  });

  const handleTestVectorSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearchingVector(true);
    try {
      const res = await fetch(`/api/tenants/${tenant.id}/rag/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery, topK: 4 })
      });
      const data = await res.json();
      setVectorSearchResults(data.matches || []);
    } catch (e) {
      console.error('Vector search test error:', e);
    } finally {
      setIsSearchingVector(false);
    }
  };

  const openCreatePolicy = () => {
    setEditingPolicyId(null);
    setFormCode(`${tenant.slug.slice(0, 3).toUpperCase()}-POL-${Math.floor(100 + Math.random() * 899)}`);
    setFormTitle('');
    setFormCategory('Financial Governance');
    setFormStatus('ACTIVE');
    setFormEnforcement('STRICT_ENFORCE');
    setFormDescription('');
    setFormTags(tenant.complianceFrameworks.length ? tenant.complianceFrameworks : ['SOC2-Type2']);
    setFormRuleTitle('');
    setFormCondition('');
    setFormAllowedDepts('Finance, IT & Security');
    setFormAllowedRoles('Analyst, Security Admin');
    setFormTargetResources('Snowflake:ANALYTICS.ORG_SUMMARY_V');
    setFormMaxDuration('');
    setFormRequiresMfa(true);
    setFormRequiresJustification(true);
    setFormRequiresDual(false);
    setFormSodConflicts('');
    setFormFullText('');
    setEditorError(null);
    setIsEditorOpen(true);
  };

  const openEditPolicy = (policy: AccessPolicy) => {
    const primaryRule = policy.rules[0];
    setEditingPolicyId(policy.id);
    setFormCode(policy.code);
    setFormTitle(policy.title);
    setFormCategory(policy.category);
    setFormStatus(policy.status);
    setFormEnforcement(policy.enforcementLevel);
    setFormDescription(policy.description);
    setFormTags(policy.tags);
    setFormRuleTitle(primaryRule?.ruleTitle || '');
    setFormCondition(primaryRule?.conditionDescription || '');
    setFormAllowedDepts(primaryRule?.allowedDepartments.join(', ') || '');
    setFormAllowedRoles(primaryRule?.allowedRoles.join(', ') || '');
    setFormTargetResources(primaryRule?.targetResources.join(', ') || '');
    setFormMaxDuration(primaryRule?.maxDurationHours ? String(primaryRule.maxDurationHours) : '');
    setFormRequiresMfa(primaryRule?.requiresMFA ?? true);
    setFormRequiresJustification(primaryRule?.requiresJustification ?? true);
    setFormRequiresDual(primaryRule?.requiresTwoPersonApproval ?? false);
    setFormSodConflicts(primaryRule?.sodConflictRoles?.join(', ') || '');
    setFormFullText(policy.fullText);
    setEditorError(null);
    setIsEditorOpen(true);
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditorError(null);
    if (!formCode.trim() || !formTitle.trim() || !formDescription.trim()) {
      setEditorError('Policy code, title, and description are required.');
      return;
    }

    setIsSavingPolicy(true);
    try {
      const splitList = (val: string) =>
        val
          .split(',')
          .map(s => s.trim())
          .filter(Boolean);

      const payload = {
        id: editingPolicyId || undefined,
        code: formCode.trim().toUpperCase(),
        title: formTitle.trim(),
        category: formCategory,
        status: formStatus,
        enforcementLevel: formEnforcement,
        description: formDescription.trim(),
        tags: formTags.length ? formTags : ['SOC2-Type2'],
        fullText:
          formFullText.trim() ||
          `${formCode.trim().toUpperCase()}: ${formTitle.trim()}\nSection 1. ${formDescription.trim()}\nSection 2. ${formCondition.trim()}`,
        rules: [
          {
            id: `${formCode.trim().toLowerCase()}-rule-01`,
            ruleTitle: formRuleTitle.trim() || `${formTitle.trim()} Rule`,
            conditionDescription: formCondition.trim() || formDescription.trim(),
            allowedDepartments: splitList(formAllowedDepts),
            allowedRoles: splitList(formAllowedRoles),
            targetResources: splitList(formTargetResources),
            maxDurationHours: formMaxDuration ? Number(formMaxDuration) : undefined,
            requiresMFA: formRequiresMfa,
            requiresJustification: formRequiresJustification,
            requiresTwoPersonApproval: formRequiresDual,
            sodConflictRoles: splitList(formSodConflicts)
          }
        ]
      };

      const res = await fetch(`/api/tenants/${tenant.id}/pdp/policies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save policy');
      }

      await onPoliciesChanged();
      setSelectedPolicy(data.policy);
      setIsEditorOpen(false);
    } catch (err: any) {
      setEditorError(err.message || 'Unable to store policy in PDP');
    } finally {
      setIsSavingPolicy(false);
    }
  };

  const handleDeletePolicy = async (policy: AccessPolicy) => {
    try {
      const res = await fetch(`/api/tenants/${tenant.id}/pdp/policies/${policy.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await onPoliciesChanged();
      }
    } catch (err) {
      console.error('Failed to delete policy:', err);
    }
  };

  const handleQueryPipPolicies = async () => {
    setIsQueryingPip(true);
    const t0 = performance.now();
    try {
      const params = new URLSearchParams();
      if (pipStatusFilter && pipStatusFilter !== 'ALL') params.set('status', pipStatusFilter);
      if (pipResourceFilter.trim()) params.set('resource', pipResourceFilter.trim());
      if (pipCodeFilter.trim()) params.set('code', pipCodeFilter.trim());
      if (pipTagFilter.trim()) params.set('tag', pipTagFilter.trim());

      const qs = params.toString();
      const res = await fetch(`/api/v1/tenants/${tenant.id}/pip/policies${qs ? `?${qs}` : ''}`);
      const data = await res.json();
      setPipLatencyMs(Math.round(performance.now() - t0));
      setPipResponseJson(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setPipResponseJson(JSON.stringify({ error: err.message }, null, 2));
    } finally {
      setIsQueryingPip(false);
    }
  };

  const handleQueryPipSubject = async () => {
    if (!pipSubjectQuery.trim()) return;
    setIsQueryingPip(true);
    const t0 = performance.now();
    try {
      const res = await fetch(
        `/api/v1/tenants/${tenant.id}/pip/subjects/${encodeURIComponent(pipSubjectQuery.trim())}`
      );
      const data = await res.json();
      setPipLatencyMs(Math.round(performance.now() - t0));
      setPipResponseJson(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setPipResponseJson(JSON.stringify({ error: err.message }, null, 2));
    } finally {
      setIsQueryingPip(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://privilegeflow.app';
  const pipCurlSnippet = `curl -s "${origin}/api/v1/tenants/${tenant.id}/pip/policies?status=ACTIVE"`;

  return (
    <div id="policy-rag-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl bg-white border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-bold text-slate-900">
              {tenant.name} · PDP & PIP Policy Knowledge Base
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Author and store tenant security policies in the Policy Definition Point (PDP), sync to the isolated RAG Vector KB, and retrieve live attributes via the Policy Information Point (PIP).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setStudioTab('pdp')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                studioTab === 'pdp'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              PDP Studio & Vector KB
            </button>
            <button
              type="button"
              onClick={() => setStudioTab('pip')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                studioTab === 'pip'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              PIP Retrieval API
            </button>
          </div>

          <button
            id="btn-create-pdp-policy"
            type="button"
            onClick={openCreatePolicy}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Security Policy</span>
          </button>
        </div>
      </div>

      {/* Tenant Vector & PDP Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <div className="text-xs text-slate-500">PDP Stored Policies</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">{policies.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{policies.filter(p => p.status === 'ACTIVE').length} active in enforcement</div>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <div className="text-xs text-slate-500">RAG Vector Chunks</div>
          <div className="text-xl font-bold font-mono tabular-nums text-indigo-600 mt-1">{vectorChunkCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Isolated 32-dim cosine index</div>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <div className="text-xs text-slate-500">PDP Evaluation Engine</div>
          <div className="text-sm font-bold font-mono text-slate-900 mt-2">{tenant.pdpConfig.engineMode}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Default: {tenant.pdpConfig.defaultEffect}</div>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <div className="text-xs text-slate-500">PIP Cache TTL</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">{tenant.pipConfig.cacheTtlSeconds}s</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{tenant.pipConfig.attributesSynced.length} synced attributes</div>
        </div>
      </div>

      {studioTab === 'pdp' ? (
        <>
          {/* Semantic Search Test Bar */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${tenant.name} PDP policies or test semantic vector retrieval...`}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
                />
              </div>

              <button
                onClick={handleTestVectorSearch}
                disabled={!searchQuery.trim() || isSearchingVector}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white whitespace-nowrap cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>{isSearchingVector ? 'Searching Vectors...' : 'Test Vector Retrieval'}</span>
              </button>

              {vectorSearchResults && (
                <button
                  onClick={() => setVectorSearchResults(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 px-3 py-2 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Vector Search Results */}
          {vectorSearchResults && (
            <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-indigo-600" />
                  Tenant Semantic Vector Retrieval Results ({vectorSearchResults.length} matches)
                </h3>
                <span className="text-[11px] font-mono text-indigo-700">Scoped strictly to {tenant.id}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {vectorSearchResults.map((match, idx) => (
                  <div key={idx} className="p-3.5 rounded-lg bg-white border border-indigo-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 font-mono">{match.policyCode}</span>
                      <span className="text-[11px] font-mono font-semibold text-emerald-700 tabular-nums">
                        Similarity: {Math.round(match.similarityScore * 100)}%
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-800">{match.policyTitle}</div>
                    <p className="text-[11px] text-slate-600 line-clamp-3 leading-relaxed">"{match.snippet}"</p>
                    <div className="text-[11px] text-emerald-700 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      <span>{match.enforcementNotice}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Master-Detail PDP Policy View */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-500 px-1">
                Tenant PDP Policies ({filteredPolicies.length})
              </h2>

              {filteredPolicies.length === 0 ? (
                <div className="p-8 text-center bg-white rounded-xl border border-slate-200 space-y-3">
                  <p className="text-xs text-slate-500">No policies found in {tenant.name} PDP.</p>
                  <button
                    type="button"
                    onClick={openCreatePolicy}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white cursor-pointer"
                  >
                    Create First Policy
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredPolicies.map((policy) => (
                    <button
                      key={policy.id}
                      onClick={() => setSelectedPolicy(policy)}
                      className={`w-full p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                        selectedPolicy?.id === policy.id
                          ? 'bg-white border-indigo-600 ring-1 ring-indigo-600'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-mono font-bold text-indigo-700">{policy.code}</span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          v{policy.version} · {policy.status}
                        </span>
                      </div>
                      <h3 className="text-xs font-semibold text-slate-900 line-clamp-1">{policy.title}</h3>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                        {policy.description}
                      </p>
                      <div className="text-[10px] font-mono text-slate-500 mt-2">
                        {policy.tags.join(' · ')}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-8">
              {selectedPolicy ? (
                <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-indigo-700">{selectedPolicy.code}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono text-emerald-700 font-semibold">{selectedPolicy.enforcementLevel}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-slate-500">v{selectedPolicy.version} ({selectedPolicy.status})</span>
                      </div>
                      <h2 className="text-base font-bold text-slate-900 mt-1.5">{selectedPolicy.title}</h2>
                      <p className="text-xs text-slate-500 mt-1">{selectedPolicy.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditPolicy(selectedPolicy)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Policy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePolicy(selectedPolicy)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span>Category: <strong className="text-slate-900">{selectedPolicy.category}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>Frameworks: <strong className="font-mono text-slate-900">{selectedPolicy.tags.join(', ')}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>Updated: <strong className="font-mono tabular-nums text-slate-900">{selectedPolicy.lastUpdated}</strong></span>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                      Enforced Rule Conditions ({selectedPolicy.rules.length})
                    </h4>

                    {selectedPolicy.rules.map((rule) => (
                      <div key={rule.id} className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-slate-900">{rule.ruleTitle}</span>
                          <span className="text-[11px] font-mono text-slate-500">{rule.id}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{rule.conditionDescription}</p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                          <div>
                            <span className="text-[11px] text-slate-500 block">Allowed Departments</span>
                            <span className="font-medium text-slate-800">{rule.allowedDepartments.join(', ') || 'Any'}</span>
                          </div>
                          <div>
                            <span className="text-[11px] text-slate-500 block">Target Resources</span>
                            <span className="font-mono text-indigo-700 break-all">{rule.targetResources.join(', ')}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 pt-2 border-t border-slate-200">
                          <span>MFA: <strong>{rule.requiresMFA ? 'Required' : 'Optional'}</strong></span>
                          <span aria-hidden="true">·</span>
                          <span>Justification: <strong>{rule.requiresJustification ? 'Required' : 'Optional'}</strong></span>
                          <span aria-hidden="true">·</span>
                          <span>Dual Approval: <strong>{rule.requiresTwoPersonApproval ? 'Yes' : 'No'}</strong></span>
                          {rule.maxDurationHours && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-semibold">Max TTL: {rule.maxDurationHours}h</span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-slate-500" />
                      Canonical Policy Standard Text
                    </h4>
                    <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto">
                      {selectedPolicy.fullText}
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="p-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                  Select a policy on the left to inspect or edit its rules.
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        /* PIP (Policy Information Point) Retrieval Explorer */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-5 rounded-xl bg-white border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">PIP Policy & Subject Query</h2>
              </div>
              <span className="text-[11px] font-mono text-slate-500">REST JSON API</span>
            </div>

            {/* Query Policies via PIP */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-800">1. Retrieve Stored Security Policies via PIP</div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Status Filter</label>
                  <select
                    value={pipStatusFilter}
                    onChange={(e) => setPipStatusFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                    <option value="ALL">ALL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Policy Code</label>
                  <input
                    type="text"
                    value={pipCodeFilter}
                    onChange={(e) => setPipCodeFilter(e.target.value)}
                    placeholder="e.g. POL-FIN-402"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Target Resource</label>
                  <input
                    type="text"
                    value={pipResourceFilter}
                    onChange={(e) => setPipResourceFilter(e.target.value)}
                    placeholder="e.g. Snowflake"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Compliance Tag</label>
                  <input
                    type="text"
                    value={pipTagFilter}
                    onChange={(e) => setPipTagFilter(e.target.value)}
                    placeholder="e.g. SOX-404"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <button
                id="btn-query-pip-policies"
                type="button"
                onClick={handleQueryPipPolicies}
                disabled={isQueryingPip}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>GET {tenant.pipConfig.endpointPath}/policies</span>
              </button>
            </div>

            {/* Query Subject Attributes via PIP */}
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-800">2. Resolve Subject Attributes via PIP</div>
              <div className="flex gap-2">
                <select
                  value={pipSubjectQuery}
                  onChange={(e) => setPipSubjectQuery(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                >
                  {users.map(u => (
                    <option key={u.id} value={u.email}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
                <button
                  id="btn-query-pip-subject"
                  type="button"
                  onClick={handleQueryPipSubject}
                  disabled={isQueryingPip || !pipSubjectQuery}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white whitespace-nowrap cursor-pointer"
                >
                  Resolve Subject
                </button>
              </div>
            </div>

            {/* Copyable cURL */}
            <div className="space-y-2 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">PIP cURL Endpoint</span>
                <button
                  type="button"
                  onClick={() => copyText('pip-curl', pipCurlSnippet)}
                  className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer"
                >
                  {copiedKey === 'pip-curl' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'pip-curl' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-slate-900 text-slate-200 text-[11px] font-mono overflow-x-auto">
                {pipCurlSnippet}
              </pre>
            </div>
          </div>

          {/* PIP JSON Output */}
          <div className="lg:col-span-7 p-5 rounded-xl bg-white border border-slate-200 flex flex-col space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">PIP Live Response Payload</h3>
              {pipLatencyMs !== null && (
                <span className="text-xs font-mono tabular-nums text-emerald-700">
                  200 OK · {pipLatencyMs}ms
                </span>
              )}
            </div>

            {pipResponseJson ? (
              <pre className="flex-1 p-4 rounded-lg bg-slate-900 text-emerald-300 text-xs font-mono overflow-auto max-h-[520px] leading-relaxed">
                {pipResponseJson}
              </pre>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center py-16 text-center space-y-2 text-slate-400">
                <Database className="w-8 h-8 text-slate-300" />
                <p className="text-xs">Run a PIP query on the left to inspect retrieved policies or subject entitlements.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PDP Create / Edit Policy Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {editingPolicyId ? `Update PDP Policy (${formCode})` : `Author New Policy in ${tenant.name} PDP`}
                </h2>
                <p className="text-xs text-slate-500">
                  Stored in tenant PDP, indexed into RAG Vector KB, and immediately retrievable via PIP & PEP.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePolicy} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {editorError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {editorError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Code</label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Title</label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Customer Billing Ledger Read Governance"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    {CATEGORY_OPTIONS.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Enforcement Level</label>
                  <select
                    value={formEnforcement}
                    onChange={(e) => setFormEnforcement(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="STRICT_ENFORCE">STRICT_ENFORCE</option>
                    <option value="REQUIRES_APPROVAL">REQUIRES_APPROVAL</option>
                    <option value="TIME_BOUND_ONLY">TIME_BOUND_ONLY</option>
                    <option value="PROHIBITED">PROHIBITED</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Lifecycle Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Description</label>
                <textarea
                  rows={2}
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Describe the access boundaries and least-privilege constraints..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Compliance Frameworks</label>
                <div className="flex flex-wrap gap-1.5">
                  {COMPLIANCE_OPTIONS.map(tag => {
                    const active = formTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setFormTags(prev =>
                            prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
                          )
                        }
                        className={`px-2.5 py-1 rounded-md text-xs font-mono border cursor-pointer ${
                          active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-800">Primary PDP Rule Specification</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Rule Title</label>
                    <input
                      type="text"
                      value={formRuleTitle}
                      onChange={(e) => setFormRuleTitle(e.target.value)}
                      placeholder="e.g. Masked Read Only on Billing Views"
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Max TTL Hours (optional)</label>
                    <input
                      type="number"
                      min="1"
                      value={formMaxDuration}
                      onChange={(e) => setFormMaxDuration(e.target.value)}
                      placeholder="Leave blank for permanent"
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Condition Description</label>
                  <input
                    type="text"
                    value={formCondition}
                    onChange={(e) => setFormCondition(e.target.value)}
                    placeholder="Who can access what under which masking or time conditions..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Allowed Departments (comma-separated)</label>
                    <input
                      type="text"
                      value={formAllowedDepts}
                      onChange={(e) => setFormAllowedDepts(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Allowed Roles (comma-separated)</label>
                    <input
                      type="text"
                      value={formAllowedRoles}
                      onChange={(e) => setFormAllowedRoles(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Target Resources (comma-separated)</label>
                    <input
                      type="text"
                      value={formTargetResources}
                      onChange={(e) => setFormTargetResources(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">SoD Conflict Roles (optional)</label>
                    <input
                      type="text"
                      value={formSodConflicts}
                      onChange={(e) => setFormSodConflicts(e.target.value)}
                      placeholder="e.g. Payment Releaser"
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-5 pt-1 text-xs text-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formRequiresMfa} onChange={(e) => setFormRequiresMfa(e.target.checked)} />
                    <span>Require Hardware MFA</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formRequiresJustification} onChange={(e) => setFormRequiresJustification(e.target.checked)} />
                    <span>Require Justification</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formRequiresDual} onChange={(e) => setFormRequiresDual(e.target.checked)} />
                    <span>Two-Person Approval</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Canonical Standard Text (Optional)</label>
                <textarea
                  rows={3}
                  value={formFullText}
                  onChange={(e) => setFormFullText(e.target.value)}
                  placeholder="Section 1. Purpose and scope..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPolicy}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{isSavingPolicy ? 'Storing & Indexing...' : 'Save to PDP & Re-Index RAG'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
