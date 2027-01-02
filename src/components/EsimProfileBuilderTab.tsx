import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  Plus,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ESIM_HONEST_NOTICE,
  type EsimPlanType,
  type EsimProfileSpecRecord,
  type EsimStandard,
  type LpaParseResult,
  normalizeEidDigits,
  parseCarrierLpaString,
  validateEidMod97,
} from '../utils/esimProfileCore';

const PLAN_LABELS: Record<EsimPlanType, string> = {
  'voice-data': 'Voice + Data',
  'data-only': 'Data Only',
  'public-safety': 'Public Safety / FirstNet',
  'iot-m2m': 'IoT / M2M',
  'intl-roaming': 'International Roaming',
};

const STANDARD_LABELS: Record<EsimStandard, string> = {
  'sgp22-consumer': 'SGP.22 (Consumer)',
  'sgp32-iot': 'SGP.32 (IoT)',
};

export const EsimProfileBuilderTab: React.FC = () => {
  const [profiles, setProfiles] = useState<EsimProfileSpecRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Spec form
  const [label, setLabel] = useState('');
  const [deviceModel, setDeviceModel] = useState('Samsung Galaxy A37 5G (SM-A376U)');
  const [standard, setStandard] = useState<EsimStandard>('sgp22-consumer');
  const [carrierName, setCarrierName] = useState('');
  const [countryCode, setCountryCode] = useState('US');
  const [planType, setPlanType] = useState<EsimPlanType>('voice-data');
  const [apn, setApn] = useState('');
  const [roamingEnabled, setRoamingEnabled] = useState(false);
  const [eidInput, setEidInput] = useState('');
  const [notes, setNotes] = useState('');

  // Standalone LPA syntax checker (client-side only; never transmitted or fabricated)
  const [lpaInput, setLpaInput] = useState('');
  const [lpaResult, setLpaResult] = useState<LpaParseResult | null>(null);

  const loadProfiles = useCallback(async () => {
    try {
      const res = await fetch('/api/gov-provisioning/esim-profiles', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not load saved eSIM specifications.');
      }
      setProfiles(Array.isArray(data.profiles) ? data.profiles : []);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach eSIM spec API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const eidDigits = normalizeEidDigits(eidInput);
  const liveEidStatus =
    !eidInput.trim()
      ? null
      : eidDigits.length !== 32
        ? { ok: false, label: `${eidDigits.length}/32 digits` }
        : validateEidMod97(eidDigits)
          ? { ok: true, label: 'Mod 97-10 valid' }
          : { ok: false, label: 'Mod 97-10 checksum mismatch' };

  const handleCreateSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) {
      setErrorMsg('Enter a name for this eSIM specification (e.g., Primary Phone Line).');
      return;
    }
    if (!carrierName.trim()) {
      setErrorMsg('Enter the target carrier or MVNO name.');
      return;
    }
    if (eidInput.trim() && eidDigits.length !== 32) {
      setErrorMsg('Optional EID must be exactly 32 digits.');
      return;
    }
    setBusy('create');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/gov-provisioning/esim-profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: label.trim(),
          deviceModel: deviceModel.trim(),
          standard,
          carrierName: carrierName.trim(),
          countryCode: countryCode.trim().toUpperCase(),
          planType,
          apn: apn.trim(),
          roamingEnabled,
          eid: eidInput.trim(),
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not save eSIM specification.');
      }
      setProfiles(Array.isArray(data.profiles) ? data.profiles : []);
      setLabel('');
      setCarrierName('');
      setApn('');
      setEidInput('');
      setNotes('');
      setNotice(
        'Saved draft eSIM specification. Any EID was masked and SHA-256 hashed server-side; no live SIM profile was created.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(`del-${id}`);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/gov-provisioning/esim-profiles/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed.');
      setProfiles(Array.isArray(data.profiles) ? data.profiles : []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete specification.');
    } finally {
      setBusy(null);
    }
  };

  const handleValidateLpa = (e: React.FormEvent) => {
    e.preventDefault();
    setLpaResult(parseCarrierLpaString(lpaInput));
  };

  return (
    <div data-testid="esim-builder-tab" className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-700/50 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
        <p className="leading-relaxed">{ESIM_HONEST_NOTICE}</p>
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Spec Builder Form + Local LPA Checker */}
        <div className="xl:col-span-5 space-y-4">
          <form
            onSubmit={handleCreateSpec}
            className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Cpu className="w-4 h-4 text-indigo-400" />
                <span>New Draft eSIM Specification</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">non-live</span>
            </div>

            <input
              type="text"
              data-testid="esim-spec-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Profile label (e.g., Galaxy A37 Primary)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />

            <input
              type="text"
              value={deviceModel}
              onChange={(e) => setDeviceModel(e.target.value)}
              placeholder="Target device model"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                data-testid="esim-spec-carrier"
                value={carrierName}
                onChange={(e) => setCarrierName(e.target.value)}
                placeholder="Carrier or MVNO name"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                maxLength={2}
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                placeholder="ISO-2 (US, UK)"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={standard}
                onChange={(e) => setStandard(e.target.value as EsimStandard)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="sgp22-consumer">SGP.22 (Consumer Phone)</option>
                <option value="sgp32-iot">SGP.32 (IoT / M2M)</option>
              </select>
              <select
                value={planType}
                onChange={(e) => setPlanType(e.target.value as EsimPlanType)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="voice-data">Voice + Data</option>
                <option value="data-only">Data Only</option>
                <option value="public-safety">Public Safety / FirstNet</option>
                <option value="iot-m2m">IoT / M2M</option>
                <option value="intl-roaming">International Roaming</option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="text"
                value={apn}
                onChange={(e) => setApn(e.target.value)}
                placeholder="Requested APN (optional)"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={roamingEnabled}
                  onChange={(e) => setRoamingEnabled(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-indigo-500"
                />
                <span>Roaming</span>
              </label>
            </div>

            <div className="space-y-1">
              <input
                type="password"
                autoComplete="off"
                data-testid="esim-spec-eid"
                value={eidInput}
                onChange={(e) => setEidInput(e.target.value)}
                placeholder="32-digit EID (optional — masked & hashed)"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              {liveEidStatus && (
                <div
                  className={`inline-flex items-center gap-1 text-[11px] font-mono ${
                    liveEidStatus.ok ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {liveEidStatus.ok ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <XCircle className="w-3 h-3" />
                  )}
                  <span>{liveEidStatus.label}</span>
                </div>
              )}
            </div>

            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes for carrier order (optional)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />

            <button
              type="submit"
              data-testid="esim-spec-submit"
              disabled={busy === 'create'}
              className="w-full py-2 text-xs font-medium rounded-lg border border-indigo-600/70 bg-indigo-950/70 hover:bg-indigo-900/70 text-indigo-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{busy === 'create' ? 'Saving…' : 'Save Draft eSIM Spec'}</span>
            </button>
          </form>

          {/* Local Carrier LPA Activation String Validator */}
          <form
            onSubmit={handleValidateLpa}
            className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Verify Carrier LPA String</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">local-only</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Check the syntax of an activation string issued by a real carrier before entering it
              in your phone&apos;s SIM Manager. Checked only in your browser and never stored.
            </p>
            <input
              type="password"
              autoComplete="off"
              data-testid="esim-lpa-input"
              value={lpaInput}
              onChange={(e) => {
                setLpaInput(e.target.value);
                setLpaResult(null);
              }}
              placeholder="LPA:1$<smdp-host>$<matching-id>"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              data-testid="esim-lpa-check-btn"
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              Validate Format
            </button>
            {lpaResult && (
              <div
                data-testid="esim-lpa-result"
                className={`rounded border px-3 py-2 text-[11px] font-mono space-y-1 ${
                  lpaResult.valid
                    ? 'border-emerald-700/60 bg-emerald-950/35 text-emerald-200'
                    : 'border-rose-700/60 bg-rose-950/35 text-rose-200'
                }`}
              >
                {lpaResult.valid ? (
                  <>
                    <div>Valid GSMA SGP.22 LPA syntax</div>
                    <div className="text-emerald-300">SM-DP+ host: {lpaResult.smdpHost}</div>
                    <div>
                      Confirmation code required:{' '}
                      {lpaResult.confirmationCodeRequired ? 'Yes' : 'No'}
                    </div>
                  </>
                ) : (
                  <div>{lpaResult.error}</div>
                )}
              </div>
            )}
          </form>
        </div>

        {/* Right: Saved Draft Specs + Real Activation Guide */}
        <div className="xl:col-span-7 space-y-4">
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-white">
                Saved Draft eSIM Specifications
              </div>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {profiles.length} draft(s)
              </span>
            </div>

            {loading ? (
              <div className="text-xs text-slate-400 py-8 text-center">
                Loading saved eSIM specifications…
              </div>
            ) : profiles.length === 0 ? (
              <div className="rounded border border-dashed border-slate-700/80 bg-slate-950/50 px-4 py-8 text-center text-xs text-slate-400 space-y-1.5">
                <p>No draft eSIM specifications saved yet.</p>
                <p className="text-[11px] text-slate-500">
                  Fill out the form to save a validated specification and export a carrier handoff
                  JSON file.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[26rem] overflow-y-auto pr-1">
                {[...profiles].reverse().map((spec) => (
                  <div
                    key={spec.id}
                    data-testid={`esim-spec-card-${spec.id}`}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase">
                          <span className="px-1.5 py-0.5 rounded border border-amber-700/50 bg-amber-950/40 text-amber-300">
                            Draft Spec
                          </span>
                          <span className="text-indigo-300">{STANDARD_LABELS[spec.standard]}</span>
                          <span className="text-slate-400">{spec.countryCode}</span>
                          <span className="text-slate-400">{PLAN_LABELS[spec.planType]}</span>
                        </div>
                        <div className="text-xs font-semibold text-white">{spec.label}</div>
                        <div className="text-[11px] text-slate-400">
                          {spec.carrierName} · {spec.deviceModel}
                          {spec.apn ? ` · APN: ${spec.apn}` : ''}
                          {spec.roamingEnabled ? ' · Roaming On' : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={`/api/gov-provisioning/esim-profiles/${encodeURIComponent(spec.id)}/export.json`}
                          download={`esim-spec-${spec.id}.json`}
                          className="px-2.5 py-1.5 rounded border border-indigo-600/60 bg-indigo-950/60 hover:bg-indigo-900/60 text-indigo-200 text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <Download className="w-3 h-3" />
                          <span>JSON</span>
                        </a>
                        <button
                          type="button"
                          aria-label={`Delete ${spec.label}`}
                          disabled={busy === `del-${spec.id}`}
                          onClick={() => void handleDelete(spec.id)}
                          className="p-1.5 rounded border border-slate-800 hover:border-rose-700/60 hover:bg-rose-950/40 text-slate-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {spec.maskedEid && (
                      <div className="text-[11px] font-mono text-slate-400 flex flex-wrap items-center gap-2">
                        <span>EID: {spec.maskedEid}</span>
                        <span>(#{spec.eidFingerprint})</span>
                        {spec.eidChecksumValid !== null && (
                          <span
                            className={
                              spec.eidChecksumValid ? 'text-emerald-300' : 'text-amber-300'
                            }
                          >
                            {spec.eidChecksumValid ? 'Mod 97-10 OK' : 'Checksum mismatch'}
                          </span>
                        )}
                      </div>
                    )}

                    {spec.notes && (
                      <p className="text-[11px] text-slate-400 leading-relaxed">{spec.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-white">
              How to Activate a Real eSIM on Your Device
            </div>
            <ol className="space-y-2 text-[11px] text-slate-300 list-decimal list-inside leading-relaxed">
              <li>
                Find your device&apos;s 32-digit EID in{' '}
                <span className="font-mono text-slate-200">
                  Settings → About phone → Status information
                </span>{' '}
                (dialing <span className="font-mono text-slate-200">*#06#</span> also displays it).
              </li>
              <li>
                Order an eSIM line from a wireless carrier or MVNO that supports your device model
                and supply the EID through their secure portal.
              </li>
              <li>
                Install the real carrier-issued QR code or <span className="font-mono">LPA:1$</span>{' '}
                activation code under{' '}
                <span className="font-mono text-slate-200">
                  Settings → Connections → SIM manager → Add eSIM
                </span>
                .
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
