import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Circle,
  ClipboardList,
  Cpu,
  Download,
  ExternalLink,
  Globe2,
  KeyRound,
  Plus,
  Server,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { EsimProfileBuilderTab } from './EsimProfileBuilderTab';
import type {
  GovAccountScope,
  GovProvisioningSnapshot,
  ProvisioningStatus,
  SimType,
} from '../utils/govProvisioningCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import { subscribeUnifiedStream } from '../utils/unifiedStreamClient';

export interface GovProvisioningServerPanelProps {
  onSyncUpdates?: (payload: { unifiedServer?: UnifiedServerSnapshot }) => void;
}

type PanelTab = 'queue' | 'esim' | 'accounts' | 'adapters' | 'audit';

const SCOPE_LABELS: Record<GovAccountScope, string> = {
  'us-federal': 'US Federal',
  'us-state-local': 'US State / Local',
  'international-gov': 'International Gov',
  enterprise: 'Enterprise / Corporate',
};

const STATUS_BADGE: Record<ProvisioningStatus, { label: string; className: string }> = {
  draft: {
    label: 'Draft',
    className: 'border-slate-700 bg-slate-900 text-slate-300',
  },
  'compliance-review': {
    label: 'Compliance Review',
    className: 'border-amber-700/60 bg-amber-950/50 text-amber-300',
  },
  'ready-for-carrier': {
    label: 'Ready for Carrier',
    className: 'border-sky-700/60 bg-sky-950/50 text-sky-300',
  },
  'carrier-handoff-exported': {
    label: 'Exported Handoff',
    className: 'border-emerald-700/60 bg-emerald-950/50 text-emerald-300',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'border-rose-700/60 bg-rose-950/50 text-rose-300',
  },
};

