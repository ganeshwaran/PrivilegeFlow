import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  Server,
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
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

  const { targetUser, proposedChanges, policyCitations, riskAssessment, actionType } = recommendation;

  const initials = targetUser.name
    .split(' ')
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const affectedServicesList = Array.from(new Set(proposedChanges.map(p => p.service))).join(', ');

  const handleConfirmClick = async () => {
    setIsSubmitting(true);
    try {
      await onApprove(recommendation.id, selectedDuration, justificationText);
      setExecutedSuccess(true);

      try {
        confetti({
          particleCount: 45,
          spread: 55,
          origin: { y: 0.8 },
          colors: ['#4f46e5', '#10b981', '#6366f1']
        });
      } catch {
        // Safe fallback
      }
    } catch (err) {
      console.error('Approval failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getServiceLabel = (service: ServiceName) => (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-800">
      <Server className="w-3 h-3 text-slate-400" />
      {service}
    </span>
  );

  const getActionStatus = () => {
    if (actionType === 'GRANT') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5" />
          GRANT ACCESS
        </span>
      );
    }
    if (actionType === 'REVOKE') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
          <AlertCircle className="w-3.5 h-3.5" />
          REVOKE ACCESS
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
        <Clock className="w-3.5 h-3.5" />
        BREAK-GLASS ELEVATION
      </span>
    );
  };

  return (
    <div id={`rec-card-${recommendation.id}`} className="my-4 rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* Header with Target User & Action Status */}
      <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {targetUser.avatar && !avatarFailed ? (
              <img
                src={targetUser.avatar}
                alt={targetUser.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-11 h-11 rounded-lg object-cover border border-slate-200"
              />
            ) : (
              <div className="w-11 h-11 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 text-sm">
                <h3 className="font-semibold text-slate-900">{targetUser.name}</h3>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-xs text-slate-600">{targetUser.department}</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {targetUser.title} · Clearance: <span className="font-medium text-slate-700">{targetUser.securityClearance}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center">
            {getActionStatus()}
            {executedSuccess && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-600 text-white">
                <Check className="w-3.5 h-3.5" />
                PROVISIONED
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
          <span className="text-slate-400 font-mono text-[11px] mr-1.5">Intent:</span>
          {recommendation.intentSummary}
        </div>
      </div>

      {/* Proposed Entitlements Diff Table */}
      <div className="p-4 sm:p-5 border-b border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            Recommended Privilege Configuration Diff
          </h4>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {proposedChanges.length} entitlement(s)
          </span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-medium text-[11px] border-b border-slate-200">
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
                <tr key={index} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 whitespace-nowrap">{getServiceLabel(item.service)}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{item.privilegeName}</div>
                    <div className="text-[11px] font-mono text-slate-500">{item.resourceName}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{item.scope}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono text-indigo-700">
                    {item.permissionType}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className={`font-bold font-mono ${
                      item.action === 'ADD' ? 'text-emerald-700' :
                      item.action === 'REMOVE' ? 'text-rose-700' : 'text-amber-700'
                    }`}>
                      {item.action === 'ADD' ? '+ GRANT' : item.action === 'REMOVE' ? '- REVOKE' : 'ELEVATE'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Principle of Least Privilege & Ground Truth Policy Citations */}
      <div className="p-4 sm:p-5 bg-slate-50/50 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-white rounded-lg border border-slate-200">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-slate-900">Principle of Least Privilege (PoLP) Verified</div>
              <div className="text-[11px] text-slate-500">
                {riskAssessment.reasons[0] || 'Excess write and admin privileges excluded per tenant PDP.'}
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-sm font-bold font-mono tabular-nums text-emerald-700">
              {riskAssessment.leastPrivilegeAdherence}%
            </span>
            <div className="text-[10px] text-slate-400 font-mono">PoLP Adherence</div>
          </div>
        </div>

        {policyCitations && policyCitations.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setIsPolicyExpanded(!isPolicyExpanded)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer"
            >
              <div className="flex items-center gap-2 text-xs">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold text-slate-800">
                  Tenant PDP Ground Truth ({policyCitations[0].policyCode})
                </span>
                <span className="text-slate-400 font-mono">
                  · {policyCitations[0].complianceTags.join(' · ')}
                </span>
              </div>
              <div className="flex items-center gap-1 text-slate-500 text-xs">
                <span>{isPolicyExpanded ? 'Hide policy' : 'View policy'}</span>
                {isPolicyExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>

            {isPolicyExpanded && (
              <div className="p-3.5 text-xs text-slate-600 border-t border-slate-100 bg-slate-50 space-y-2">
                <div className="font-semibold text-slate-800">{policyCitations[0].policyTitle}</div>
                <p className="text-[11px] leading-relaxed text-slate-600 bg-white p-2.5 rounded border border-slate-200">
                  &ldquo;{policyCitations[0].snippet}&rdquo;
                </p>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{policyCitations[0].enforcementNotice}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Controls */}
      {!executedSuccess ? (
        <div className="p-4 sm:p-5 bg-white space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Access Expiration (Time-To-Live)
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: '8h', value: 8 },
                  { label: '24h', value: 24 },
                  { label: '30d', value: 720 },
                  { label: 'Perm', value: null }
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSelectedDuration(opt.value)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selectedDuration === opt.value
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Audit Justification Note
              </label>
              <input
                type="text"
                value={justificationText}
                onChange={(e) => setJustificationText(e.target.value)}
                placeholder="Enter justification for tenant audit trail..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
              <span>{recommendation.actor} · Commits to tenant directory & audit ledger</span>
            </div>

            <button
              id={`btn-approve-provision-${recommendation.id}`}
              onClick={handleConfirmClick}
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isSubmitting
                  ? 'Provisioning...'
                  : actionType === 'REVOKE'
                  ? 'Confirm Deprovisioning'
                  : 'Approve & Provision Access'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 bg-emerald-50/50 border-t border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <div className="text-xs font-bold text-emerald-900">
                Access Privileges Successfully Configured & Active
              </div>
              <div className="text-[11px] text-emerald-700">
                Pushed to {affectedServicesList || 'connected services'} · Chained to tenant audit ledger
              </div>
            </div>
          </div>

          {executedAuditId && (
            <div className="text-[11px] font-mono bg-white px-2.5 py-1 rounded border border-emerald-200 text-emerald-800">
              Audit ID: <span className="font-bold">{executedAuditId}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
