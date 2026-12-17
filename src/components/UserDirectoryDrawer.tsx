import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  ShieldCheck,
  Layers,
  Lock,
  Plus,
  X
} from 'lucide-react';
import { TenantConfig, UserIdentity } from '../types.js';

interface UserDirectoryDrawerProps {
  tenant: TenantConfig;
  users: UserIdentity[];
  onSelectUserForIntent?: (userName: string) => void;
  onUserAdded?: () => Promise<void>;
}

const UserAvatar: React.FC<{ user: UserIdentity; size?: 'sm' | 'lg' }> = ({ user, size = 'sm' }) => {
  const [failed, setFailed] = useState(false);
  const initials = user.name
    .split(' ')
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const dims = size === 'lg' ? 'w-12 h-12 text-sm' : 'w-10 h-10 text-xs';

  if (user.avatar && !failed) {
    return (
      <img
        src={user.avatar}
        alt={user.name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${dims} rounded-lg object-cover border border-slate-200 shrink-0`}
      />
    );
  }

  return (
    <div className={`${dims} rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0`}>
      {initials}
    </div>
  );
};

export const UserDirectoryDrawer: React.FC<UserDirectoryDrawerProps> = ({
  tenant,
  users,
  onSelectUserForIntent,
  onUserAdded
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [activeUser, setActiveUser] = useState<UserIdentity | null>(users[1] || users[0] || null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDept, setNewDept] = useState<UserIdentity['department']>('Finance');
  const [newTitle, setNewTitle] = useState('');
  const [newClearance, setNewClearance] = useState<UserIdentity['securityClearance']>('Confidential');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setActiveUser(users[1] || users[0] || null);
    setSelectedDept('ALL');
    setSearchQuery('');
  }, [tenant.id, users.length]);

  const departments = ['ALL', ...Array.from(new Set(users.map(u => u.department)))];

  const filteredUsers = users.filter(u => {
    const matchesDept = selectedDept === 'ALL' || u.department === selectedDept;
    const matchesQuery =
      !searchQuery ||
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesQuery;
  });

  const handleAddIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/tenants/${tenant.id}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          department: newDept,
          title: newTitle.trim() || 'Analyst',
          securityClearance: newClearance
        })
      });
      if (res.ok) {
        const data = await res.json();
        setNewName('');
        setNewEmail('');
        setNewTitle('');
        setIsAddOpen(false);
        if (onUserAdded) await onUserAdded();
        setActiveUser(data.user);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const getRiskLabel = (score: number) => {
    if (score < 25) return <span className="text-xs font-semibold text-emerald-700 font-mono tabular-nums">Low ({score})</span>;
    if (score < 50) return <span className="text-xs font-semibold text-amber-700 font-mono tabular-nums">Medium ({score})</span>;
    return <span className="text-xs font-semibold text-rose-700 font-mono tabular-nums">High ({score})</span>;
  };

  return (
    <div id="identities-directory-container" className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl bg-white border border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-bold text-slate-900">
              {tenant.name} · PIP Identity & Entitlements Directory
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Isolated tenant directory attributes, active role assignments, and entitlements consumed by PIP & PEP.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">{users.length} Identities</div>
            <div className="text-[11px] text-slate-500">{tenant.primaryDomain}</div>
          </div>
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Identity</span>
          </button>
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
            placeholder={`Search ${tenant.name} identities by name, title, or email...`}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => setSelectedDept(dept)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedDept === dept
                  ? 'bg-slate-900 text-white'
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
        <div className="lg:col-span-5 space-y-2">
          {filteredUsers.map((user) => (
            <button
              key={user.id}
              onClick={() => setActiveUser(user)}
              className={`w-full p-3.5 rounded-xl border text-left transition-colors flex items-center justify-between cursor-pointer ${
                activeUser?.id === user.id
                  ? 'bg-white border-indigo-600 ring-1 ring-indigo-600'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar user={user} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 truncate">{user.name}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600 truncate">{user.department}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{user.title}</div>
                </div>
              </div>

              <div className="text-right shrink-0 ml-2">
                {getRiskLabel(user.riskScore)}
                <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                  {user.activeEntitlements.length} privs
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7">
          {activeUser ? (
            <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3.5">
                  <UserAvatar user={activeUser} size="lg" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{activeUser.name}</h2>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {activeUser.title} · {activeUser.email}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      <span className="font-medium text-indigo-700">{activeUser.department}</span>
                      <span className="mx-1.5">·</span>
                      <span>Manager: <strong className="text-slate-700">{activeUser.manager}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-[11px] text-slate-400">Clearance</div>
                  <div className="text-xs font-bold text-slate-800 flex items-center sm:justify-end gap-1">
                    <Lock className="w-3.5 h-3.5 text-indigo-600" />
                    {activeUser.securityClearance}
                  </div>
                </div>
              </div>

              {onSelectUserForIntent && (
                <div className="p-3 bg-indigo-50/70 rounded-lg border border-indigo-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-indigo-950 font-medium">
                    Configure or audit access privileges for {activeUser.name}
                  </span>
                  <button
                    onClick={() => onSelectUserForIntent(activeUser.name)}
                    className="px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    Open in Console →
                  </button>
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  Assigned RBAC Directory Roles ({activeUser.currentRoles.length})
                </h4>
                <div className="flex flex-wrap gap-2 text-xs text-slate-700">
                  {activeUser.currentRoles.map((role, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-medium">
                      {role}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    Active Service Entitlements ({activeUser.activeEntitlements.length})
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">PIP Ground State</span>
                </div>

                {activeUser.activeEntitlements.length === 0 ? (
                  <div className="p-4 rounded-lg bg-slate-50 text-center text-xs text-slate-500 border border-slate-200">
                    No elevated service entitlements yet. Use Console to provision privileges.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeUser.activeEntitlements.map((ent) => (
                      <div key={ent.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-slate-900">{ent.privilegeName}</span>
                            <span className="text-slate-400">·</span>
                            <span className="font-mono text-slate-700">{ent.service}</span>
                            {ent.isSensitive && (
                              <>
                                <span className="text-slate-400">·</span>
                                <span className="font-semibold text-amber-700">Sensitive</span>
                              </>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 mt-0.5">{ent.resourceName}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">Scope: {ent.scope}</div>
                        </div>

                        <div className="text-left sm:text-right shrink-0">
                          <span className="text-xs font-mono font-semibold text-indigo-700">{ent.permissionType}</span>
                          {ent.grantedAt && (
                            <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                              {ent.grantedAt.split('T')[0]}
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
            <div className="p-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
              Select an identity to inspect entitlements.
            </div>
          )}
        </div>
      </div>

      {/* Add Identity Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Add Identity to {tenant.name}</h3>
              <button type="button" onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddIdentity} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Morgan Taylor"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Corporate Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder={`morgan@${tenant.primaryDomain}`}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Finance">Finance</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="IT & Security">IT & Security</option>
                    <option value="Customer Support">Customer Support</option>
                    <option value="Legal">Legal</option>
                    <option value="Sales">Sales</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Clearance</label>
                  <select
                    value={newClearance}
                    onChange={(e) => setNewClearance(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Standard">Standard</option>
                    <option value="Confidential">Confidential</option>
                    <option value="Secret">Secret</option>
                    <option value="Top Secret">Top Secret</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Job Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Senior Financial Analyst"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200"
                />
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button type="button" onClick={() => setIsAddOpen(false)} className="px-3 py-1.5 text-xs text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                >
                  {isSaving ? 'Adding...' : 'Add Identity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