export const GovProvisioningServerPanel: React.FC<GovProvisioningServerPanelProps> = ({
  onSyncUpdates,
}) => {
  const [snap, setSnap] = useState<GovProvisioningSnapshot | null>(null);
  const [tab, setTab] = useState<PanelTab>('queue');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Organization account form
  const [orgName, setOrgName] = useState('');
  const [orgCountry, setOrgCountry] = useState('US');
  const [orgScope, setOrgScope] = useState<GovAccountScope>('international-gov');
  const [orgContractRef, setOrgContractRef] = useState('');
  const [orgCompliance, setOrgCompliance] = useState('KYC / Local Telecom Review');
  const [orgRole, setOrgRole] = useState('Telecom Administrator');

  // Activation request form
  const [reqAccountId, setReqAccountId] = useState('');
  const [reqModel, setReqModel] = useState('Samsung Galaxy A37 5G (SM-A376U)');
  const [reqSimType, setReqSimType] = useState<SimType>('esim');
  const [reqAdapterId, setReqAdapterId] = useState('adapter-gsma-smdp');
  const [reqImei, setReqImei] = useState('');
  const [reqNotes, setReqNotes] = useState('');

  const applySnapshot = useCallback((next: GovProvisioningSnapshot) => {
    setSnap(next);
    setReqAccountId((prev) => {
      if (prev && next.accounts.some((a) => a.id === prev)) return prev;
      return next.accounts[0]?.id || '';
    });
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/gov-provisioning/status', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not load provisioning server status.');
      }
      applySnapshot(data.govProvisioning);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach provisioning server API.');
    }
  }, [applySnapshot]);

  useEffect(() => {
    void loadStatus();
    const unsub = subscribeUnifiedStream('gov-provisioning', (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.adapters)) {
          applySnapshot(parsed as GovProvisioningSnapshot);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    });
    return () => {
      unsub();
    };
  }, [applySnapshot, loadStatus]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) {
      setErrorMsg('Enter an organization or agency name.');
      return;
    }
    setBusy('account');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/gov-provisioning/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: orgName.trim(),
          countryCode: orgCountry.trim().toUpperCase(),
          scope: orgScope,
          contractRef: orgContractRef.trim(),
          complianceFramework: orgCompliance.trim(),
          contactRole: orgRole.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not create organization account.');
      }
      applySnapshot(data.govProvisioning);
      if (data.account?.id) setReqAccountId(data.account.id);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
      setOrgName('');
      setOrgContractRef('');
      setNotice(`Added organization account "${data.account.name}" (${data.account.countryCode}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Account creation failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    setBusy(`del-org-${id}`);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/gov-provisioning/accounts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not remove account.');
      applySnapshot(data.govProvisioning);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleQueueRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqAccountId) {
      setErrorMsg('Create or select an organization account before queuing a device.');
      setTab('accounts');
      return;
    }
    setBusy('req');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/gov-provisioning/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: reqAccountId,
          deviceModel: reqModel.trim(),
          simType: reqSimType,
          carrierAdapterId: reqAdapterId,
          imei: reqImei.trim(),
          notes: reqNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not queue request.');
      applySnapshot(data.govProvisioning);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
      setReqImei('');
      setReqNotes('');
      setNotice('Activation request queued under compliance review. Any IMEI was masked & hashed server-side.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to queue request.');
    } finally {
      setBusy(null);
    }
  };

  const handleStatusChange = async (id: string, status: ProvisioningStatus) => {
    setBusy(`st-${id}`);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/gov-provisioning/requests/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Status update failed.');
      applySnapshot(data.govProvisioning);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update request status.');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteRequest = async (id: string) => {
    setBusy(`del-req-${id}`);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/gov-provisioning/requests/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed.');
      applySnapshot(data.govProvisioning);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete request.');
    } finally {
      setBusy(null);
    }
  };

  if (!snap) {
    return (
      <section
        data-testid="gov-provisioning-panel"
        className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 text-xs text-slate-400"
      >
        Loading B2G &amp; International Cellular Provisioning Server…
      </section>
    );
  }

  return (
    <section
      data-testid="gov-provisioning-panel"
      className="rounded-xl border border-indigo-700/50 bg-slate-950/70 p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 text-indigo-300 font-semibold">
              <Server className="w-3.5 h-3.5" />
              WORKFLOW SERVER · {snap.apiBasePath}/*
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-300 tabular-nums">
              {snap.metrics.totalAccounts} org(s) ({snap.metrics.internationalAccounts} intl)
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400 tabular-nums">
              {snap.metrics.totalRequests} queued · {snap.adapters.length} adapter slots
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-white">
            B2G &amp; International Cellular Provisioning Server
          </h3>
          <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
            Company-facing intake, compliance review queue, carrier/MVNO adapter registry, and
            formula-safe CSV handoff export for domestic and international government accounts under{' '}
            <span className="text-slate-200 font-medium">{snap.companyName}</span>.
          </p>
        </div>

        <a
          href="/api/gov-provisioning/export.csv"
          download="b2g-provisioning-batch.csv"
          className="px-3.5 py-2 text-xs font-medium rounded-lg border border-indigo-600/70 bg-indigo-950/60 hover:bg-indigo-900/60 text-indigo-200 inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Carrier CSV</span>
        </a>
      </div>

      {/* Prominent Honest Regulatory / Carrier Boundary Notice */}
      {tab !== 'esim' && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-700/50 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <p className="leading-relaxed">{snap.regulatoryNotice}</p>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          data-testid="gov-prov-tab-queue"
          onClick={() => setTab('queue')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'queue'
              ? 'border-indigo-500/70 bg-indigo-950/70 text-indigo-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Activation Queue ({snap.metrics.totalRequests})</span>
        </button>

        <button
          type="button"
          data-testid="gov-prov-tab-esim"
          onClick={() => setTab('esim')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'esim'
              ? 'border-indigo-500/70 bg-indigo-950/70 text-indigo-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>eSIM Spec Builder</span>
        </button>

        <button
          type="button"
          data-testid="gov-prov-tab-accounts"
          onClick={() => setTab('accounts')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'accounts'
              ? 'border-indigo-500/70 bg-indigo-950/70 text-indigo-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Gov &amp; Org Accounts ({snap.metrics.totalAccounts})</span>
        </button>

        <button
          type="button"
          data-testid="gov-prov-tab-adapters"
          onClick={() => setTab('adapters')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'adapters'
              ? 'border-indigo-500/70 bg-indigo-950/70 text-indigo-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Globe2 className="w-3.5 h-3.5" />
          <span>Carrier Adapters ({snap.adapters.length})</span>
        </button>

        <button
          type="button"
          data-testid="gov-prov-tab-audit"
          onClick={() => setTab('audit')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'audit'
              ? 'border-indigo-500/70 bg-indigo-950/70 text-indigo-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Audit Ledger ({snap.metrics.auditEntries})</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-700/50 bg-emerald-950/35 px-3.5 py-2 text-xs text-emerald-200">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-rose-700/60 bg-rose-950/40 px-3.5 py-2 text-xs text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {/* TAB 1: ACTIVATION REQUEST QUEUE */}
      {tab === 'queue' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <form
            onSubmit={handleQueueRequest}
            className="xl:col-span-5 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-white">Queue Device Activation Request</div>
            <select
              value={reqAccountId}
              onChange={(e) => setReqAccountId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">
                {snap.accounts.length === 0
                  ? 'Add an organization account first…'
                  : 'Select organization account…'}
              </option>
              {snap.accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.countryCode} · {SCOPE_LABELS[acc.scope]})
                </option>
              ))}
            </select>

            <input
              type="text"
              value={reqModel}
              onChange={(e) => setReqModel(e.target.value)}
              placeholder="Device model"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={reqSimType}
                onChange={(e) => setReqSimType(e.target.value as SimType)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="esim">eSIM Profile</option>
                <option value="physical-sim">Physical SIM</option>
                <option value="dual-sim">Dual SIM (eSIM + pSIM)</option>
              </select>

              <select
                value={reqAdapterId}
                onChange={(e) => setReqAdapterId(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {snap.adapters.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="password"
              autoComplete="off"
              value={reqImei}
              onChange={(e) => setReqImei(e.target.value)}
              placeholder="15-digit IMEI (optional — masked & hashed)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />

            <input
              type="text"
              value={reqNotes}
              onChange={(e) => setReqNotes(e.target.value)}
              placeholder="PO / ticket / compliance notes"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={busy === 'req'}
              className="w-full py-2 text-xs font-medium rounded-lg border border-indigo-600/70 bg-indigo-950/70 hover:bg-indigo-900/70 text-indigo-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{busy === 'req' ? 'Queuing…' : 'Queue Activation Request'}</span>
            </button>
          </form>

          <div className="xl:col-span-7 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-white">Provisioning Queue</div>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {snap.metrics.readyForCarrierCount} ready · {snap.metrics.complianceReviewCount} review
              </span>
            </div>

            {snap.requests.length === 0 ? (
              <div className="rounded border border-dashed border-slate-700/80 bg-slate-950/50 px-4 py-8 text-center text-xs text-slate-400">
                No activation requests queued yet. Add a government or enterprise account under{' '}
                <span className="text-indigo-300 font-medium">Gov &amp; Org Accounts</span> first.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {[...snap.requests].reverse().map((req) => (
                  <div
                    key={req.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase">
                        <span className="text-indigo-300">{req.countryCode}</span>
                        <span className="text-slate-400">{req.simType}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] normal-case ${
                            STATUS_BADGE[req.status].className
                          }`}
                        >
                          {STATUS_BADGE[req.status].label}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-white truncate">
                        {req.accountName} — {req.deviceModel}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {req.carrierAdapterName}
                        {req.maskedImei ? ` · ${req.maskedImei} (#${req.imeiFingerprint})` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        value={req.status}
                        onChange={(e) =>
                          void handleStatusChange(req.id, e.target.value as ProvisioningStatus)
                        }
                        disabled={busy === `st-${req.id}`}
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 cursor-pointer"
                      >
                        <option value="draft">Draft</option>
                        <option value="compliance-review">Compliance Review</option>
                        <option value="ready-for-carrier">Ready for Carrier</option>
                        <option value="carrier-handoff-exported">Exported Handoff</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        type="button"
                        aria-label={`Delete ${req.id}`}
                        onClick={() => void handleDeleteRequest(req.id)}
                        className="p-1.5 rounded border border-slate-800 hover:border-rose-700/60 hover:bg-rose-950/40 text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: eSIM SPECIFICATION BUILDER */}
      {tab === 'esim' && <EsimProfileBuilderTab />}

      {/* TAB 2: GOV & ORG ACCOUNTS */}
      {tab === 'accounts' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <form
            onSubmit={handleCreateAccount}
            className="xl:col-span-5 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-white">Register Organization / Agency Account</div>
            <input
              type="text"
              data-testid="gov-prov-org-name"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Agency or company name"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={2}
                value={orgCountry}
                onChange={(e) => setOrgCountry(e.target.value.toUpperCase())}
                placeholder="ISO-2 (US, UK, CA)"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <select
                value={orgScope}
                onChange={(e) => setOrgScope(e.target.value as GovAccountScope)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="us-federal">US Federal</option>
                <option value="us-state-local">US State / Local</option>
                <option value="international-gov">International Gov</option>
                <option value="enterprise">Enterprise / Corporate</option>
              </select>
            </div>
            <input
              type="text"
              value={orgContractRef}
              onChange={(e) => setOrgContractRef(e.target.value)}
              placeholder="Contract / PO reference (optional)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={orgCompliance}
                onChange={(e) => setOrgCompliance(e.target.value)}
                placeholder="Compliance checklist"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                value={orgRole}
                onChange={(e) => setOrgRole(e.target.value)}
                placeholder="Contact role"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              data-testid="gov-prov-org-submit"
              disabled={busy === 'account'}
              className="w-full py-2 text-xs font-medium rounded-lg border border-indigo-600/70 bg-indigo-950/70 hover:bg-indigo-900/70 text-indigo-200 cursor-pointer"
            >
              {busy === 'account' ? 'Saving…' : 'Create Organization Account'}
            </button>
          </form>

          <div className="xl:col-span-7 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3">
            <div className="text-xs font-semibold text-white">Registered Accounts</div>
            {snap.accounts.length === 0 ? (
              <div className="rounded border border-dashed border-slate-700/80 bg-slate-950/50 px-4 py-8 text-center text-xs text-slate-400">
                No government or enterprise accounts registered yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {snap.accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase">
                        <span className="text-indigo-300">{acc.countryCode}</span>
                        <span className="text-slate-400">{SCOPE_LABELS[acc.scope]}</span>
                        {acc.contractRef && (
                          <span className="text-emerald-300">{acc.contractRef}</span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-white">{acc.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {acc.complianceFramework} · {acc.contactRole}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${acc.name}`}
                      onClick={() => void handleDeleteAccount(acc.id)}
                      className="p-1.5 rounded border border-slate-800 hover:border-rose-700/60 hover:bg-rose-950/40 text-slate-400 hover:text-rose-300 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CARRIER ADAPTER SLOTS & CREDENTIAL READINESS */}
      {tab === 'adapters' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-200">
              <KeyRound className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>
                Server Env Readiness:{' '}
                <strong className="font-mono text-white tabular-nums">
                  {snap.metrics?.envConfiguredAdapters ?? 0}/{snap.adapters.length}
                </strong>{' '}
                adapter(s) configured via server-side environment variables
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Read-only check · never shows secret values
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {snap.adapters.map((adapter) => {
              const readiness = snap.adapterReadiness?.find((r) => r.adapterId === adapter.id);
              const configuredCount = readiness?.configuredCount ?? 0;
              const requiredCount = readiness?.requiredCount ?? adapter.requiredEnvVars?.length ?? 0;
              const isEnvConfigured = readiness?.status === 'env-configured';
              const configuredSet = new Set(readiness?.configuredVars ?? []);
              const envKeys = adapter.requiredEnvVars ?? [];

              return (
                <div
                  key={adapter.id}
                  data-testid={`gov-adapter-card-${adapter.id}`}
                  className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">{adapter.name}</div>
                      <div className="text-[11px] font-mono text-indigo-300 mt-0.5">
                        {adapter.region} · {adapter.protocol}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-mono shrink-0 ${
                        isEnvConfigured
                          ? 'border-sky-700/60 bg-sky-950/50 text-sky-300'
                          : 'border-amber-700/50 bg-amber-950/40 text-amber-300'
                      }`}
                    >
                      {isEnvConfigured ? 'Env Set (Untested)' : 'Credentials Required'}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {adapter.onboardingStep || adapter.notes}
                  </p>

                  {envKeys.length > 0 && (
                    <div className="rounded border border-slate-800/90 bg-slate-950/70 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wide text-slate-400">
                        <span>Server Env Vars</span>
                        <span className="tabular-nums text-slate-300">
                          {configuredCount}/{requiredCount} set
                        </span>
                      </div>
                      <ul className="space-y-1">
                        {envKeys.map((key) => {
                          const isSet = configuredSet.has(key);
                          return (
                            <li
                              key={key}
                              className="flex items-center gap-1.5 text-[10px] font-mono min-w-0"
                            >
                              {isSet ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                              ) : (
                                <Circle className="w-3 h-3 text-slate-600 shrink-0" />
                              )}
                              <span
                                className={`truncate ${
                                  isSet ? 'text-emerald-300' : 'text-slate-400'
                                }`}
                                title={key}
                              >
                                {key}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  <div className="mt-auto pt-1 flex items-center justify-between gap-2 border-t border-slate-800/70">
                    {adapter.portalUrl ? (
                      <a
                        href={adapter.portalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-300 hover:text-indigo-200 transition-colors"
                      >
                        <span>{adapter.portalLabel}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-400">{adapter.portalLabel}</span>
                    )}
                    <span className="text-[10px] font-mono text-slate-500">untested</span>
                  </div>
                </div>
              );
            })}
          </div>

          {snap.onboardingChecklist && snap.onboardingChecklist.length > 0 && (
            <div
              data-testid="gov-onboarding-checklist"
              className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="text-xs font-semibold text-white">
                  Company Credential Onboarding Checklist
                </div>
                <span className="text-[11px] text-slate-400">
                  Configure real carrier-issued values in server Secrets only
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {snap.onboardingChecklist.map((step) => (
                  <div
                    key={step.id}
                    className="rounded border border-slate-800 bg-slate-950/60 p-3 space-y-1"
                  >
                    <div className="text-xs font-medium text-indigo-200">{step.title}</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{step.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: HASH-CHAINED AUDIT LEDGER */}
      {tab === 'audit' && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-white">SHA-256 Hash-Chained Audit Ledger</div>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {snap.metrics.auditEntries} event(s)
            </span>
          </div>
          {snap.auditLog.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center">
              Audit events will appear here automatically as accounts and requests are managed.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1 font-mono text-[11px]">
              {[...snap.auditLog].reverse().map((entry) => (
                <div
                  key={entry.id}
                  className="rounded border border-slate-800 bg-slate-950/70 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                >
                  <div className="min-w-0">
                    <span className="text-indigo-400">#{entry.seq}</span>{' '}
                    <span className="text-amber-300">{entry.action}</span>{' '}
                    <span className="text-slate-300">{entry.detail}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 shrink-0">
                    hash {entry.entryHash}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
