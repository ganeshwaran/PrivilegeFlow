import React, { useState } from 'react';
import { 
  Layers, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldCheck, 
  Server, 
  ArrowRight, 
  Sparkles,
  Zap
} from 'lucide-react';
import { ReconciliationItem, ServiceName } from '../types.js';

interface ReconciliationDashboardProps {
  items: ReconciliationItem[];
  services: {
    name: ServiceName;
    type: string;
    status: 'CONNECTED_HEALTHY' | 'SYNCING' | 'DRIFT_ALERT';
    latencyMs: number;
    managedEntitlementsCount: number;
    lastSynced: string;
  }[];
  onReconcileAll: () => Promise<void>;
  isReconciling: boolean;
}

export const ReconciliationDashboard: React.FC<ReconciliationDashboardProps> = ({
  items,
  services,
  onReconcileAll,
  isReconciling
}) => {
  const [filterDriftOnly, setFilterDriftOnly] = useState<boolean>(false);

  const driftCount = items.filter(i => i.driftStatus !== 'IN_SYNC').length;
  const filteredItems = filterDriftOnly ? items.filter(i => i.driftStatus !== 'IN_SYNC') : items;

  return (
    <div id="reconciliation-dashboard-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-bold text-slate-900">Real-Time Permission Reconciliation Engine</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Continuous synchronization, baseline drift detection, and automated remediation across integrated cloud & SaaS services.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="btn-reconcile-all"
            onClick={onReconcileAll}
            disabled={isReconciling || driftCount === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isReconciling ? 'animate-spin' : ''}`} />
            <span>{isReconciling ? 'Reconciling Baseline...' : 'Auto-Reconcile All Services'}</span>
          </button>
        </div>
      </div>

      {/* Connected Downstream Services Grid */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
          Connected Integrated Services ({services.length})
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {services.map((svc) => (
            <div
              key={svc.name}
              className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs border border-indigo-100">
                    <Server className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{svc.name}</h3>
                    <div className="text-[11px] text-slate-500">{svc.type}</div>
                  </div>
                </div>

                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  svc.status === 'CONNECTED_HEALTHY' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                  svc.status === 'DRIFT_ALERT' ? 'bg-amber-50 text-amber-800 border border-amber-200 animate-pulse' :
                  'bg-blue-50 text-blue-700'
                }`}>
                  {svc.status === 'CONNECTED_HEALTHY' ? 'HEALTHY' : 'DRIFT DETECTED'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">Managed Entitlements</span>
                  <span className="font-semibold text-slate-800 font-mono">{svc.managedEntitlementsCount}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block text-[10px]">Live Sync Latency</span>
                  <span className="font-semibold text-slate-800 font-mono">{svc.latencyMs}ms</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Reconciliation Items & Drift Inspector */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Service Entitlement Baseline vs Live Ground State ({items.length})
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilterDriftOnly(!filterDriftOnly)}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                filterDriftOnly
                  ? 'bg-amber-500 text-white border-amber-500 shadow-2xs font-semibold'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {filterDriftOnly ? 'Showing Drifts Only' : `Show Drifts Only (${driftCount})`}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-xl border transition-all space-y-3 ${
                item.driftStatus !== 'IN_SYNC'
                  ? 'bg-amber-50/40 border-amber-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-md ${
                    item.driftStatus === 'IN_SYNC'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}>
                    {item.driftStatus === 'IN_SYNC' ? 'IN SYNC' : item.driftStatus.replace('_', ' ')}
                  </span>

                  <span className="font-bold text-xs text-slate-900">{item.userName}</span>
                  <span className="text-[11px] text-slate-400">({item.userDept})</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    {item.service}
                  </span>
                </div>

                <div className="text-[11px] text-slate-400 font-mono">
                  Checked: {new Date(item.lastChecked).toLocaleTimeString()}
                </div>
              </div>

              {/* Drift details narrative */}
              <p className="text-xs text-slate-600 bg-white/80 p-2.5 rounded-lg border border-slate-200/60 leading-relaxed">
                {item.driftDetails}
              </p>

              {/* State comparison columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    Live Service Privilege:
                  </span>
                  <div className="font-mono text-slate-800 text-[11px]">{item.currentPrivilege}</div>
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    Policy Ground Truth Baseline:
                  </span>
                  <div className="font-mono text-indigo-700 text-[11px] font-medium">{item.baselinePolicyPrivilege}</div>
                </div>
              </div>

              {/* Remediation Action */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[11px]">
                <div className="text-slate-500">
                  <span className="font-semibold text-slate-700">Remediation: </span>
                  {item.remediationAction}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
