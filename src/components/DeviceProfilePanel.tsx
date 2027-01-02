import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Link2,
  Lock,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { DeviceProfileMode, DeviceProfileSnapshot } from '../utils/deviceProfileCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import { subscribeUnifiedStream } from '../utils/unifiedStreamClient';

export interface DeviceProfilePanelProps {
  onSyncUpdates?: (payload: { unifiedServer?: UnifiedServerSnapshot }) => void;
}

const MODE_META: Record<DeviceProfileMode, { label: string; className: string }> = {
  linked: {
    label: 'LINKED IN WORKSPACE',
    className: 'text-emerald-300',
  },
  standby: {
    label: 'STANDBY PROFILE',
    className: 'text-amber-300',
  },
  configured: {
    label: 'CONFIGURED',
    className: 'text-sky-300',
  },
};

export const DeviceProfilePanel: React.FC<DeviceProfilePanelProps> = ({ onSyncUpdates }) => {
  const [snap, setSnap] = useState<DeviceProfileSnapshot | null>(null);
  const [deviceName, setDeviceName] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [serialInput, setSerialInput] = useState('');
  const [imeiInput, setImeiInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applySnapshot = useCallback((next: DeviceProfileSnapshot) => {
    setSnap(next);
    setDeviceName(next.deviceName);
    setModelNumber(next.modelNumber);
    setNotesInput(next.notes);
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/device-profile/status', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not load device profile.');
      }
      applySnapshot(data.deviceProfile);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach device profile API.');
    }
  }, [applySnapshot]);

  useEffect(() => {
    void loadStatus();
    const unsub = subscribeUnifiedStream('device-profile', (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.subsystems)) {
          applySnapshot(parsed as DeviceProfileSnapshot);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    });
    return () => {
      unsub();
    };
  }, [applySnapshot, loadStatus]);

  const saveProfile = useCallback(
    async (patch: Record<string, unknown>, busyKey: string, successText?: string) => {
      setBusy(busyKey);
      setErrorMsg(null);
      setNotice(null);
      try {
        const res = await fetch('/api/device-profile/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Could not save device profile.');
        }
        applySnapshot(data.deviceProfile);
        if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
        if (successText) setNotice(successText);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Profile update failed.');
      } finally {
        setBusy(null);
      }
    },
    [applySnapshot, onSyncUpdates]
  );

  const handleSaveIdentifiers = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, unknown> = {
      deviceName: deviceName.trim(),
      modelNumber: modelNumber.trim(),
      notes: notesInput.trim(),
    };
    if (serialInput.trim()) payload.serial = serialInput.trim();
    if (imeiInput.trim()) payload.imei = imeiInput.trim();

    await saveProfile(
      payload,
      'save',
      serialInput.trim() || imeiInput.trim()
        ? 'Device profile saved. Identifiers were masked and SHA-256 hashed server-side; plaintext was discarded.'
        : 'Device profile saved.'
    );
    setSerialInput('');
    setImeiInput('');
  };

  const handleClearIdentifiers = async () => {
    setBusy('clear');
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/device-profile/clear-identifiers', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not clear stored identifiers.');
      }
      applySnapshot(data.deviceProfile);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
      setNotice('Masked serial and IMEI fingerprints cleared from local vault.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Clear operation failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleToggleSubsystem = (id: string) => {
    if (!snap) return;
    const current = snap.subsystems.filter((s) => s.linked).map((s) => s.id);
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    void saveProfile({ linkedSubsystems: next }, `sub-${id}`);
  };

  if (!snap) {
    return (
      <section
        data-testid="device-profile-panel"
        className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 text-xs text-slate-400"
      >
        Loading Device Profile &amp; Workspace Link…
      </section>
    );
  }

  return (
    <section
      data-testid="device-profile-panel"
      className="rounded-xl border border-emerald-700/45 bg-slate-950/70 p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider">
            <span
              data-testid="device-profile-status"
              className={`inline-flex items-center gap-1.5 font-semibold ${MODE_META[snap.mode].className}`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              {MODE_META[snap.mode].label}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-200">{snap.modelNumber}</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400 tabular-nums">
              {snap.linkedCount}/{snap.totalSubsystems} subsystems linked
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-white">
            {snap.deviceName} — Workspace Device Profile
          </h3>
          <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
            Links your app subsystems to this device profile inside the workspace. Sensitive hardware
            identifiers (serial number and IMEI) are never hardcoded in source files and can only be
            stored privately as masked tails plus SHA-256 fingerprints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="device-link-all-btn"
            disabled={busy !== null}
            onClick={() =>
              void saveProfile(
                {
                  mode: 'linked',
                  linkedSubsystems: snap.subsystems.map((s) => s.id),
                },
                'link-all',
                `Linked all ${snap.totalSubsystems} workspace subsystems to ${snap.deviceName} (${snap.modelNumber}).`
              )
            }
            className="px-3 py-2 text-xs font-medium rounded-lg border border-emerald-600/70 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Link All Subsystems</span>
          </button>

          <button
            type="button"
            data-testid="device-standby-btn"
            disabled={busy !== null}
            onClick={() =>
              void saveProfile(
                { mode: snap.mode === 'standby' ? 'linked' : 'standby' },
                'mode',
                snap.mode === 'standby'
                  ? 'Device profile returned to Linked mode.'
                  : 'Device profile set to Standby.'
              )
            }
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer disabled:opacity-60"
          >
            {snap.mode === 'standby' ? 'Resume Linked Mode' : 'Set Standby'}
          </button>
        </div>
      </div>

      {/* Honest Carrier Activation Notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-700/50 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
        <p className="leading-relaxed">{snap.carrierNotice}</p>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-700/50 bg-emerald-950/35 px-3.5 py-2 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{notice}</span>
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
        {/* Left: Workspace Subsystem Links */}
        <div className="xl:col-span-7 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-white">Linked Build Subsystems</div>
            <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
              {snap.linkedCount} / {snap.totalSubsystems} active
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {snap.subsystems.map((sub) => (
              <button
                key={sub.id}
                type="button"
                disabled={busy !== null}
                onClick={() => handleToggleSubsystem(sub.id)}
                className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                  sub.linked
                    ? 'border-emerald-700/60 bg-emerald-950/30 text-slate-100'
                    : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate">{sub.label}</span>
                  <span
                    className={`text-[10px] font-mono uppercase shrink-0 ${
                      sub.linked ? 'text-emerald-300' : 'text-slate-500'
                    }`}
                  >
                    {sub.linked ? 'Linked' : 'Off'}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-sky-400/90 mt-1 truncate">
                  {sub.endpoint}
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{sub.purpose}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Private Masked Identifier Vault */}
        <form
          onSubmit={handleSaveIdentifiers}
          className="xl:col-span-5 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Private Identifier Vault</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Masked + SHA-256</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder="Device name"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="text"
              value={modelNumber}
              onChange={(e) => setModelNumber(e.target.value)}
              placeholder="Model (e.g. SM-A376U)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 font-mono placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <input
            type="password"
            autoComplete="off"
            value={serialInput}
            onChange={(e) => setSerialInput(e.target.value)}
            placeholder="Serial number (optional — hashed, never stored raw)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 font-mono placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />

          <input
            type="password"
            autoComplete="off"
            value={imeiInput}
            onChange={(e) => setImeiInput(e.target.value)}
            placeholder="15-digit IMEI (optional — Luhn checked & hashed)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 font-mono placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-1 text-[11px] font-mono">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Serial:</span>
              <span className="text-slate-200">
                {snap.maskedSerial
                  ? `${snap.maskedSerial} (#${snap.serialFingerprint})`
                  : 'Not stored'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">IMEI:</span>
              <span className="text-slate-200">
                {snap.maskedImei
                  ? `${snap.maskedImei} (#${snap.imeiFingerprint})`
                  : 'Not stored'}
              </span>
            </div>
            {snap.imeiLuhnValid !== null && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">IMEI Luhn Check:</span>
                <span className={snap.imeiLuhnValid ? 'text-emerald-300' : 'text-amber-300'}>
                  {snap.imeiLuhnValid ? 'Valid 15-digit checksum' : 'Checksum mismatch'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              data-testid="device-save-btn"
              disabled={busy !== null}
              className="flex-1 py-2 px-3 text-xs font-medium rounded-lg border border-emerald-600/70 bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-200 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{busy === 'save' ? 'Saving…' : 'Save Device Profile'}</span>
            </button>

            {snap.hasIdentifiersStored && (
              <button
                type="button"
                onClick={() => void handleClearIdentifiers()}
                disabled={busy !== null}
                className="py-2 px-3 text-xs font-medium rounded-lg border border-slate-700 bg-slate-950 hover:border-rose-700/60 hover:bg-rose-950/40 text-slate-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear IDs</span>
              </button>
            )}
          </div>

          <div className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-slate-800/80">
            <span className="text-slate-200 font-medium">To connect your real phone:</span> open this
            app URL in Chrome on your Galaxy A37 5G and tap <span className="font-mono">Install</span>,
            or trigger <span className="font-mono">/api/talkie-radio/wake</span> from Samsung Modes
            &amp; Routines / Tasker.
          </div>
        </form>
      </div>
    </section>
  );
};
