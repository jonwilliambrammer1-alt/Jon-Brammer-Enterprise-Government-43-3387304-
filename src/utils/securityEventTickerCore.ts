import { sha256HexSync } from './cryptoMinerCore';
import type { TrainingCourse } from '../data/userDocuments';
import type { FirewallRule } from './tacticalGridCore';

export const MAX_TICKER_EVENTS = 36;
export const TICKER_DEFAULT_LINE = '512-568-4013';

export type SecurityEventKind = 'cypherworx' | 'firewall';

export type SecurityEventOutcome =
  | 'Verified'
  | 'Passed'
  | 'Synced'
  | 'Challenged'
  | 'Blocked';

export type SecurityTickerFilter = 'all' | SecurityEventKind;

export interface SecurityEventRecord {
  id: string;
  kind: SecurityEventKind;
  timestampIso: string;
  subject: string;
  sourceLabel: string;
  detail: string;
  outcome: SecurityEventOutcome;
  metricLabel: string;
  latencyMs: number;
  digest: string;
  lineBinding: string;
  zoneOrDomain: string;
}

export interface SecurityTickerStats {
  totalEvents: number;
  cypherworxChecks: number;
  firewallHandshakes: number;
  verifiedCount: number;
  alertCount: number;
  avgLatencyMs: number;
}

const FIREWALL_ZONE_LABELS: Record<FirewallRule['zone'], string> = {
  perimeter: 'Perimeter Edge',
  'voice-line': 'Voice Line',
  'crypto-core': 'Crypto Core',
  'gov-mesh': 'Gov Mesh',
  'rf-edge': 'RF Edge',
};

function computeDeterministicLatencyMs(seed: string, minMs: number, spanMs: number): number {
  const hex = sha256HexSync(seed).slice(0, 4);
  const val = parseInt(hex, 16);
  return minMs + (val % spanMs);
}

function deriveEventDigest(seed: string): string {
  return sha256HexSync(seed).slice(0, 12).toUpperCase();
}

function cleanCourseTitle(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length <= 44) return trimmed;
  return `${trimmed.slice(0, 41).trimEnd()}…`;
}

function formatScoreMetric(score: string | number, status: string): string {
  const raw = String(score ?? '').trim();
  if (!raw || raw.toLowerCase() === 'n/a' || raw === '-') {
    return status === 'Passed' ? 'Pass' : status || 'Checked';
  }
  return raw.endsWith('%') ? raw : `${raw}%`;
}

