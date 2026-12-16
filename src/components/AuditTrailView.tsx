import React, { useState } from 'react';
import { 
  History, 
  Search, 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  Lock, 
  Server, 
  Filter, 
  Hash,
  ArrowUpRight,
  Activity,
  BarChart3,
  ListFilter
} from 'lucide-react';
import { AuditLogEntry, ServiceName } from '../types.js';
import { AuditVisualizer } from './AuditVisualizer.js';

interface AuditTrailViewProps {
  auditLogs: AuditLogEntry[];
}

export const AuditTrailView: React.FC<AuditTrailViewProps> = ({ auditLogs }) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAction, setSelectedAction] = useState<string>('ALL');
  const [showVisualizer, setShowVisualizer] = useState<boolean>(true);

  const filteredLogs = auditLogs.filter(log => {
    const matchesAction = selectedAction === 'ALL' || log.actionType === selectedAction;
    const matchesQuery = !searchQuery ||
      log.targetUserName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.actor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.integrityHash.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesAction && matchesQuery;
  });

  return (
    <div id="audit-trail-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-bold text-slate-900">Governance Audit Trail & Visualizer</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Immutable, tamper-evident record of all granted, revoked, and reconciled access privileges with SHA256 integrity proofs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowVisualizer(!showVisualizer)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              showVisualizer 
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs' 
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{showVisualizer ? 'Hide Visualizer' : 'Show Visualizer'}</span>
          </button>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>SOC2 & SOX404 Cryptographic Log Stream</span>
          </div>
        </div>
      </div>

      {/* Embedded Audit Visualizer */}
      {showVisualizer && (
        <AuditVisualizer auditLogs={filteredLogs.length > 0 ? filteredLogs : auditLogs} />
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search audit trail by actor, target employee, policy reference, or hash..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {['ALL', 'GRANT', 'REVOKE', 'BREAK_GLASS'].map((act) => (
            <button
              key={act}
              onClick={() => setSelectedAction(act)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                selectedAction === act
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {act}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Log Cards Header */}
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <ListFilter className="w-3.5 h-3.5 text-indigo-600" />
          Cryptographic Ledger Records ({filteredLogs.length})
        </h3>
        <span className="text-[11px] font-mono text-slate-400">Actor: Sara Chen (IT Admin) / Auto-Reconciliation Engine</span>
      </div>

      {/* Audit Log Cards */}
      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
            No audit records matching the search criteria.
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-slate-300 transition-all space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-md ${
                    log.actionType === 'GRANT' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                    log.actionType === 'REVOKE' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                    'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {log.actionType}
                  </span>

                  <span className="font-mono text-xs font-bold text-slate-900">#{log.id}</span>
                  <span className="text-xs text-slate-500">•</span>
                  <span className="text-xs text-slate-700 font-semibold">{log.targetUserName}</span>
                  <span className="text-[11px] text-slate-400">({log.targetUserDept})</span>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100 text-[11px]">
                    <CheckCircle2 className="w-3 h-3" />
                    {log.status}
                  </span>
                </div>
              </div>

              {/* Summary description */}
              <div className="text-xs font-medium text-slate-800 bg-slate-50/70 p-3 rounded-xl border border-slate-200/60">
                {log.summary}
              </div>

              {/* Diffs & Policies */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Affected Services:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {log.servicesAffected.map((svc) => (
                      <span key={svc} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[11px] border border-slate-200">
                        {svc}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Policy Ground Truth Citations:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {log.policyReferences.map((pol, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[11px] border border-indigo-100">
                        {pol}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Justification note if any */}
              {log.justification && (
                <div className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-100">
                  <span className="font-semibold text-slate-500 mr-1">Audit Justification:</span>
                  "{log.justification}"
                </div>
              )}

              {/* Cryptographic Hash Bar */}
              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] text-slate-400">
                <div className="flex items-center gap-1 font-mono">
                  <Hash className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate max-w-sm sm:max-w-md">SHA256: {log.integrityHash}</span>
                </div>
                <div>Actor: <span className="font-semibold text-slate-600">{log.actor}</span></div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
