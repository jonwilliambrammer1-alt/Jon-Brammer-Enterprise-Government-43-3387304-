import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CYPHERWORX_COURSES } from '../data/userDocuments';
import { loadSavedState } from '../utils/buildPersistence';
import {
  TACTICAL_GRID_STORAGE_KEY,
  createInitialTacticalGridState,
  type FirewallRule,
  type TacticalGridState,
} from '../utils/tacticalGridCore';
import {
  MAX_TICKER_EVENTS,
  appendSecurityEvent,
  buildCypherWorxCredentialEvent,
  buildFirewallHandshakeEvent,
  createInitialSecurityEventFeed,
  filterSecurityEvents,
  formatTickerTime,
  summarizeSecurityTickerStats,
  type SecurityEventOutcome,
  type SecurityEventRecord,
  type SecurityTickerFilter,
} from '../utils/securityEventTickerCore';

export interface SecurityEventTickerProps {
  onOpenTacticalGrid?: () => void;
  onOpenCertifiedHub?: () => void;
}

const TICK_INTERVAL_MS = 4200;

const OUTCOME_TEXT_COLOR: Record<SecurityEventOutcome, string> = {
  Verified: 'text-emerald-400',
  Passed: 'text-emerald-400',
  Synced: 'text-cyan-300',
  Challenged: 'text-amber-300',
  Blocked: 'text-rose-400',
};

const FILTER_OPTIONS: Array<{ id: SecurityTickerFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'cypherworx', label: 'CypherWorx' },
  { id: 'firewall', label: 'Firewall' },
];

function readLiveFirewallRules(): FirewallRule[] {
  const fallback = createInitialTacticalGridState();
  const saved = loadSavedState<Partial<TacticalGridState> | null>(
    TACTICAL_GRID_STORAGE_KEY,
    null
  );
  if (saved && Array.isArray(saved.rules) && saved.rules.length > 0) {
    return saved.rules;
  }
  return fallback.rules;
}

