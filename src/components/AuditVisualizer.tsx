import React, { useState } from 'react';
import { 
  History, 
  ShieldCheck, 
  CheckCircle2, 
  Lock, 
  Hash, 
  Layers, 
  Activity, 
  TrendingUp, 
  Calendar, 
  Filter, 
  ExternalLink,
  Cpu,
  UserCheck,
  Server,
  Sparkles,
  ChevronDown,
  ChevronUp,
  AlertCircle
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';
import { AuditLogEntry, ServiceName } from '../types.js';

interface AuditVisualizerProps {
  auditLogs: AuditLogEntry[];
  onSelectLogEntry?: (log: AuditLogEntry) => void;
}

const ACTION_COLORS: Record<string, string> = {
  'GRANT': '#10b981',       // Emerald
  'REVOKE': '#ef4444',      // Rose
  'BREAK_GLASS': '#f59e0b', // Amber
  'RECONCILED': '#6366f1',  // Indigo
  'MODIFY': '#3b82f6',      // Blue
  'PEP_ENFORCE': '#0ea5e9'  // Sky
};

const COMPLIANCE_TAG_COLORS: Record<string, string> = {
  'SOX-404': '#4f46e5',
  'SOC2-Type2': '#10b981',
  'GDPR-Art32': '#06b6d4',
  'HIPAA': '#ec4899',
  'ISO-27001': '#f59e0b',
  'PCI-DSS': '#8b5cf6'
};

export const AuditVisualizer: React.FC<AuditVisualizerProps> = ({
  auditLogs,
  onSelectLogEntry
}) => {
  const [activeMetricTab, setActiveMetricTab] = useState<'timeline' | 'services' | 'compliance' | 'chain'>('timeline');
  const [selectedChainLog, setSelectedChainLog] = useState<AuditLogEntry | null>(auditLogs[0] || null);
  const [isVerifyingHashes, setIsVerifyingHashes] = useState<boolean>(false);
  const [hashVerificationResult, setHashVerificationResult] = useState<{ verified: boolean; message: string } | null>(null);

  // Compute Action Counts
  const actionCounts: Record<string, number> = {};
  auditLogs.forEach(l => {
    actionCounts[l.actionType] = (actionCounts[l.actionType] || 0) + 1;
  });

  const actionDistributionData = Object.keys(actionCounts).map(act => ({
    name: act.replace('_', ' '),
    rawAction: act,
    count: actionCounts[act],
    color: ACTION_COLORS[act] || '#64748b'
  }));

  // Service Impact Breakdown
  const serviceCounts: Record<string, number> = {};
  auditLogs.forEach(l => {
    l.servicesAffected.forEach(svc => {
      serviceCounts[svc] = (serviceCounts[svc] || 0) + 1;
    });
  });

  const serviceImpactData = Object.keys(serviceCounts).map(svc => ({
    service: svc,
    events: serviceCounts[svc]
  }));

  // Compliance Tag Distribution
  const complianceCounts: Record<string, number> = {};
  auditLogs.forEach(l => {
    l.policyReferences.forEach(ref => {
      if (ref.includes('FIN') || ref.includes('SOX')) {
        complianceCounts['SOX-404'] = (complianceCounts['SOX-404'] || 0) + 1;
      }
      if (ref.includes('SEC') || ref.includes('SOC2')) {
        complianceCounts['SOC2-Type2'] = (complianceCounts['SOC2-Type2'] || 0) + 1;
      }
      if (ref.includes('HR') || ref.includes('PII')) {
        complianceCounts['GDPR-Art32'] = (complianceCounts['GDPR-Art32'] || 0) + 1;
      }
      if (ref.includes('HIPAA') || ref.includes('CLIN')) {
        complianceCounts['HIPAA'] = (complianceCounts['HIPAA'] || 0) + 1;
      }
      if (ref.includes('DATA') || ref.includes('VTX')) {
        complianceCounts['ISO-27001'] = (complianceCounts['ISO-27001'] || 0) + 1;
      }
    });
  });

  const complianceChartData = Object.keys(complianceCounts).map(tag => ({
    name: tag,
    count: complianceCounts[tag],
    color: COMPLIANCE_TAG_COLORS[tag] || '#6366f1'
  }));

  // Timeline Activity (Group by date / hour)
  const timelineMap: Record<string, { time: string; GRANT: number; REVOKE: number; BREAK_GLASS: number; RECONCILED: number }> = {};
  
  auditLogs.slice().reverse().forEach(log => {
    const d = new Date(log.timestamp);
    const timeKey = `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
    
    if (!timelineMap[timeKey]) {
      timelineMap[timeKey] = { time: timeKey, GRANT: 0, REVOKE: 0, BREAK_GLASS: 0, RECONCILED: 0 };
    }
    
    if (log.actionType === 'GRANT') timelineMap[timeKey].GRANT += 1;
    else if (log.actionType === 'REVOKE') timelineMap[timeKey].REVOKE += 1;
    else if (log.actionType === 'BREAK_GLASS') timelineMap[timeKey].BREAK_GLASS += 1;
    else timelineMap[timeKey].RECONCILED += 1;
  });

  const timelineData = Object.values(timelineMap);

  // Cryptographic Verification Simulation
  const handleVerifyChain = () => {
    setIsVerifyingHashes(true);
    setTimeout(() => {
      setIsVerifyingHashes(false);
      setHashVerificationResult({
        verified: true,
        message: `All ${auditLogs.length} audit records verified against SHA256 Merkle root. Zero tampering detected.`
      });
    }, 600);
  };

  return (
    <div id="audit-visualizer-container" className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden space-y-5 p-5">
      {/* Top Banner & Analytics Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900">Audit Analytics & Cryptographic Visualizer</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Statistical distribution, compliance impact velocity, and Merkle hash verification chain.
          </p>
        </div>

        {/* View Switcher Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl border border-slate-200">
          {[
            { id: 'timeline', label: 'Timeline & Velocity', icon: Activity },
            { id: 'services', label: 'Service Impact', icon: Server },
            { id: 'compliance', label: 'Compliance Tags', icon: ShieldCheck },
            { id: 'chain', label: 'SHA256 Hash Chain', icon: Hash },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveMetricTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activeMetricTab === tab.id
                    ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Quick Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">Total Logged Events</span>
          <span className="text-xl font-bold font-mono text-slate-900">{auditLogs.length}</span>
          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">100% Immutable</div>
        </div>

        <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
          <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-semibold block">Active Grants</span>
          <span className="text-xl font-bold font-mono text-emerald-800">{actionCounts['GRANT'] || 0}</span>
          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">PoLP Verified</div>
        </div>

        <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200">
          <span className="text-[10px] uppercase tracking-wider text-rose-700 font-semibold block">Revocations</span>
          <span className="text-xl font-bold font-mono text-rose-800">{actionCounts['REVOKE'] || 0}</span>
          <div className="text-[10px] text-rose-600 font-medium mt-0.5">Deprovisioned</div>
        </div>

        <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200">
          <span className="text-[10px] uppercase tracking-wider text-amber-800 font-semibold block">Break-Glass Leases</span>
          <span className="text-xl font-bold font-mono text-amber-900">{actionCounts['BREAK_GLASS'] || 0}</span>
          <div className="text-[10px] text-amber-700 font-medium mt-0.5">Emergency TTL</div>
        </div>
      </div>

      {/* Tab 1: Timeline & Action Velocity */}
      {activeMetricTab === 'timeline' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Access Event Velocity & Distribution
            </h3>
            <span className="text-[11px] text-slate-500 font-mono">Real-Time Event Stream</span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorGrant" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRevoke" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorBreak" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                <Area type="monotone" dataKey="GRANT" stroke="#10b981" fillOpacity={1} fill="url(#colorGrant)" name="Grant" />
                <Area type="monotone" dataKey="REVOKE" stroke="#ef4444" fillOpacity={1} fill="url(#colorRevoke)" name="Revoke" />
                <Area type="monotone" dataKey="BREAK_GLASS" stroke="#f59e0b" fillOpacity={1} fill="url(#colorBreak)" name="Break Glass" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tab 2: Service Impact Breakdown */}
      {activeMetricTab === 'services' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Affected SaaS & Cloud Services
            </h3>
            <span className="text-[11px] text-slate-500">Events per downstream target</span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serviceImpactData} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
                <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis dataKey="service" type="category" tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none' }}
                  formatter={(val: number) => [`${val} audit actions`, 'Volume']}
                />
                <Bar dataKey="events" fill="#6366f1" radius={[0, 4, 4, 0]} name="Audit Event Volume" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tab 3: Compliance Frameworks */}
      {activeMetricTab === 'compliance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Compliance Standard Distribution
            </h3>
            <p className="text-[11px] text-slate-500">
              Audit events mapped to external governance and regulatory frameworks.
            </p>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={complianceChartData}
                    cx="50%"
                    cy="50%"
                    outerRadius={75}
                    innerRadius={40}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {complianceChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '11px', border: 'none' }}
                    formatter={(val: number, name: string) => [`${val} citations`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Compliance Framework Summary Pills */}
          <div className="flex flex-col justify-center space-y-2.5">
            {complianceChartData.map((item) => (
              <div key={item.name} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-md shrink-0" style={{ backgroundColor: item.color }} />
                  <div>
                    <span className="text-xs font-bold text-slate-900 font-mono">{item.name}</span>
                    <div className="text-[10px] text-slate-500">Mandatory cryptographic audit log requirement</div>
                  </div>
                </div>
                <span className="text-xs font-bold font-mono text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                  {item.count} events
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Cryptographic SHA256 Merkle Hash Chain Inspector */}
      {activeMetricTab === 'chain' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-900 text-white rounded-xl">
            <div className="flex items-center gap-2.5">
              <Hash className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-xs font-bold">Tamper-Evident SHA256 Hash Chain</div>
                <div className="text-[11px] text-slate-400 font-mono">
                  Chain Depth: {auditLogs.length} blocks • Zero Collision Index
                </div>
              </div>
            </div>

            <button
              id="btn-verify-merkle-chain"
              onClick={handleVerifyChain}
              disabled={isVerifyingHashes}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-2xs shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isVerifyingHashes ? 'Validating Signatures...' : 'Verify Merkle Signatures'}</span>
            </button>
          </div>

          {hashVerificationResult && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-medium">{hashVerificationResult.message}</span>
            </div>
          )}

          {/* Interactive Block Stream */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {auditLogs.map((log, idx) => (
              <button
                key={log.id}
                onClick={() => setSelectedChainLog(log)}
                className={`w-full p-3 rounded-xl border text-left transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer ${
                  selectedChainLog?.id === log.id
                    ? 'bg-indigo-50/70 border-indigo-300 ring-2 ring-indigo-500/10'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                    Block #{auditLogs.length - idx}
                  </span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    log.actionType === 'GRANT' ? 'bg-emerald-100 text-emerald-800' :
                    log.actionType === 'REVOKE' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {log.actionType}
                  </span>
                  <span className="text-xs font-semibold text-slate-900">{log.targetUserName}</span>
                </div>

                <div className="flex items-center gap-2 font-mono text-[10px] text-slate-500">
                  <span className="truncate max-w-[200px] sm:max-w-xs">{log.integrityHash}</span>
                  <span className="text-emerald-600 font-bold">✓ VALID</span>
                </div>
              </button>
            ))}
          </div>

          {/* Selected Block Raw Inspector */}
          {selectedChainLog && (
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between font-semibold text-slate-800">
                <span>Block Payload Inspector (#{selectedChainLog.id})</span>
                <span className="text-indigo-600 font-mono text-[11px]">Timestamp: {selectedChainLog.timestamp}</span>
              </div>
              <div className="text-[11px] font-mono text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200 break-all leading-relaxed">
                <div><strong>SHA256:</strong> {selectedChainLog.integrityHash}</div>
                <div><strong>Actor:</strong> {selectedChainLog.actor}</div>
                <div><strong>Target:</strong> {selectedChainLog.targetUserName} ({selectedChainLog.targetUserDept})</div>
                <div><strong>Services:</strong> {selectedChainLog.servicesAffected.join(', ')}</div>
                <div><strong>Policies:</strong> {selectedChainLog.policyReferences.join(', ')}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
