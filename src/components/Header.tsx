import React from 'react';
import {
  ShieldCheck,
  Sparkles,
  BookOpen,
  Webhook,
  Users,
  History,
  Plus
} from 'lucide-react';

export type AppTab = 'chat' | 'policies' | 'pep' | 'directory' | 'audit';

interface HeaderProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  driftCount: number;
  onOpenCreateTenant: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  driftCount,
  onOpenCreateTenant
}) => {
  const navItems: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'chat', label: 'Console', icon: Sparkles },
    { id: 'policies', label: 'PDP & PIP', icon: BookOpen },
    { id: 'pep', label: 'PEP API', icon: Webhook },
    { id: 'directory', label: 'Identities', icon: Users },
    { id: 'audit', label: 'Audit & Sync', icon: History }
  ];

  return (
    <header id="app-header" className="border-b border-slate-200 bg-white sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onTabChange('chat')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg"
        >
          <span className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </span>
          <span className="font-bold text-slate-900 tracking-tight text-base whitespace-nowrap shrink-0">
            PrivilegeFlow
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav id="header-nav-tabs" className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`tab-btn-${item.id}`}
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-600' : 'text-slate-500'}`} />
                <span>{item.label}</span>
                {item.id === 'audit' && driftCount > 0 && (
                  <span className="ml-0.5 text-[10px] font-mono font-semibold text-amber-700 tabular-nums">
                    ({driftCount})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            id="btn-new-customer-tenant"
            onClick={onOpenCreateTenant}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Customer</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Row */}
      <div className="md:hidden border-t border-slate-100 px-3 py-2 flex items-center gap-1 overflow-x-auto bg-slate-50">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                isActive ? 'bg-white text-slate-900 border border-slate-200 font-semibold' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
