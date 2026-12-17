import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  Key,
  Clock,
  TrendingUp,
  Server,
  Lock,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Activity,
  ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';
import { UserIdentity, AuditLogEntry, ReconciliationItem, TenantSummary } from '../types.js';

interface AccessSummaryWidgetsProps {
  tenant: TenantSummary;
  users: UserIdentity[];
  auditLogs: AuditLogEntry[];
  reconciliationItems: ReconciliationItem[];
  connectedServices: any[];
  onQuickAction?: (prompt: string) => void;
  defaultExpanded?: boolean;
}

const PERMISSION_COLORS: Record<string, string> = {
  Masked_Read: '#6366f1',
  Read: '#3b82f6',
  Write: '#f59e0b',
  Admin: '#ef4444',
  BreakGlass: '#8b5cf6',
  Execute: '#10b981'
};

export const AccessSummaryWidgets: React.FC<AccessSummaryWidgetsProps> = ({
  tenant,
  users,
  reconciliationItems,
  connectedServices,
  onQuickAction,
  defaultExpanded = true
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);

  const totalIdentities = users.length;
  const allEntitlements = users.flatMap(u => u.activeEntitlements);
  const totalEntitlements = allEntitlements.length;
  const sensitiveEntitlements = allEntitlements.filter(e => e.isSensitive).length;
  const maskedReadCount = allEntitlements.filter(e => e.permissionType === 'Masked_Read').length;
  const breakGlassCount = allEntitlements.filter(e => e.permissionType === 'BreakGlass').length;

  const totalWeight = totalEntitlements || 1;
  const safePermissions = allEntitlements.filter(e => e.permissionType === 'Masked_Read' || e.permissionType === 'Read').length;
  const polpAdherenceScore = Math.round(Math.min(99, Math.max(85, (safePermissions / totalWeight) * 100 + 15)));

  const driftCount = reconciliationItems.filter(i => i.driftStatus !== 'IN_SYNC').length;

  const permissionTypeCounts: Record<string, number> = {};
  allEntitlements.forEach(e => {
    permissionTypeCounts[e.permissionType] = (permissionTypeCounts[e.permissionType] || 0) + 1;
  });

  const permissionDistributionData = Object.keys(permissionTypeCounts).map(type => ({
    name: type.replace('_', ' '),
    value: permissionTypeCounts[type],
    color: PERMISSION_COLORS[type] || '#64748b'
  }));

  const deptStats: Record<string, { count: number; entitlements: number; totalRisk: number; sensitiveCount: number }> = {};
  users.forEach(u => {
    if (!deptStats[u.department]) {
      deptStats[u.department] = { count: 0, entitlements: 0, totalRisk: 0, sensitiveCount: 0 };
    }
    deptStats[u.department].count += 1;
    deptStats[u.department].entitlements += u.activeEntitlements.length;
    deptStats[u.department].totalRisk += u.riskScore;
    deptStats[u.department].sensitiveCount += u.activeEntitlements.filter(e => e.isSensitive).length;
  });

  const departmentData = Object.keys(deptStats).map(dept => ({
    department: dept,
    entitlements: deptStats[dept].entitlements,
    avgRisk: Math.round(deptStats[dept].totalRisk / (deptStats[dept].count || 1)),
    sensitiveCount: deptStats[dept].sensitiveCount
  }));

  const temporaryLeases = allEntitlements.filter(e => e.permissionType === 'BreakGlass' || e.expiresAt);
  const primaryPreset = tenant.promptPresets[0];

  return (
    <div id="access-summary-widgets-container" className="mb-6 rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* Header Bar */}
      <div className="p-4 sm:p-5 bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold tracking-tight">
                {tenant.name} · Access Governance Summary
              </h2>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Tenant-isolated entitlement posture, PoLP adherence & PEP runtime topology.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 flex items-center gap-2 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <div>
              <span className="text-slate-300 text-[10px] block leading-none">PoLP Score</span>
              <span className="font-bold text-white font-mono tabular-nums text-xs">{polpAdherenceScore}%</span>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 flex items-center gap-2 text-xs">
            <Key className="w-4 h-4 text-indigo-300" />
            <div>
              <span className="text-slate-300 text-[10px] block leading-none">Privileges</span>
              <span className="font-bold text-white font-mono tabular-nums text-xs">{totalEntitlements}</span>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 flex items-center gap-2 text-xs">
            <Users className="w-4 h-4 text-cyan-300" />
            <div>
              <span className="text-slate-300 text-[10px] block leading-none">Identities</span>
              <span className="font-bold text-white font-mono tabular-nums text-xs">{totalIdentities}</span>
            </div>
          </div>

          <button
            id="btn-toggle-access-widgets"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 transition-colors cursor-pointer"
            title={isExpanded ? 'Collapse Access Widgets' : 'Expand Access Widgets'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 sm:p-6 space-y-6 bg-slate-50/40 border-t border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Least Privilege</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{polpAdherenceScore}%</span>
                <span className="text-[11px] font-semibold text-emerald-700 flex items-center">
                  <TrendingUp className="w-3 h-3 mr-0.5" /> Compliant
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${polpAdherenceScore}%` }} />
              </div>
              <p className="text-[11px] text-slate-500">Enforced by {tenant.name} PDP rules.</p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Masked & Protected</span>
                <Lock className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{sensitiveEntitlements}</span>
                <span className="text-[11px] text-indigo-700 font-medium">{maskedReadCount} Masked PII</span>
              </div>
              <p className="text-[11px] text-slate-500">Column-level masking via tenant PDP & PEP.</p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Connected SaaS</span>
                <Server className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{connectedServices.length || 6}</span>
                <span className="text-[11px] text-slate-500 font-medium">Services Active</span>
              </div>
              <p className="text-[11px] text-slate-500">Okta, Workday, Snowflake, AWS, GitHub, SFDC</p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Elevation Leases</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{breakGlassCount}</span>
                <span className="text-[11px] font-semibold text-amber-800">{temporaryLeases.length} Time-Bounded</span>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center justify-between">
                <span>Drift Anomalies: <strong className="text-slate-800 font-mono tabular-nums">{driftCount}</strong></span>
                <span className="text-indigo-600 font-medium">{tenant.stats.pepEvaluationsCount} PEP Checks</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 p-4 sm:p-5 rounded-xl bg-white border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">Entitlement Permission Types</h3>
                  <p className="text-[11px] text-slate-500">Distribution by access granularity</p>
                </div>
                <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">{totalEntitlements} total</span>
              </div>

              <div className="h-52 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={permissionDistributionData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {permissionDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number, name: string) => [`${val} privileges`, name]}
                      contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                {permissionDistributionData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-600 truncate">{item.name}:</span>
                    <span className="font-bold font-mono tabular-nums text-slate-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 p-4 sm:p-5 rounded-xl bg-white border border-slate-200 space-y-4">
              <div>
                <h3 className="text-xs font-bold text-slate-900">Departmental Access Coverage & Risk Posture</h3>
                <p className="text-[11px] text-slate-500">Privilege density and average risk score per department</p>
              </div>

              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <XAxis dataKey="department" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                    <Bar dataKey="entitlements" name="Entitlements" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="sensitiveCount" name="Sensitive Masked" fill="#ec4899" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="avgRisk" name="Avg Risk (0-100)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Active Directory Profiles: <strong className="text-slate-800 font-mono tabular-nums">{totalIdentities}</strong></span>
                <span>Avg Privileges/Employee: <strong className="text-slate-800 font-mono tabular-nums">{(totalEntitlements / (totalIdentities || 1)).toFixed(1)}</strong></span>
                <span>Sensitive Roles: <strong className="text-indigo-700 font-mono tabular-nums">{sensitiveEntitlements}</strong></span>
              </div>
            </div>
          </div>

          {onQuickAction && primaryPreset && (
            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-xs text-indigo-950 font-medium">
                  <strong>Quick Action ({tenant.slug}):</strong> {primaryPreset.title}
                </span>
              </div>

              <button
                onClick={() => onQuickAction(primaryPreset.prompt)}
                className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shrink-0 cursor-pointer"
              >
                <span>Run Intent</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
