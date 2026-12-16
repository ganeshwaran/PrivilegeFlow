import React from 'react';
import { 
  ShieldCheck, 
  Sparkles, 
  AlertTriangle, 
  RefreshCw, 
  BookOpen, 
  Users, 
  History, 
  Layers
} from 'lucide-react';

interface HeaderProps {
  activeTab: 'chat' | 'policies' | 'directory' | 'audit' | 'reconciliation';
  onTabChange: (tab: 'chat' | 'policies' | 'directory' | 'audit' | 'reconciliation') => void;
  driftCount: number;
  onRefreshReconciliation: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  driftCount,
  onRefreshReconciliation
}) => {
  return (
    <header id="app-header" className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 flex items-center justify-center text-white shadow-sm ring-1 ring-indigo-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900 tracking-tight text-base">PrivilegeFlow</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                  <Sparkles className="w-3 h-3 text-indigo-500" />
                  RAG + MCP Engine
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Conversational Access Governance & Policy Orchestrator</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav id="header-nav-tabs" className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80">
            <button
              id="tab-btn-chat"
              onClick={() => onTabChange('chat')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'chat'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Console</span>
            </button>

            <button
              id="tab-btn-policies"
              onClick={() => onTabChange('policies')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'policies'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-slate-600" />
              <span>Policy RAG</span>
            </button>

            <button
              id="tab-btn-directory"
              onClick={() => onTabChange('directory')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'directory'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-slate-600" />
              <span>Identities</span>
            </button>

            <button
              id="tab-btn-audit"
              onClick={() => onTabChange('audit')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'audit'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <History className="w-3.5 h-3.5 text-slate-600" />
              <span>Audit Trail</span>
            </button>

            <button
              id="tab-btn-reconciliation"
              onClick={() => onTabChange('reconciliation')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all relative ${
                activeTab === 'reconciliation'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-slate-600" />
              <span>Reconciliation</span>
              {driftCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white animate-pulse" />
              )}
            </button>
          </nav>

          {/* Current Actor Profile Badge */}
          <div className="flex items-center gap-3">
            {driftCount > 0 && (
              <button
                id="btn-drift-indicator"
                onClick={() => onTabChange('reconciliation')}
                className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
                title={`${driftCount} permission drift(s) detected across connected services`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>{driftCount} Drift Detected</span>
              </button>
            )}

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <img
                src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80"
                alt="Sara Chen"
                className="w-8 h-8 rounded-full object-cover ring-2 ring-indigo-500/20"
              />
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-slate-900 leading-tight">Sara Chen</div>
                <div className="text-[10px] text-indigo-700 font-medium leading-none">IT Admin (SOC2 Lead)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