export const SecurityEventTicker: React.FC<SecurityEventTickerProps> = ({
  onOpenTacticalGrid,
  onOpenCertifiedHub,
}) => {
  const coursePool = useMemo(() => {
    const passed = CYPHERWORX_COURSES.filter((c) => c.status.toLowerCase() === 'passed');
    return passed.length > 0 ? passed : CYPHERWORX_COURSES;
  }, []);

  const rulesRef = useRef<FirewallRule[]>([]);
  if (rulesRef.current.length === 0) {
    rulesRef.current = readLiveFirewallRules();
  }

  const sequenceRef = useRef<number>(13);
  const courseIndexRef = useRef<number>(4);
  const ruleIndexRef = useRef<number>(3);

  const [events, setEvents] = useState<SecurityEventRecord[]>(() =>
    createInitialSecurityEventFeed({
      courses: CYPHERWORX_COURSES,
      rules: rulesRef.current,
      count: 12,
    })
  );
  const [filter, setFilter] = useState<SecurityTickerFilter>('all');
  const [isPaused, setIsPaused] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [lastPulseLabel, setLastPulseLabel] = useState<string | null>(null);

  const emitNextEvent = useCallback(
    (forcedKind?: 'cypherworx' | 'firewall') => {
      rulesRef.current = readLiveFirewallRules();
      const seq = sequenceRef.current;
      sequenceRef.current += 1;
      const nowIso = new Date().toISOString();
      const kind = forcedKind ?? (seq % 2 === 0 ? 'cypherworx' : 'firewall');

      let nextEvent: SecurityEventRecord;
      if (kind === 'cypherworx' && coursePool.length > 0) {
        const course = coursePool[courseIndexRef.current % coursePool.length];
        courseIndexRef.current += 1;
        nextEvent = buildCypherWorxCredentialEvent({
          course,
          timestampIso: nowIso,
          sequence: seq,
        });
      } else {
        const rules = rulesRef.current;
        const rule = rules[ruleIndexRef.current % rules.length];
        ruleIndexRef.current += 1;
        nextEvent = buildFirewallHandshakeEvent({
          rule,
          timestampIso: nowIso,
          sequence: seq,
        });
      }

      setEvents((prev) => appendSecurityEvent(prev, nextEvent, MAX_TICKER_EVENTS));
      return nextEvent;
    },
    [coursePool]
  );

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = window.setInterval(() => {
      emitNextEvent();
    }, TICK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [emitNextEvent, isPaused]);

  const handleManualCheck = () => {
    emitNextEvent('cypherworx');
    emitNextEvent('firewall');
    setLastPulseLabel(formatTickerTime(new Date().toISOString()));
  };

  const filteredEvents = useMemo(
    () => filterSecurityEvents(events, filter),
    [events, filter]
  );

  const stats = useMemo(() => summarizeSecurityTickerStats(events), [events]);

  const selectedEvent = useMemo(
    () => (selectedEventId ? events.find((e) => e.id === selectedEventId) ?? null : null),
    [events, selectedEventId]
  );

  const trackDurationSeconds = Math.max(28, Math.min(72, filteredEvents.length * 4.5));

  const renderEventChip = (
    event: SecurityEventRecord,
    keySuffix: string,
    isClone = false
  ) => {
    const isSelected = selectedEventId === event.id;
    const outcomeClass = OUTCOME_TEXT_COLOR[event.outcome];
    const sourceClass =
      event.kind === 'cypherworx' ? 'text-cyan-300' : 'text-indigo-300';

    return (
      <button
        key={`${event.id}-${keySuffix}`}
        type="button"
        tabIndex={isClone ? -1 : 0}
        onClick={() => setSelectedEventId((prev) => (prev === event.id ? null : event.id))}
        aria-label={`${event.sourceLabel} ${event.subject} ${event.outcome} ${event.metricLabel} at ${formatTickerTime(event.timestampIso)}`}
        className={`group flex items-center gap-2.5 px-4 py-2.5 text-xs whitespace-nowrap shrink-0 border-r border-slate-800/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-inset ${
          isSelected
            ? 'bg-slate-800/90 text-white'
            : 'hover:bg-slate-900/90 text-slate-200'
        }`}
      >
        <span className={`font-semibold ${sourceClass}`}>{event.sourceLabel}</span>
        <span className="text-slate-600" aria-hidden="true">·</span>
        <span className="font-medium text-slate-100 group-hover:text-white">
          {event.subject}
        </span>
        <span className="text-slate-600" aria-hidden="true">·</span>
        <span className={`font-semibold ${outcomeClass}`}>{event.outcome}</span>
        <span className="font-mono tabular-nums text-slate-400">
          {event.metricLabel}
        </span>
        <span className="font-mono tabular-nums text-slate-500">
          {formatTickerTime(event.timestampIso)}
        </span>
      </button>
    );
  };

  return (
    <section
      aria-label="Live security event ticker"
      data-testid="security-event-ticker"
      className="rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 overflow-hidden"
    >
      {/* Header Control Bar */}
      <div className="px-4 py-3 border-b border-slate-800/90 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0 flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                isPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
              }`}
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-white tracking-tight whitespace-nowrap">
              Security Event Stream
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 font-mono tabular-nums">
            <span className={isPaused ? 'text-amber-300' : 'text-emerald-400'}>
              {isPaused ? 'Paused' : 'Live'}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{stats.cypherworxChecks} CypherWorx</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{stats.firewallHandshakes} handshakes</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{stats.avgLatencyMs}ms avg</span>
            {lastPulseLabel && (
              <>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="text-cyan-300 whitespace-nowrap">Checked {lastPulseLabel}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          {/* Segmented Filter */}
          <div
            role="group"
            aria-label="Filter security events"
            className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={isPaused}
              onClick={() => setIsPaused((prev) => !prev)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-amber-400" />
                  <span>Pause</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleManualCheck}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-cyan-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Run Check</span>
            </button>
          </div>
        </div>
      </div>

      {/* Animated Scrolling Ticker Viewport */}
      <div className="security-ticker-viewport relative overflow-hidden bg-slate-950/80">
        {filteredEvents.length === 0 ? (
          <div className="px-4 py-3 text-xs text-slate-400 flex items-center justify-between gap-2">
            <span>No events match the selected filter yet.</span>
            <button
              type="button"
              onClick={handleManualCheck}
              className="text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
            >
              Run check now
            </button>
          </div>
        ) : (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-slate-950 to-transparent z-10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-slate-950 to-transparent z-10"
            />
            <div
              data-testid="security-ticker-track"
              data-paused={isPaused ? 'true' : 'false'}
              style={
                {
                  '--ticker-duration': `${trackDurationSeconds}s`,
                } as React.CSSProperties
              }
              className={`security-ticker-track ${isPaused ? 'is-paused' : ''}`}
            >
              <div className="flex items-center">
                {filteredEvents.map((ev) => renderEventChip(ev, 'a', false))}
              </div>
              <div className="flex items-center" aria-hidden="true">
                {filteredEvents.map((ev) => renderEventChip(ev, 'b', true))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Selected Event Inspection Strip */}
      {selectedEvent && (
        <div
          data-testid="security-ticker-detail"
          className="px-4 py-3 border-t border-slate-800 bg-slate-900/70 flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-semibold text-white">{selectedEvent.subject}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className={`font-semibold ${OUTCOME_TEXT_COLOR[selectedEvent.outcome]}`}>
                {selectedEvent.outcome}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400">{selectedEvent.zoneOrDomain}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-400">
                {formatTickerTime(selectedEvent.timestampIso)}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed break-words">
              {selectedEvent.detail}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-slate-500">
              <span className="whitespace-nowrap">Digest {selectedEvent.digest}</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">RTT {selectedEvent.latencyMs}ms</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Line {selectedEvent.lineBinding}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {selectedEvent.kind === 'firewall' && onOpenTacticalGrid && (
              <button
                type="button"
                onClick={onOpenTacticalGrid}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>Open Tactical Grid</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
            {selectedEvent.kind === 'cypherworx' && onOpenCertifiedHub && (
              <button
                type="button"
                onClick={onOpenCertifiedHub}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>Open Certified Hub</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedEventId(null)}
              aria-label="Close event details"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
