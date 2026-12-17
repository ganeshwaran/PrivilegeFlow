import React, { useState } from 'react';
import { X, Building2, ShieldCheck } from 'lucide-react';
import { ComplianceTag } from '../types.js';

interface CreateTenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (tenantId: string) => Promise<void>;
}

const ALL_COMPLIANCE: ComplianceTag[] = ['SOC2-Type2', 'SOX-404', 'HIPAA', 'GDPR-Art32', 'ISO-27001', 'PCI-DSS'];

export const CreateTenantModal: React.FC<CreateTenantModalProps> = ({
  isOpen,
  onClose,
  onCreated
}) => {
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Financial Services & FinTech');
  const [primaryDomain, setPrimaryDomain] = useState('');
  const [tier, setTier] = useState<'Enterprise' | 'Regulated Enterprise' | 'Scale'>('Enterprise');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminRole, setAdminRole] = useState('IT & Security Administrator');
  const [complianceFrameworks, setComplianceFrameworks] = useState<ComplianceTag[]>(['SOC2-Type2', 'ISO-27001']);
  const [enforcementMode, setEnforcementMode] = useState<'ENFORCE' | 'PERMISSIVE_AUDIT'>('ENFORCE');
  const [seedStarterPolicy, setSeedStarterPolicy] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleCompliance = (tag: ComplianceTag) => {
    setComplianceFrameworks(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim() || !adminName.trim() || !adminEmail.trim()) {
      setErrorMsg('Customer name, administrator name, and administrator email are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          industry: industry.trim(),
          primaryDomain:
            primaryDomain.trim() ||
            `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
          tier,
          adminName: adminName.trim(),
          adminEmail: adminEmail.trim(),
          adminRole: adminRole.trim(),
          complianceFrameworks: complianceFrameworks.length ? complianceFrameworks : ['SOC2-Type2'],
          enforcementMode,
          seedStarterPolicy
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to provision tenant');
      }

      await onCreated(data.tenant.id);
      setName('');
      setPrimaryDomain('');
      setAdminName('');
      setAdminEmail('');
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to create customer tenant');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Provision New Customer Tenant</h2>
              <p className="text-xs text-slate-500">Creates isolated PIP, PDP, PEP API key, RAG vector index, and audit chain</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Organization Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Meridian Aerospace"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Corporate Domain</label>
              <input
                type="text"
                value={primaryDomain}
                onChange={(e) => setPrimaryDomain(e.target.value)}
                placeholder="e.g. meridian-aero.com"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Industry Vertical</label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tenant Isolation Tier</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Enterprise">Enterprise</option>
                <option value="Regulated Enterprise">Regulated Enterprise</option>
                <option value="Scale">Scale</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tenant Admin Name</label>
              <input
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="e.g. Jordan Blake"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="jordan@meridian.com"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Role</label>
              <input
                type="text"
                value={adminRole}
                onChange={(e) => setAdminRole(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700 mb-2">Mandated Compliance Frameworks</label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_COMPLIANCE.map((tag) => {
                const active = complianceFrameworks.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleCompliance(tag)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Default PEP Runtime Mode</label>
              <select
                value={enforcementMode}
                onChange={(e) => setEnforcementMode(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ENFORCE">ENFORCE (Block policy violations)</option>
                <option value="PERMISSIVE_AUDIT">PERMISSIVE_AUDIT (Log shadow violations)</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={seedStarterPolicy}
                  onChange={(e) => setSeedStarterPolicy(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Initialize baseline PoLP security policy in PDP</span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Provisioning Tenant...' : 'Provision Customer Tenant'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
