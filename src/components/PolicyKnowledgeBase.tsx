import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  ShieldCheck, 
  Tag, 
  FileText, 
  Cpu, 
  Lock, 
  ChevronRight, 
  SlidersHorizontal,
  CheckCircle2
} from 'lucide-react';
import { AccessPolicy, PolicyCitationMatch } from '../types.js';

interface PolicyKnowledgeBaseProps {
  policies: AccessPolicy[];
  vectorChunkCount: number;
}

export const PolicyKnowledgeBase: React.FC<PolicyKnowledgeBaseProps> = ({
  policies,
  vectorChunkCount
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedPolicy, setSelectedPolicy] = useState<AccessPolicy | null>(policies[0] || null);
  const [vectorSearchResults, setVectorSearchResults] = useState<PolicyCitationMatch[] | null>(null);
  const [isSearchingVector, setIsSearchingVector] = useState<boolean>(false);

  const categories = ['ALL', 'Financial Governance', 'Infrastructure & Cloud', 'HR & Compensation', 'Customer PII'];

  const filteredPolicies = policies.filter(p => {
    const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
    const matchesQuery = !searchQuery || 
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
      const res = await fetch('/api/rag/search', {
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

  return (
    <div id="policy-rag-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-400" />
            <h1 className="text-lg font-bold">RAG Policy Vector Store & Ground Truth Knowledge Base</h1>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Enterprise authorization policies, RBAC/ABAC matrices, and compliance standards indexed as semantic vector chunks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs font-mono text-indigo-300 font-semibold">{vectorChunkCount} Vector Chunks</div>
            <div className="text-[11px] text-slate-400">Cosine Similarity Index</div>
          </div>
          <div className="h-8 w-px bg-slate-700" />
          <div className="text-right">
            <div className="text-xs font-mono text-emerald-400 font-semibold">{policies.length} Policies</div>
            <div className="text-[11px] text-slate-400">SOX & SOC2 Active</div>
          </div>
        </div>
      </div>

      {/* Semantic Search Test Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search policies or test semantic vector similarity (e.g., 'payroll summary report', 'AWS break glass', 'compensation review')..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
            />
          </div>

          <button
            onClick={handleTestVectorSearch}
            disabled={!searchQuery.trim() || isSearchingVector}
            className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white shadow-2xs cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>{isSearchingVector ? 'Searching Vectors...' : 'Test Vector Similarity'}</span>
          </button>

          {vectorSearchResults && (
            <button
              onClick={() => setVectorSearchResults(null)}
              className="text-xs text-slate-500 hover:text-slate-800 px-3 py-2"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Vector Search Results Overlay if active */}
      {vectorSearchResults && (
        <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-indigo-600" />
              Semantic Vector Similarity Results ({vectorSearchResults.length} matches)
            </h3>
            <span className="text-[11px] font-mono text-indigo-700">Cosine Distance Algorithm</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {vectorSearchResults.map((match, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-white border border-indigo-100 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900">{match.policyCode}</span>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Similarity: {Math.round(match.similarityScore * 100)}%
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-800">{match.policyTitle}</div>
                <p className="text-[11px] text-slate-600 line-clamp-3 leading-relaxed">
                  "{match.snippet}"
                </p>
                <div className="text-[10px] text-emerald-700 flex items-center gap-1 font-medium pt-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{match.enforcementNotice}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Master Detail Policy View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Policy List Column (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
            Access Policies ({filteredPolicies.length})
          </h2>

          <div className="space-y-2">
            {filteredPolicies.map((policy) => (
              <button
                key={policy.id}
                onClick={() => setSelectedPolicy(policy)}
                className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  selectedPolicy?.id === policy.id
                    ? 'bg-white border-indigo-500 ring-2 ring-indigo-500/10 shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs font-bold text-indigo-700">{policy.code}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                    v{policy.version}
                  </span>
                </div>
                <h3 className="text-xs font-semibold text-slate-900 line-clamp-1">{policy.title}</h3>
                <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                  {policy.description}
                </p>

                <div className="flex flex-wrap gap-1 mt-2.5">
                  {policy.tags.map((tag) => (
                    <span key={tag} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-50 text-slate-600 border border-slate-200">
                      {tag}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Policy Detail Column (8 cols) */}
        <div className="lg:col-span-8">
          {selectedPolicy ? (
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                      {selectedPolicy.code}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                      {selectedPolicy.enforcementLevel}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 mt-2">{selectedPolicy.title}</h2>
                  <p className="text-xs text-slate-500 mt-1">{selectedPolicy.description}</p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <div className="text-[11px] text-slate-400">Category</div>
                  <div className="text-xs font-semibold text-slate-700">{selectedPolicy.category}</div>
                </div>
              </div>

              {/* Compliance & Standards Tags */}
              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  Mandated Regulatory Frameworks
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedPolicy.tags.map((t) => (
                    <span key={t} className="text-xs font-mono font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Granular Rules Breakdown */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                  Enforced Rule Conditions ({selectedPolicy.rules.length})
                </h4>

                <div className="space-y-3">
                  {selectedPolicy.rules.map((rule) => (
                    <div key={rule.id} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-slate-900">{rule.ruleTitle}</span>
                        <span className="text-[10px] font-mono text-slate-400 uppercase">{rule.id}</span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {rule.conditionDescription}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                        <div className="bg-white p-2 rounded-lg border border-slate-200">
                          <span className="font-semibold text-slate-500 block mb-0.5">Allowed Departments:</span>
                          <span className="text-slate-800">{rule.allowedDepartments.join(', ')}</span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-slate-200">
                          <span className="font-semibold text-slate-500 block mb-0.5">Target Resources:</span>
                          <span className="font-mono text-indigo-700">{rule.targetResources.join(', ')}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {rule.requiresMFA && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                            Hardware MFA Required
                          </span>
                        )}
                        {rule.requiresJustification && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                            Justification Required
                          </span>
                        )}
                        {rule.maxDurationHours && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            Max TTL: {rule.maxDurationHours}h
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Full Standard Legal Text */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-slate-500" />
                  Canonical Policy Standard Text
                </h4>
                <pre className="p-3.5 rounded-xl bg-slate-900 text-slate-200 text-xs font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto">
                  {selectedPolicy.fullText}
                </pre>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              Select a policy on the left to inspect its rules and vector representation.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
