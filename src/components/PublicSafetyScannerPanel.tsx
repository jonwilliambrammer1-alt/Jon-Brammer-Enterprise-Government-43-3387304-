import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  ExternalLink,
  Eye,
  Gauge,
  Pause,
  Play,
  Radio,
  Search,
  ShieldAlert,
  Trash2,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import {
  LE_EQUIPMENT_CATALOG,
  filterEquipmentCatalog,
  type LawEnforcementEquipmentSpec,
  type PublicSafetyBandChannel,
  type PublicSafetyScannerSnapshot,
  type SafetyEquipmentCategory,
  type SafetyLogKind,
} from '../utils/publicSafetyScannerCore';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';
import { subscribeUnifiedStream } from '../utils/unifiedStreamClient';

export interface PublicSafetyScannerPanelProps {
  onSyncUpdates?: (payload: { unifiedServer?: UnifiedServerSnapshot }) => void;
}

type PanelView = 'scanner' | 'equipment' | 'log';

const CATEGORY_TABS: Array<{ id: SafetyEquipmentCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All Equipment' },
  { id: 'speed-traffic', label: 'Speed & Traffic' },
  { id: 'optical-surveillance', label: 'Optical & ALPR' },
  { id: 'radio-comms', label: 'Radio & Comms' },
  { id: 'sensors-specialized', label: 'Sensors & Forensics' },
];

const ENCRYPTION_BADGE: Record<
  PublicSafetyBandChannel['encryption'],
  { label: string; className: string }
> = {
  'open-analog': {
    label: 'Open Analog',
    className: 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300',
  },
  'digital-p25': {
    label: 'Digital P25/DMR',
    className: 'bg-sky-950/60 border-sky-700/60 text-sky-300',
  },
  'mixed-encrypted': {
    label: 'Mixed / Encrypted',
    className: 'bg-amber-950/60 border-amber-700/60 text-amber-300',
  },
  'not-audio': {
    label: 'Encrypted LTE Data',
    className: 'bg-rose-950/60 border-rose-700/60 text-rose-300',
  },
};

function playScannerClickTone(muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
    window.setTimeout(() => void ctx.close().catch(() => {}), 140);
  } catch {
    // AudioContext blocked or unavailable
  }
}

interface BrowserHardwareCaps {
  webBluetooth: boolean;
  webUsb: boolean;
  mediaDevices: boolean;
  geolocation: boolean;
}

function readBrowserHardwareCaps(): BrowserHardwareCaps {
  if (typeof navigator === 'undefined') {
    return { webBluetooth: false, webUsb: false, mediaDevices: false, geolocation: false };
  }
  return {
    webBluetooth: 'bluetooth' in navigator,
    webUsb: 'usb' in navigator,
    mediaDevices: Boolean(navigator.mediaDevices),
    geolocation: 'geolocation' in navigator,
  };
}

