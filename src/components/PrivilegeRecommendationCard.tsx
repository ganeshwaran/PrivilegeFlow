import React, { useState } from 'react';
import { 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Lock, 
  Layers, 
  Eye, 
  ArrowRight, 
  Server, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { PrivilegeRecommendation, PrivilegeDiffItem, ServiceName } from '../types.js';

interface PrivilegeRecommendationCardProps {
  recommendation: PrivilegeRecommendation;
  onApprove: (recommendationId: string, durationHours: number | null, justification: string) => Promise<void>;
  isExecuted?: boolean;
  executedAuditId?: string;
}

export const PrivilegeRecommendationCard: React.FC<PrivilegeRecommendationCardProps> = ({
  recommendation,
  onApprove,
  isExecuted = false,
  executedAuditId
}) => {
  const [selectedDuration, setSelectedDuration] = useState<number | null>(recommendation.defaultDurationHours);
  const [justificationText, setJustificationText] = useState<string>(recommendation.suggestedJustification || '');
  const [isPolicyExpanded, setIsPolicyExpanded] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [executedSuccess, setExecutedSuccess] = useState<boolean>(isExecuted);

  const { targetUser, proposedChanges, policyCitations, riskAssessment, actionType } = recommendation;

  const handleConfirmClick = async () => {
    setIsSubmitting(true);
    try {
      await onApprove(recommendation.id, selectedDuration, justificationText);
      setExecutedSuccess(true);
      
      // Trigger subtle celebration confetti
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#4f46e5', '#10b981', '#6366f1']
        });
      } catch (e) {
        // Safe fallback if canvas not available
      }
    } catch (err) {
      console.error('Approval failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getServiceBadge = (service: ServiceName) => {
    const serviceStyles: Record<ServiceName, { bg: string; text: string; border: string }> = {
      'Workday': { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
      'Okta': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
      'Snowflake': { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
      'AWS IAM': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
      'GitHub Enterprise': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
      'Salesforce': { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
    };

    const style = serviceStyles[service] || { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' };

    return (
      <span className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md border ${style.bg} ${style.text} ${style.border}`}>
        <Server className="w-3 h-3" />
        {service}
      </span>
    );
  };

  const getActionBadge = () => {
    if (actionType === 'GRANT') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          GRANT ACCESS
        </span>
      );
    }
    if (actionType === 'REVOKE') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
          <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
          REVOKE ACCESS
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3.5 h-3.5 text-amber-600" />
        BREAK-GLASS ELEVATION
      </span>
    );
  };

  return (
    <div id={`rec-card-${recommendation.id}`} className="my-4 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden transition-all">
      {/* Header with Target User & Action Status */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-50 to-indigo-50/30 border-b border-slate-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={targetUser.avatar}
              alt={targetUser.name}
              className="w-12 h-12 rounded-xl object-cover ring-2 ring-white shadow-2xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">{targetUser.name}</h3>
                <span className="text-xs px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 font-medium">
                  {targetUser.department}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {targetUser.title} • Clearance: <span className="font-medium text-slate-700">{targetUser.securityClearance}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {getActionBadge()}
            {executedSuccess && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-600 text-white shadow-2xs">
                <Check className="w-3.5 h-3.5" />
                PROVISIONED
              </span>
            )}
          </div>
        </div>

        {/* Intent Summary */}
        <div className="mt-3 text-xs text-slate-700 bg-white/90 p-2.5 rounded-xl border border-slate-200/60 font-medium">
          <span className="text-slate-400 font-mono text-[10px] uppercase mr-1.5">Intent:</span>
          {recommendation.intentSummary}
        </div>
      </div>

      {/* Proposed Entitlements Diff Table */}
      <div className="p-4 sm:p-5 border-b border-slate-200/80">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            Recommended Privilege Configuration Diff
          </h4>
          <span className="text-[11px] font-medium text-slate-500">
            {proposedChanges.length} service entitlement(s)
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-[10px] border-b border-slate-200">
              <tr>
                <th className="py-2 px-3">Service</th>
                <th className="py-2 px-3">Resource & Privilege</th>
                <th className="py-2 px-3">Scope / Masking</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {proposedChanges.map((item: PrivilegeDiffItem, index: number) => (
                <tr key={index} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {getServiceBadge(item.service)}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{item.privilegeName}</div>
                    <div className="text-[11px] font-mono text-slate-500">{item.resourceName}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-[11px] text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md font-medium inline-block">
                      {item.scope}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                      item.permissionType === 'Masked_Read' ? 'bg-indigo-50 text-indigo-700' :
                      item.permissionType === 'Read' ? 'bg-slate-100 text-slate-700' :
                      item.permissionType === 'BreakGlass' ? 'bg-amber-50 text-amber-800' :
                      'bg-purple-50 text-purple-700'
                    }`}>
                      {item.permissionType}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                      item.action === 'ADD' ? 'text-emerald-700 bg-emerald-50' :
                      item.action === 'REMOVE' ? 'text-rose-700 bg-rose-50' :
                      'text-amber-800 bg-amber-50'
                    }`}>
                      {item.action === 'ADD' ? '+ GRANT' : item.action === 'REMOVE' ? '- REVOKE' : '⏱ ELEVATE'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Principle of Least Privilege & Ground Truth Policy Citations */}
      <div className="p-4 sm:p-5 bg-slate-50/50 border-b border-slate-200/80 space-y-3">
        {/* PoLP Metric Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <div className="text-xs font-semibold text-slate-900">Principle of Least Privilege (PoLP) Verified</div>
              <div className="text-[11px] text-slate-500">
                Administrative and payroll disbursement write-access explicitly blocked to prevent SOX-404 conflicts.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-center">
            <div className="text-right">
              <span className="text-sm font-bold text-emerald-700">{riskAssessment.leastPrivilegeAdherence}%</span>
              <div className="text-[10px] text-slate-400 uppercase font-mono">Adherence</div>
            </div>
          </div>
        </div>

        {/* Policy Citations Dropdown */}
        {policyCitations && policyCitations.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <button
              onClick={() => setIsPolicyExpanded(!isPolicyExpanded)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-semibold text-slate-800">
                  Governing Policy Ground Truth ({policyCitations[0].policyCode})
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-50 text-indigo-700 font-mono">
                  {policyCitations[0].complianceTags.join(' • ')}
                </span>
              </div>
              <div className="flex items-center gap-1 text-slate-400 text-xs">
                <span>{isPolicyExpanded ? 'Hide policy text' : 'View policy snippet'}</span>
                {isPolicyExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>

            {isPolicyExpanded && (
              <div className="p-3.5 pt-0 text-xs text-slate-600 border-t border-slate-100 bg-slate-50/50 space-y-2">
                <div className="font-semibold text-slate-800">{policyCitations[0].policyTitle}</div>
                <p className="text-[11px] leading-relaxed text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                  "{policyCitations[0].snippet}"
                </p>
                <div className="flex items-center gap-2 text-[11px] text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{policyCitations[0].enforcementNotice}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Controls: Duration, Justification, and Confirmation */}
      {!executedSuccess ? (
        <div className="p-4 sm:p-5 bg-white space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Lease Duration Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                Access Expiration (Time-To-Live)
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: '8 Hours', value: 8 },
                  { label: '24 Hours', value: 24 },
                  { label: '30 Days', value: 720 },
                  { label: 'Permanent', value: null }
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSelectedDuration(opt.value)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-medium text-center border transition-all ${
                      selectedDuration === opt.value
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Justification Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                Audit Justification Note
              </label>
              <input
                type="text"
                value={justificationText}
                onChange={(e) => setJustificationText(e.target.value)}
                placeholder="Enter justification for audit trail..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50/50"
              />
            </div>
          </div>

          {/* Action Confirmation Buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
              <span>Sara Chen (IT Admin) authenticated • Action will push to live SaaS APIs</span>
            </div>

            <button
              id={`btn-approve-provision-${recommendation.id}`}
              onClick={handleConfirmClick}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-sm hover:shadow transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Provisioning Downstream...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{actionType === 'REVOKE' ? 'Confirm Deprovisioning' : 'Approve & Provision Access'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 bg-emerald-50/40 border-t border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-emerald-900">
                Access Privileges Successfully Configured & Active
              </div>
              <div className="text-[11px] text-emerald-700">
                Pushed to Workday, Okta & Snowflake • Immutable Audit Log generated.
              </div>
            </div>
          </div>

          {executedAuditId && (
            <div className="text-[11px] font-mono bg-white px-2.5 py-1 rounded-md border border-emerald-200 text-emerald-800 shadow-2xs">
              Audit ID: <span className="font-bold">{executedAuditId}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
