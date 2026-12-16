import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  ShieldCheck, 
  Server, 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  Filter,
  ExternalLink,
  Lock
} from 'lucide-react';
import { UserIdentity, ServiceName } from '../types.js';

interface UserDirectoryDrawerProps {
  users: UserIdentity[];
  onSelectUserForIntent?: (userName: string) => void;
}

export const UserDirectoryDrawer: React.FC<UserDirectoryDrawerProps> = ({
  users,
  onSelectUserForIntent
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [activeUser, setActiveUser] = useState<UserIdentity | null>(users[1] || users[0] || null);

  const departments = ['ALL', 'Finance', 'Engineering', 'Human Resources', 'Customer Support', 'IT & Security'];

  const filteredUsers = users.filter(u => {
    const matchesDept = selectedDept === 'ALL' || u.department === selectedDept;
    const matchesQuery = !searchQuery || 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesQuery;
  });

  const getRiskBadge = (score: number) => {
    if (score < 25) {
      return (
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          Low Risk ({score})
        </span>
      );
    }
    if (score < 50) {
      return (
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
          Medium Risk ({score})
        </span>
      );
    }
    return (
      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
        High Risk ({score})
      </span>
    );
  };

  return (
    <div id="identities-directory-container" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-bold text-slate-900">Enterprise Identity & Entitlements Directory</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time entitlement state, active role assignments, and risk profiles across synchronized services.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-sm font-bold text-slate-900">{users.length} Active Accounts</div>
            <div className="text-[11px] text-emerald-600 font-medium">Synced with Okta Directory</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search employee name, title, or email (e.g. John Doe, Elena, Marcus)..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => setSelectedDept(dept)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selectedDept === dept
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {/* Master Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* User List (5 cols) */}
        <div className="lg:col-span-5 space-y-2">
          {filteredUsers.map((user) => (
            <button
              key={user.id}
              onClick={() => setActiveUser(user)}
              className={`w-full p-3.5 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                activeUser?.id === user.id
                  ? 'bg-white border-indigo-500 ring-2 ring-indigo-500/10 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-10 h-10 rounded-xl object-cover ring-1 ring-slate-200"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-900">{user.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      {user.department}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{user.title}</div>
                </div>
              </div>

              <div className="text-right">
                {getRiskBadge(user.riskScore)}
                <div className="text-[10px] text-slate-400 mt-1 font-mono">{user.activeEntitlements.length} privileges</div>
              </div>
            </button>
          ))}
        </div>

        {/* User Entitlements Detail (7 cols) */}
        <div className="lg:col-span-7">
          {activeUser ? (
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
              {/* User Profile Card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3.5">
                  <img
                    src={activeUser.avatar}
                    alt={activeUser.name}
                    className="w-14 h-14 rounded-2xl object-cover ring-2 ring-indigo-50 shadow-2xs"
                  />
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{activeUser.name}</h2>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {activeUser.title} • {activeUser.email}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {activeUser.department}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Manager: <span className="font-medium text-slate-700">{activeUser.manager}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-[11px] text-slate-400">Security Clearance</div>
                  <div className="text-xs font-bold text-slate-800 flex items-center sm:justify-end gap-1">
                    <Lock className="w-3.5 h-3.5 text-indigo-600" />
                    {activeUser.securityClearance}
                  </div>
                </div>
              </div>

              {/* Quick Conversational Action Button */}
              {onSelectUserForIntent && (
                <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 flex items-center justify-between">
                  <span className="text-xs text-indigo-900 font-medium">
                    Configure or modify access privileges for {activeUser.name}
                  </span>
                  <button
                    onClick={() => onSelectUserForIntent(activeUser.name)}
                    className="px-3 py-1 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors cursor-pointer shadow-2xs"
                  >
                    Open in Console →
                  </button>
                </div>
              )}

              {/* Active Assigned Roles */}
              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  Assigned RBAC Directory Roles ({activeUser.currentRoles.length})
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {activeUser.currentRoles.map((role, idx) => (
                    <span key={idx} className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-medium border border-slate-200">
                      {role}
                    </span>
                  ))}
                </div>
              </div>

              {/* Active Downstream Service Entitlements */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    Active Service Entitlements ({activeUser.activeEntitlements.length})
                  </h4>
                  <span className="text-[10px] text-slate-400 font-mono">Live Ground State</span>
                </div>

                {activeUser.activeEntitlements.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-400 border border-slate-200">
                    No active elevated service entitlements. User holds base directory access.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeUser.activeEntitlements.map((ent) => (
                      <div key={ent.id} className="p-3 rounded-xl bg-slate-50/70 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">{ent.privilegeName}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                              {ent.service}
                            </span>
                            {ent.isSensitive && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                Sensitive
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 mt-0.5">{ent.resourceName}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">Scope: {ent.scope}</div>
                        </div>

                        <div className="text-left sm:text-right">
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                            {ent.permissionType}
                          </span>
                          {ent.grantedAt && (
                            <div className="text-[10px] text-slate-400 mt-1 font-mono">
                              Granted: {ent.grantedAt.split('T')[0]}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              Select an employee to inspect their entitlements.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