export const PublicSafetyScannerPanel: React.FC<PublicSafetyScannerPanelProps> = ({
  onSyncUpdates,
}) => {
  const [snap, setSnap] = useState<PublicSafetyScannerSnapshot | null>(null);
  const [view, setView] = useState<PanelView>('scanner');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Band deck cycling (pure reference tuner — clearly labeled)
  const [isCyclingBands, setIsCyclingBands] = useState(false);
  const cycleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Custom public audio stream inputs
  const [streamLabelInput, setStreamLabelInput] = useState('');
  const [streamUrlInput, setStreamUrlInput] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [streamStatus, setStreamStatus] = useState<string | null>(null);

  // Equipment filter state
  const [categoryFilter, setCategoryFilter] = useState<SafetyEquipmentCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEquipment, setSelectedEquipment] = useState<LawEnforcementEquipmentSpec | null>(
    null
  );

  // Log entry form
  const [logKind, setLogKind] = useState<SafetyLogKind>('sighting');
  const [logTitle, setLogTitle] = useState('');
  const [logEquipmentId, setLogEquipmentId] = useState('');
  const [logFrequency, setLogFrequency] = useState('');
  const [logLocation, setLogLocation] = useState('');
  const [logNotes, setLogNotes] = useState('');

  const hwCaps = useMemo(() => readBrowserHardwareCaps(), []);

  const applySnapshot = useCallback((next: PublicSafetyScannerSnapshot) => {
    setSnap(next);
    setStreamLabelInput(next.customStreamLabel || '');
    setStreamUrlInput(next.customStreamUrl || '');
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/safety-scanner/status', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not load Public Safety Scanner status.');
      }
      applySnapshot(data.safetyScanner);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach scanner API.');
    }
  }, [applySnapshot]);

  useEffect(() => {
    void loadStatus();
    const unsub = subscribeUnifiedStream('safety-scanner', (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.bands)) {
          applySnapshot(parsed as PublicSafetyScannerSnapshot);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    });
    return () => {
      unsub();
    };
  }, [applySnapshot, loadStatus]);

  const updateConfig = useCallback(
    async (patch: Record<string, unknown>, busyKey: string, successNote?: string) => {
      setBusy(busyKey);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/safety-scanner/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Could not update scanner settings.');
        }
        applySnapshot(data.safetyScanner);
        if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
        if (successNote) setNotice(successNote);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Scanner update failed.');
      } finally {
        setBusy(null);
      }
    },
    [applySnapshot, onSyncUpdates]
  );

  // Local band deck cycling (browses reference bands, never invents detections)
  useEffect(() => {
    if (!isCyclingBands || !snap) {
      if (cycleTimerRef.current) {
        clearInterval(cycleTimerRef.current);
        cycleTimerRef.current = null;
      }
      return;
    }

    const activePool = snap.bands.filter((b) => !snap.heldBandIds.includes(b.id));
    if (activePool.length === 0) {
      setIsCyclingBands(false);
      setNotice('All bands are currently locked/held. Release a band to step through reference channels.');
      return;
    }

    cycleTimerRef.current = setInterval(() => {
      setSnap((prev) => {
        if (!prev) return prev;
        const pool = prev.bands.filter((b) => !prev.heldBandIds.includes(b.id));
        if (pool.length === 0) return prev;
        const idx = pool.findIndex((b) => b.id === prev.activeBand.id);
        const nextBand = pool[(idx + 1) % pool.length];
        playScannerClickTone(prev.mutedAudio);
        return { ...prev, activeBand: nextBand };
      });
    }, 1800);

    return () => {
      if (cycleTimerRef.current) {
        clearInterval(cycleTimerRef.current);
        cycleTimerRef.current = null;
      }
    };
  }, [isCyclingBands, snap?.heldBandIds.length, snap?.bands.length]);

  const filteredEquipment = useMemo(
    () => filterEquipmentCatalog(categoryFilter, searchQuery),
    [categoryFilter, searchQuery]
  );

  const handleSaveStream = async (e: React.FormEvent) => {
    e.preventDefault();
    setStreamStatus(null);
    await updateConfig(
      {
        customStreamLabel: streamLabelInput.trim(),
        customStreamUrl: streamUrlInput.trim(),
      },
      'stream',
      streamUrlInput.trim()
        ? 'Public audio stream URL saved. Press Play on the player below.'
        : 'Custom stream URL cleared.'
    );
  };

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTitle.trim()) {
      setErrorMsg('Enter a short title before saving a log entry.');
      return;
    }
    setBusy('log');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/safety-scanner/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: logKind,
          title: logTitle.trim(),
          equipmentId: logEquipmentId || null,
          frequencyLabel: logFrequency.trim(),
          locationLabel: logLocation.trim(),
          notes: logNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not save field log entry.');
      }
      applySnapshot(data.safetyScanner);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
      setLogTitle('');
      setLogEquipmentId('');
      setLogFrequency('');
      setLogLocation('');
      setLogNotes('');
      setNotice('Entry saved to your persistent Public Safety field log.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save log entry.');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteLog = async (id: string) => {
    setBusy(`del-${id}`);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/safety-scanner/log/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not delete log entry.');
      }
      applySnapshot(data.safetyScanner);
      if (data.unifiedServer) onSyncUpdates?.({ unifiedServer: data.unifiedServer });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(null);
    }
  };

  const openLogWithEquipment = (spec: LawEnforcementEquipmentSpec) => {
    setLogKind('sighting');
    setLogEquipmentId(spec.id);
    setLogTitle(`Observed: ${spec.name}`);
    setLogFrequency(spec.spectrumOrSensor.slice(0, 46));
    setView('log');
  };

  if (!snap) {
    return (
      <section
        data-testid="public-safety-scanner-panel"
        className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 text-xs text-slate-400"
      >
        Loading Public Safety Scanner &amp; Equipment Reference…
      </section>
    );
  }

  return (
    <section
      data-testid="public-safety-scanner-panel"
      className="rounded-xl border border-sky-700/50 bg-slate-950/70 p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 text-sky-300 font-semibold">
              <Radio className="w-3.5 h-3.5" />
              {isCyclingBands ? 'CYCLING REFERENCE BANDS' : 'SCANNER REFERENCE READY'}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-300 tabular-nums">
              {snap.activeBand.code} · {snap.activeBand.freqLabel}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400 tabular-nums">
              {snap.equipmentCounts.total} equipment types · {snap.logCount} log(s)
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-white">
            Public Safety Scanner &amp; Equipment Reference
          </h3>
          <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
            {snap.hardwareBoundaryNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="scanner-cycle-btn"
            onClick={() => setIsCyclingBands((prev) => !prev)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              isCyclingBands
                ? 'border-amber-500/70 bg-amber-950/60 text-amber-200 hover:bg-amber-900/60'
                : 'border-sky-600/70 bg-sky-950/60 text-sky-200 hover:bg-sky-900/60'
            }`}
          >
            {isCyclingBands ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isCyclingBands ? 'Stop Band Cycle' : 'Cycle Bands'}</span>
          </button>

          <button
            type="button"
            data-testid="scanner-mute-btn"
            onClick={() =>
              void updateConfig(
                { mutedAudio: !snap.mutedAudio },
                'mute',
                !snap.mutedAudio ? 'Scanner audio cues muted.' : 'Scanner audio cues enabled.'
              )
            }
            disabled={busy === 'mute'}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {snap.mutedAudio ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{snap.mutedAudio ? 'Tone Off' : 'Tone On'}</span>
          </button>
        </div>
      </div>

      {/* Transparent Hardware Notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-700/50 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
        <div className="leading-relaxed">
          <span className="font-semibold">Receive-Only Reference &amp; Real Capability Check:</span>{' '}
          This app never simulates fake police detections or fake radio intercepts.
          Browser APIs present:{' '}
          <span className="font-mono text-[11px]">
            Bluetooth {hwCaps.webBluetooth ? 'yes' : 'no'} · USB/SDR API {hwCaps.webUsb ? 'yes' : 'no'} ·
            Mic/Cam API {hwCaps.mediaDevices ? 'yes' : 'no'} · Location API {hwCaps.geolocation ? 'yes' : 'no'}
          </span>{' '}
          (none of these can directly detect police radar, LIDAR, ALPR cameras, or encrypted P25 radios).
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          data-testid="scanner-tab-scanner"
          onClick={() => setView('scanner')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            view === 'scanner'
              ? 'border-sky-500/70 bg-sky-950/70 text-sky-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Waves className="w-3.5 h-3.5" />
          <span>Radio Scanner &amp; Bands ({snap.bands.length})</span>
        </button>

        <button
          type="button"
          data-testid="scanner-tab-equipment"
          onClick={() => setView('equipment')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            view === 'equipment'
              ? 'border-sky-500/70 bg-sky-950/70 text-sky-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Equipment Reference ({snap.equipmentCounts.total})</span>
        </button>

        <button
          type="button"
          data-testid="scanner-tab-log"
          onClick={() => setView('log')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            view === 'log'
              ? 'border-sky-500/70 bg-sky-950/70 text-sky-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
          <span>Field Log ({snap.logCount})</span>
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

      {/* VIEW 1: RADIO SCANNER & BANDS */}
      {view === 'scanner' && (
        <div className="space-y-4">
          {/* Active Band Readout & Custom Stream Player */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-slate-400 uppercase">
                    Selected Band · {snap.activeBand.bandGroup}
                  </div>
                  <div className="text-lg font-semibold text-white mt-0.5">
                    {snap.activeBand.code} — {snap.activeBand.name}
                  </div>
                  <div className="text-sm font-mono text-sky-300 mt-0.5 tabular-nums">
                    {snap.activeBand.freqLabel}
                  </div>
                </div>
                <span
                  className={`px-2 py-1 rounded border text-[11px] font-medium ${
                    ENCRYPTION_BADGE[snap.activeBand.encryption].className
                  }`}
                >
                  {ENCRYPTION_BADGE[snap.activeBand.encryption].label}
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{snap.activeBand.usage}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                <div className="rounded border border-slate-800 bg-slate-950/60 px-2.5 py-1.5">
                  <div className="text-slate-500">Modulation</div>
                  <div className="text-slate-200 font-medium mt-0.5">{snap.activeBand.modulation}</div>
                </div>
                <div className="rounded border border-slate-800 bg-slate-950/60 px-2.5 py-1.5">
                  <div className="text-slate-500">Region</div>
                  <div className="text-slate-200 font-medium mt-0.5">{snap.activeBand.regionHint}</div>
                </div>
                <div className="rounded border border-slate-800 bg-slate-950/60 px-2.5 py-1.5">
                  <div className="text-slate-500">Real RX Hardware</div>
                  <div className="text-slate-200 font-medium mt-0.5">{snap.activeBand.rxHardware}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800/80">
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <Gauge className="w-3.5 h-3.5 text-slate-400" />
                  <span>Squelch Ref:</span>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={snap.squelchLevel}
                    onChange={(e) =>
                      void updateConfig({ squelchLevel: Number(e.target.value) }, 'squelch')
                    }
                    className="w-24 accent-sky-500 cursor-pointer"
                  />
                  <span className="font-mono tabular-nums text-sky-300">{snap.squelchLevel}/10</span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    void updateConfig(
                      { toggleHoldBandId: snap.activeBand.id },
                      'hold',
                      snap.heldBandIds.includes(snap.activeBand.id)
                        ? `Released ${snap.activeBand.code} back into band cycle.`
                        : `Held/skipped ${snap.activeBand.code} during band cycle.`
                    )
                  }
                  className="px-2.5 py-1 text-xs rounded border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 cursor-pointer"
                >
                  {snap.heldBandIds.includes(snap.activeBand.id) ? 'Release Band' : 'Skip in Cycle'}
                </button>
              </div>
            </div>

            {/* Real Custom Public Audio Stream Deck */}
            <div className="xl:col-span-5 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3">
              <div>
                <div className="text-xs font-semibold text-white">Public Live Audio Stream Player</div>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  Paste any legal public MP3/AAC Icecast or direct scanner audio URL to listen right
                  inside the app.
                </p>
              </div>
              <form onSubmit={handleSaveStream} className="space-y-2">
                <input
                  type="text"
                  value={streamLabelInput}
                  onChange={(e) => setStreamLabelInput(e.target.value)}
                  placeholder="Stream label (e.g. Travis County Public Feed)"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={streamUrlInput}
                    onChange={(e) => setStreamUrlInput(e.target.value)}
                    placeholder="https://... (direct MP3/AAC public stream)"
                    className="flex-1 min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busy === 'stream'}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-sky-600/70 bg-sky-950/70 hover:bg-sky-900/70 text-sky-200 cursor-pointer shrink-0"
                  >
                    {busy === 'stream' ? 'Saving…' : 'Save Stream'}
                  </button>
                </div>
              </form>

              {snap.customStreamUrl ? (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] text-slate-300 truncate font-medium">
                    {snap.customStreamLabel || 'Saved public audio stream'}
                  </div>
                  <audio
                    ref={audioRef}
                    controls
                    preload="none"
                    src={snap.customStreamUrl}
                    onError={() =>
                      setStreamStatus('Stream could not play directly (check CORS, HTTPS, or direct MP3/AAC URL).')
                    }
                    onPlaying={() => setStreamStatus('Playing external public stream.')}
                    className="w-full h-9"
                  />
                  {streamStatus && <div className="text-[11px] text-slate-400">{streamStatus}</div>}
                </div>
              ) : (
                <div className="rounded border border-dashed border-slate-700/80 bg-slate-950/50 px-3 py-2.5 text-[11px] text-slate-400">
                  No custom stream configured yet. Browse verified live directories below to find a
                  local public-safety feed.
                </div>
              )}
            </div>
          </div>

          {/* Standard US Public Safety Band Bank */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-200">
              US Public Safety Frequency &amp; Band Bank ({snap.bands.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {snap.bands.map((band) => {
                const isActive = band.id === snap.activeBand.id;
                const isHeld = snap.heldBandIds.includes(band.id);
                return (
                  <button
                    key={band.id}
                    type="button"
                    onClick={() => {
                      playScannerClickTone(snap.mutedAudio);
                      void updateConfig({ activeBandId: band.id }, 'band');
                    }}
                    className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-sky-500 bg-sky-950/45 text-white'
                        : isHeld
                        ? 'border-slate-800/70 bg-slate-950/40 text-slate-500'
                        : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">{band.code}</span>
                      <span className="text-[10px] font-mono uppercase text-slate-400">
                        {isHeld ? 'Skipped' : band.bandGroup}
                      </span>
                    </div>
                    <div className="text-xs font-medium mt-1 truncate">{band.name}</div>
                    <div className="text-[11px] font-mono text-sky-300 mt-0.5 tabular-nums">
                      {band.freqLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Verified Public Safety Directories */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-200">
              Verified Public Safety Audio &amp; Frequency Directories
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {snap.resources.map((res) => (
                <a
                  key={res.id}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-slate-800 bg-slate-900/50 hover:border-sky-600/70 hover:bg-slate-900 p-3 flex flex-col justify-between gap-2 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase text-sky-400">{res.badge}</span>
                      <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                    </div>
                    <div className="text-xs font-semibold text-white">{res.name}</div>
                    <p className="text-[11px] text-slate-400 leading-snug">{res.description}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: LAW ENFORCEMENT EQUIPMENT REFERENCE */}
      {view === 'equipment' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer transition-colors ${
                    categoryFilter === tab.id
                      ? 'border-sky-500/70 bg-sky-950/70 text-sky-200'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="equipment-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search radar, LIDAR, ALPR, P25…"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredEquipment.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-800 bg-slate-900/55 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-semibold text-white">{item.name}</div>
                    <span className="px-2 py-0.5 rounded border border-amber-700/50 bg-amber-950/40 text-amber-300 text-[10px] font-mono shrink-0">
                      {item.browserStatusLabel}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-sky-300">{item.spectrumOrSensor}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.typicalSignature}</p>
                  <div className="text-[11px] text-slate-400">
                    <span className="text-slate-300 font-medium">Real Detection:</span>{' '}
                    {item.realDetectionMethod}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setSelectedEquipment(item)}
                    className="px-2.5 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Details</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openLogWithEquipment(item)}
                    className="px-2.5 py-1 text-[11px] rounded border border-sky-700/60 bg-sky-950/60 hover:bg-sky-900/60 text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <BookmarkPlus className="w-3 h-3" />
                    <span>Log Sighting</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredEquipment.length === 0 && (
            <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-6 text-center text-xs text-slate-400">
              No equipment entries match your current filter.
            </div>
          )}

          {selectedEquipment && (
            <div className="rounded-lg border border-sky-600/60 bg-slate-900/90 p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase text-sky-400">
                    Equipment Specification
                  </div>
                  <div className="text-base font-semibold text-white">{selectedEquipment.name}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEquipment(null)}
                  className="px-2.5 py-1 text-xs rounded border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-400">Spectrum / Sensor</div>
                  <div className="text-slate-100 font-mono mt-0.5">
                    {selectedEquipment.spectrumOrSensor}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Encryption / Emission Status</div>
                  <div className="text-slate-100 mt-0.5">{selectedEquipment.encryptionOrStatus}</div>
                </div>
                <div>
                  <div className="text-slate-400">Identification Tips</div>
                  <div className="text-slate-200 mt-0.5 leading-relaxed">
                    {selectedEquipment.identificationTips}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Legal Note</div>
                  <div className="text-amber-200 mt-0.5 leading-relaxed">
                    {selectedEquipment.legalNote}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: PERSISTENT FIELD LOG */}
      {view === 'log' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <form
            onSubmit={handleLogSubmit}
            className="xl:col-span-5 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-white">Log Verified Sighting or Frequency Note</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={logKind}
                onChange={(e) => setLogKind(e.target.value as SafetyLogKind)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
              >
                <option value="sighting">Equipment Sighting</option>
                <option value="frequency">Verified Frequency</option>
                <option value="stream">Public Stream Note</option>
                <option value="note">General Note</option>
              </select>

              <select
                value={logEquipmentId}
                onChange={(e) => setLogEquipmentId(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
              >
                <option value="">No equipment linked</option>
                {LE_EQUIPMENT_CATALOG.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.name}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              data-testid="scanner-log-title-input"
              value={logTitle}
              onChange={(e) => setLogTitle(e.target.value)}
              placeholder="Entry title (required)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={logFrequency}
                onChange={(e) => setLogFrequency(e.target.value)}
                placeholder="Freq / Band (optional)"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
              <input
                type="text"
                value={logLocation}
                onChange={(e) => setLogLocation(e.target.value)}
                placeholder="Location label (optional)"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <textarea
              rows={3}
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              placeholder="Verified observations, FCC callsign, or hardware notes…"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />

            <button
              type="submit"
              data-testid="scanner-log-submit-btn"
              disabled={busy === 'log'}
              className="w-full py-2 text-xs font-medium rounded-lg border border-sky-600/70 bg-sky-950/70 hover:bg-sky-900/70 text-sky-200 cursor-pointer"
            >
              {busy === 'log' ? 'Saving…' : 'Save to Field Log'}
            </button>
          </form>

          <div className="xl:col-span-7 rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-white">Saved Field Log</div>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {snap.logCount} total
              </span>
            </div>

            {snap.logs.length === 0 ? (
              <div className="rounded border border-dashed border-slate-700/80 bg-slate-950/50 px-4 py-8 text-center text-xs text-slate-400">
                No entries logged yet. Use the form on the left or click{' '}
                <span className="text-sky-300 font-medium">Log Sighting</span> on any equipment item
                in the Reference tab.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {[...snap.logs].reverse().map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase">
                        <span className="text-sky-400">{item.kind}</span>
                        {item.equipmentName && (
                          <span className="text-amber-300">{item.equipmentName}</span>
                        )}
                        <span className="text-slate-500">
                          {new Date(item.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-white">{item.title}</div>
                      {(item.frequencyLabel || item.locationLabel) && (
                        <div className="text-[11px] font-mono text-slate-400">
                          {[item.frequencyLabel, item.locationLabel].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {item.notes && (
                        <div className="text-[11px] text-slate-300 leading-relaxed">{item.notes}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${item.title}`}
                      onClick={() => void handleDeleteLog(item.id)}
                      disabled={busy === `del-${item.id}`}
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
    </section>
  );
};
