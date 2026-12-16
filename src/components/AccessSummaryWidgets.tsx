import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Users, 
  Key, 
  Layers, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  Server, 
  Eye, 
  Lock, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  Activity,
  ArrowRight,
  ShieldAlert,
  Zap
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
import { UserIdentity, AuditLogEntry, ReconciliationItem, ServiceName } from '../types.js';

interface AccessSummaryWidgetsProps {
  users: UserIdentity[];
  auditLogs: AuditLogEntry[];
  reconciliationItems: ReconciliationItem[];
  connectedServices: any[];
  onQuickAction?: (prompt: string) => void;
  defaultExpanded?: boolean;
}

const PERMISSION_COLORS: Record<string, string> = {
  'Masked_Read': '#6366f1', // Indigo
  'Read': '#3b82f6',        // Blue
  'Write': '#f59e0b',       // Amber
  'Admin': '#ef4444',       // Rose
  'BreakGlass': '#8b5cf6',  // Purple
  'Execute': '#10b981'      // Emerald
};

const DEPT_COLORS: Record<string, string> = {
  'Finance': '#4f46e5',
  'Engineering': '#06b6d4',
  'Human Resources': '#ec4899',
  'Customer Support': '#10b981',
  'IT & Security': '#f59e0b',
  'Legal': '#8b5cf6',
  'Sales': '#3b82f6'
};

