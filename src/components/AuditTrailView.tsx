import React, { useState } from 'react';
import {
  History,
  ShieldCheck,
  CheckCircle2,
  Hash,
  BarChart3,
  ListFilter,
  Search
} from 'lucide-react';
import { AuditLogEntry, ReconciliationItem, TenantConfig } from '../types.js';
import { AuditVisualizer } from './AuditVisualizer.js';
import { ReconciliationDashboard } from './ReconciliationDashboard.js';

interface AuditTrailViewProps {
  tenant: TenantConfig;
  auditLogs: AuditLogEntry[];
  reconciliationItems: ReconciliationItem[];
  connectedServices: any[];
  onReconcileAll: () => Promise<void>;
  isReconciling: boolean;
  subTab: 'ledger' | 'reconciliation';
  onSubTabChange: (tab: 'ledger' | 'reconciliation') => void;
}

export const AuditTrailView: React.FC<AuditTrailViewProps> = ({
  tenant,
  auditLogs,
  reconciliationItems,
  connectedServices,
  onReconcileAll,
  isReconciling,
  subTab,
  onSubTabChange
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAction, setSelectedAction] = useState<string>('ALL');
  const [showVisualizer, setShowVisualizer] = useState<boolean>(true);

  const filteredLogs = auditLogs.filter(log => {
    const matchesAction = selectedAction === 'ALL' || log.actionType === selectedAction;
    const matchesQuery =
      !searchQuery ||
      log.targetUserName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.actor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.integrityHash.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesAction && matchesQuery;
  });

  const driftCount = reconciliationItems.filter(i => i.driftStatus !== 'IN_SYNC').length;

  return (
    <div id="audit-trail-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner with Sub-View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-xl bg-white border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-bold text-slate-900">
              {tenant.name} · Immutable Audit Trail & Drift Reconciliation
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tenant-isolated SHA256 Merkle audit ledger covering conversational provisioning, PDP policy changes, and runtime PEP enforcement decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => onSubTabChange('ledger')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'ledger'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Immutable Audit Trail ({auditLogs.length})
            </button>
            <button
              type="button"
              onClick={() => onSubTabChange('reconciliation')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'reconciliation'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Drift Reconciliation {driftCount > 0 ? `(${driftCount})` : ''}
            </button>
          </div>

          {subTab === 'ledger' && (
            <button
              onClick={() => setShowVisualizer(!showVisualizer)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                showVisualizer
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{showVisualizer ? 'Hide Visualizer' : 'Show Visualizer'}</span>
            </button>
          )}
        </div>
      </div>

      {subTab === 'reconciliation' ? (
        <ReconciliationDashboard
          items={reconciliationItems}
          services={connectedServices}
          onReconcileAll={onReconcileAll}
          isReconciling={isReconciling}
        />
      ) : (
        <>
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
                placeholder={`Search ${tenant.name} audit records by actor, employee, policy, or SHA256 hash...`}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', 'GRANT', 'REVOKE', 'BREAK_GLASS', 'PEP_ENFORCE', 'MODIFY'].map((act) => (
                <button
                  key={act}
                  onClick={() => setSelectedAction(act)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedAction === act
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {act}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <ListFilter className="w-3.5 h-3.5 text-indigo-600" />
              Cryptographic Ledger Records ({filteredLogs.length})
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              Tenant Scope: {tenant.id}
            </span>
          </div>

          <div className="space-y-3">
            {filteredLogs.length === 0 ? (
              <div className="p-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                No audit records matching the search criteria.
              </div>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-5 rounded-xl bg-white border border-slate-200 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-bold font-mono ${
                        log.actionType === 'GRANT' || log.status === 'PERMIT'
                          ? 'text-emerald-700'
                          : log.actionType === 'REVOKE' || log.status === 'DENY'
                          ? 'text-rose-700'
                          : log.actionType === 'PEP_ENFORCE'
                          ? 'text-sky-700'
                          : 'text-amber-700'
                      }`}>
                        {log.actionType}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono font-bold text-slate-900">#{log.id}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-800 font-semibold">{log.targetUserName}</span>
                      <span className="text-slate-500">({log.targetUserDept})</span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">{new Date(log.timestamp).toLocaleString()}</span>
                      <span className={`inline-flex items-center gap-1 font-semibold font-mono ${
                        log.status === 'DENY' ? 'text-rose-700' : 'text-emerald-700'
                      }`}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {log.status}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs font-medium text-slate-800 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {log.summary}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                        Affected Services
                      </span>
                      <span className="text-slate-800 font-medium">
                        {log.servicesAffected.join(' · ')}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                        Tenant PDP Citations
                      </span>
                      <span className="font-mono text-indigo-700 text-[11px]">
                        {log.policyReferences.join(' · ') || 'Baseline'}
                      </span>
                    </div>
                  </div>

                  {log.justification && (
                    <div className="text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-500 mr-1">Justification:</span>
                      &ldquo;{log.justification}&rdquo;
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5 font-mono truncate">
                      <Hash className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">SHA256: {log.integrityHash}</span>
                    </div>
                    <div>Actor: <strong className="text-slate-600">{log.actor}</strong></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};
