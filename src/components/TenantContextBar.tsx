import React from 'react';
import { Building2, ChevronDown, AlertTriangle, Shield, KeyRound, Database } from 'lucide-react';
import { TenantSummary } from '../types.js';

interface TenantContextBarProps {
  tenants: TenantSummary[];
  activeTenant: TenantSummary | null;
  onSelectTenant: (tenantId: string) => void;
  onNavigateToDrift: () => void;
  onNavigateToPep: () => void;
  onNavigateToPdp: () => void;
}

export const TenantContextBar: React.FC<TenantContextBarProps> = ({
  tenants,
  activeTenant,
  onSelectTenant,
  onNavigateToDrift,
  onNavigateToPep,
  onNavigateToPdp
}) => {
  if (!activeTenant) return null;

  const initials = activeTenant.adminActor.name
    .split(' ')
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div id="tenant-context-bar" className="bg-slate-900 text-slate-100 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left: Customer Tenant Selector (1:1 Mapping) */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="text-xs text-slate-400 whitespace-nowrap">Customer Tenant</span>
          </div>

          <div className="relative">
            <select
              id="tenant-selector-dropdown"
              aria-label="Select Customer Tenant"
              value={activeTenant.id}
              onChange={(e) => onSelectTenant(e.target.value)}
              className="appearance-none bg-slate-800 hover:bg-slate-700/80 text-white text-xs font-semibold pl-3 pr-8 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.primaryDomain})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
            <span className="text-slate-300">{activeTenant.industry}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-300">{activeTenant.id}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300">{activeTenant.complianceFrameworks.join(' / ')}</span>
          </div>
        </div>

        {/* Right: Isolated PIP/PDP/PEP Posture & Tenant Admin */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <button
            type="button"
            onClick={onNavigateToPdp}
            className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            title="Inspect tenant PDP policies and PIP endpoint"
          >
            <Database className="w-3.5 h-3.5 text-indigo-400" />
            <span className="tabular-nums font-mono">{activeTenant.stats.activePolicyCount}</span>
            <span className="text-slate-400">PDP Policies</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="tabular-nums font-mono">{activeTenant.stats.vectorChunkCount}</span>
            <span className="text-slate-400">RAG Vectors</span>
          </button>

          <button
            type="button"
            onClick={onNavigateToPep}
            className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            title="Open tenant PEP Runtime API console"
          >
            <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">PEP:</span>
            <span className={`font-mono font-medium ${activeTenant.pepConfig.enforcementMode === 'ENFORCE' ? 'text-emerald-400' : 'text-amber-400'}`}>
              {activeTenant.pepConfig.enforcementMode}
            </span>
          </button>

          {activeTenant.stats.driftCount > 0 && (
            <button
              type="button"
              onClick={onNavigateToDrift}
              className="flex items-center gap-1 text-amber-300 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="tabular-nums font-semibold">{activeTenant.stats.driftCount} Drift</span>
            </button>
          )}

          <div className="flex items-center gap-2 pl-3 border-l border-slate-700">
            <div className="w-6 h-6 rounded-md bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="leading-tight">
              <span className="font-medium text-white block text-xs">{activeTenant.adminActor.name}</span>
              <span className="text-[11px] text-slate-400 block">{activeTenant.adminActor.role}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