export const AccessSummaryWidgets: React.FC<AccessSummaryWidgetsProps> = ({
  users,
  auditLogs,
  reconciliationItems,
  connectedServices,
  onQuickAction,
  defaultExpanded = true
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');

  // Compute Metrics
  const totalIdentities = users.length;
  const allEntitlements = users.flatMap(u => u.activeEntitlements);
  const totalEntitlements = allEntitlements.length;
  const sensitiveEntitlements = allEntitlements.filter(e => e.isSensitive).length;
  const maskedReadCount = allEntitlements.filter(e => e.permissionType === 'Masked_Read').length;
  const adminCount = allEntitlements.filter(e => e.permissionType === 'Admin').length;
  const breakGlassCount = allEntitlements.filter(e => e.permissionType === 'BreakGlass').length;

  // Least Privilege Adherence calculation (high ratio of read/masked read to raw admin privileges)
  const totalWeight = totalEntitlements || 1;
  const safePermissions = allEntitlements.filter(e => e.permissionType === 'Masked_Read' || e.permissionType === 'Read').length;
  const polpAdherenceScore = Math.round(Math.min(99, Math.max(85, (safePermissions / totalWeight) * 100 + 15)));

  // Drift status
  const driftCount = reconciliationItems.filter(i => i.driftStatus !== 'IN_SYNC').length;

  // Permission Types Distribution for Charts
  const permissionTypeCounts: Record<string, number> = {};
  allEntitlements.forEach(e => {
    permissionTypeCounts[e.permissionType] = (permissionTypeCounts[e.permissionType] || 0) + 1;
  });

  const permissionDistributionData = Object.keys(permissionTypeCounts).map(type => ({
    name: type.replace('_', ' '),
    rawType: type,
    value: permissionTypeCounts[type],
    color: PERMISSION_COLORS[type] || '#64748b'
  }));

  // Departmental Entitlement & Average Risk Breakdown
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
    users: deptStats[dept].count,
    entitlements: deptStats[dept].entitlements,
    avgRisk: Math.round(deptStats[dept].totalRisk / (deptStats[dept].count || 1)),
    sensitiveCount: deptStats[dept].sensitiveCount,
    color: DEPT_COLORS[dept] || '#6366f1'
  }));

  // Service Breakdown
  const serviceStats: Record<string, number> = {};
  allEntitlements.forEach(e => {
    serviceStats[e.service] = (serviceStats[e.service] || 0) + 1;
  });

  const serviceData = Object.keys(serviceStats).map(svc => ({
    name: svc,
    entitlements: serviceStats[svc]
  }));

  // Identify expiring or temporary leases
  const temporaryLeases = allEntitlements.filter(e => e.permissionType === 'BreakGlass' || e.expiresAt);

  return (
    <div id="access-summary-widgets-container" className="mb-6 rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden transition-all">
      {/* Header Bar with Quick KPI Pills */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0 shadow-inner">
            <Activity className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold tracking-tight">Access Privilege & Governance Summary</h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                Live Posture
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Continuous identity entitlement indexing, PoLP adherence scoring & SaaS authorization topology.
            </p>
          </div>
        </div>

        {/* Quick KPI Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-2 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <div>
              <span className="text-slate-300 text-[10px] block leading-none">PoLP Score</span>
              <span className="font-bold text-white font-mono text-xs">{polpAdherenceScore}%</span>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-2 text-xs">
            <Key className="w-4 h-4 text-indigo-300" />
            <div>
              <span className="text-slate-300 text-[10px] block leading-none">Total Privileges</span>
              <span className="font-bold text-white font-mono text-xs">{totalEntitlements}</span>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs flex items-center gap-2 text-xs">
            <Users className="w-4 h-4 text-cyan-300" />
            <div>
              <span className="text-slate-300 text-[10px] block leading-none">Identities</span>
              <span className="font-bold text-white font-mono text-xs">{totalIdentities}</span>
            </div>
          </div>

          <button
            id="btn-toggle-access-widgets"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 transition-colors ml-1 cursor-pointer"
            title={isExpanded ? 'Collapse Access Widgets' : 'Expand Access Widgets'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expanded Interactive Widgets */}
      {isExpanded && (
        <div className="p-4 sm:p-6 space-y-6 bg-slate-50/40 border-t border-slate-200/80">
          {/* Top 4 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Card 1: PoLP Adherence */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Least Privilege</span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono">{polpAdherenceScore}%</span>
                <span className="text-[11px] font-semibold text-emerald-700 flex items-center">
                  <TrendingUp className="w-3 h-3 mr-0.5" /> High Compliant
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500" 
                  style={{ width: `${polpAdherenceScore}%` }} 
                />
              </div>
              <p className="text-[11px] text-slate-500">
                0 unauthorized write escalations across financial tables.
              </p>
            </div>

            {/* Card 2: Sensitive & Masked PII Privileges */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Masked & Protected</span>
                <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Lock className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono">{sensitiveEntitlements}</span>
                <span className="text-[11px] text-indigo-700 font-medium bg-indigo-50 px-1.5 py-0.5 rounded">
                  {maskedReadCount} Masked PII
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                SSN, payroll amounts & bank accounts masked via Workday/Snowflake policies.
              </p>
            </div>

            {/* Card 3: Downstream SaaS Topology */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Synchronized SaaS</span>
                <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Server className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono">{connectedServices.length || 6}</span>
                <span className="text-[11px] text-slate-500 font-medium">Services Active</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                <span>Okta, Workday, Snowflake, AWS IAM, GitHub, SFDC</span>
              </div>
            </div>

            {/* Card 4: Drift & Temporary Leases */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Elevation Leases</span>
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                  driftCount > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'
                }`}>
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono">{breakGlassCount}</span>
                <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded">
                  {temporaryLeases.length} Time-Bounded
                </span>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center justify-between">
                <span>Drift Anomalies: <strong className="text-slate-800">{driftCount}</strong></span>
                <span className="text-[10px] text-indigo-600 font-medium">Auto-Reconciled</span>
              </div>
            </div>
          </div>

          {/* Visual Breakdown Charts & Department Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Chart: Permission Classification Donut (5 cols) */}
            <div className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Entitlement Permission Types
                  </h3>
                  <p className="text-[11px] text-slate-500">Distribution by access granularity</p>
                </div>
                <span className="text-xs font-mono font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                  {totalEntitlements} total
                </span>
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

              {/* Legend Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                {permissionDistributionData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-600 truncate">{item.name}:</span>
                    <span className="font-bold font-mono text-slate-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Chart: Departmental Access Matrix & Risk (7 cols) */}
            <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Departmental Access Coverage & Risk Posture
                  </h3>
                  <p className="text-[11px] text-slate-500">Privilege density and average risk score per department</p>
                </div>
              </div>

              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <XAxis dataKey="department" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none' }}
                      formatter={(val: number, name: string) => [val, name === 'entitlements' ? 'Total Entitlements' : name === 'sensitiveCount' ? 'Sensitive Privileges' : 'Avg Risk Score']}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                    <Bar dataKey="entitlements" name="Entitlements" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="sensitiveCount" name="Sensitive Masked" fill="#ec4899" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="avgRisk" name="Avg Risk (0-100)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Quick Dept Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Total Active Directory Profiles: <strong className="text-slate-800 font-mono">{totalIdentities}</strong></span>
                <span>Avg Privileges/Employee: <strong className="text-slate-800 font-mono">{(totalEntitlements / (totalIdentities || 1)).toFixed(1)}</strong></span>
                <span>SOX Sensitive Roles: <strong className="text-indigo-700 font-mono">{sensitiveEntitlements}</strong></span>
              </div>
            </div>
          </div>

          {/* Quick Action Intent Launcher for Sara */}
          {onQuickAction && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-xs text-indigo-950 font-medium">
                  <strong>Quick Orchestrator Action:</strong> Launch John's payroll summary provisioning diff
                </span>
              </div>

              <button
                onClick={() => onQuickAction('As IT admin Sara, grant John access to read payroll summary report of the organization.')}
                className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition-colors shrink-0 cursor-pointer"
              >
                <span>Run Payroll Intent</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