export function formatTickerTime(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '--:--:--';
  return new Date(ms).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function buildCypherWorxCredentialEvent(params: {
  course: TrainingCourse;
  timestampIso: string;
  sequence: number;
}): SecurityEventRecord {
  const { course, timestampIso, sequence } = params;
  const passed = course.status.toLowerCase() === 'passed';
  const hasCert = String(course.certGiven || '').toLowerCase() !== 'no';
  const outcome: SecurityEventOutcome = passed
    ? hasCert
      ? 'Verified'
      : 'Passed'
    : 'Challenged';
  const lineBinding = course.boundPhoneLine || TICKER_DEFAULT_LINE;
  const domain =
    course.integrationDomains && course.integrationDomains.length > 0
      ? course.integrationDomains[0]
      : 'Safety & Compliance';
  const seed = `cw:${sequence}:${course.title}:${timestampIso}`;
  const digest = deriveEventDigest(seed);
  const latencyMs = computeDeterministicLatencyMs(seed, 14, 28);
  const metricLabel = formatScoreMetric(course.score, course.status);

  return {
    id: `SEC-CW-${digest.slice(0, 8)}-${sequence}`,
    kind: 'cypherworx',
    timestampIso,
    subject: cleanCourseTitle(course.title),
    sourceLabel: 'CypherWorx',
    detail: `${course.title} · ${course.provider || 'CypherWorx, Inc.'} · CEU ${course.ceu} · Line ${lineBinding}`,
    outcome,
    metricLabel,
    latencyMs,
    digest,
    lineBinding,
    zoneOrDomain: domain,
  };
}

export function buildFirewallHandshakeEvent(params: {
  rule: FirewallRule;
  timestampIso: string;
  sequence: number;
}): SecurityEventRecord {
  const { rule, timestampIso, sequence } = params;
  const seed = `fw:${sequence}:${rule.id}:${rule.mode}:${timestampIso}`;
  const digest = deriveEventDigest(seed);
  const latencyMs = computeDeterministicLatencyMs(seed, 6, 19);

  let outcome: SecurityEventOutcome = 'Synced';
  if (rule.mode === 'blocking') {
    outcome = 'Blocked';
  } else if (rule.mode === 'monitoring') {
    outcome = 'Challenged';
  } else if (rule.mode === 'disabled') {
    outcome = 'Challenged';
  } else {
    outcome = 'Synced';
  }

  const zoneLabel = FIREWALL_ZONE_LABELS[rule.zone] || rule.zone;
  const portLabel = rule.portOrChannel || rule.protocol;

  return {
    id: `SEC-FW-${digest.slice(0, 8)}-${sequence}`,
    kind: 'firewall',
    timestampIso,
    subject: rule.name,
    sourceLabel: 'Firewall',
    detail: `${rule.protocol} handshake on ${portLabel} · Target ${rule.targetLabel} · Mode ${rule.mode} · ${rule.allowedCount.toLocaleString()} allowed / ${rule.blockedCount.toLocaleString()} blocked`,
    outcome,
    metricLabel: `${latencyMs}ms`,
    latencyMs,
    digest,
    lineBinding: TICKER_DEFAULT_LINE,
    zoneOrDomain: zoneLabel,
  };
}

export function createInitialSecurityEventFeed(params: {
  courses: TrainingCourse[];
  rules: FirewallRule[];
  nowIso?: string;
  count?: number;
}): SecurityEventRecord[] {
  const { courses, rules, nowIso = new Date().toISOString(), count = 12 } = params;
  const passedCourses = courses.filter((c) => c.status.toLowerCase() === 'passed');
  const coursePool = passedCourses.length > 0 ? passedCourses : courses;
  const baseMs = Date.parse(nowIso);
  const safeBaseMs = Number.isFinite(baseMs) ? baseMs : Date.now();
  const events: SecurityEventRecord[] = [];

  if (coursePool.length === 0 && rules.length === 0) {
    return events;
  }

  for (let i = 0; i < count; i += 1) {
    const timestampIso = new Date(safeBaseMs - i * 4200).toISOString();
    const useCypherWorx =
      rules.length === 0 || (coursePool.length > 0 && i % 2 === 0);

    if (useCypherWorx) {
      const course = coursePool[(i * 3) % coursePool.length];
      events.push(
        buildCypherWorxCredentialEvent({
          course,
          timestampIso,
          sequence: count - i,
        })
      );
    } else {
      const rule = rules[Math.floor(i / 2) % rules.length];
      events.push(
        buildFirewallHandshakeEvent({
          rule,
          timestampIso,
          sequence: count - i,
        })
      );
    }
  }

  return events;
}

export function appendSecurityEvent(
  events: SecurityEventRecord[],
  next: SecurityEventRecord,
  maxItems = MAX_TICKER_EVENTS
): SecurityEventRecord[] {
  const deduped = events.filter((e) => e.id !== next.id);
  return [next, ...deduped].slice(0, Math.max(1, maxItems));
}

export function filterSecurityEvents(
  events: SecurityEventRecord[],
  filter: SecurityTickerFilter
): SecurityEventRecord[] {
  if (filter === 'all') return events;
  return events.filter((e) => e.kind === filter);
}

export function summarizeSecurityTickerStats(
  events: SecurityEventRecord[]
): SecurityTickerStats {
  const totalEvents = events.length;
  let cypherworxChecks = 0;
  let firewallHandshakes = 0;
  let verifiedCount = 0;
  let alertCount = 0;
  let totalLatency = 0;

  for (const event of events) {
    if (event.kind === 'cypherworx') cypherworxChecks += 1;
    else firewallHandshakes += 1;

    if (event.outcome === 'Verified' || event.outcome === 'Passed' || event.outcome === 'Synced') {
      verifiedCount += 1;
    } else {
      alertCount += 1;
    }
    totalLatency += event.latencyMs;
  }

  return {
    totalEvents,
    cypherworxChecks,
    firewallHandshakes,
    verifiedCount,
    alertCount,
    avgLatencyMs: totalEvents > 0 ? Math.round(totalLatency / totalEvents) : 0,
  };
}
