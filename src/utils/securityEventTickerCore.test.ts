import test from 'node:test';
import assert from 'node:assert/strict';
import { CYPHERWORX_COURSES } from '../data/userDocuments';
import { createInitialTacticalGridState } from './tacticalGridCore';
import {
  MAX_TICKER_EVENTS,
  appendSecurityEvent,
  buildCypherWorxCredentialEvent,
  buildFirewallHandshakeEvent,
  createInitialSecurityEventFeed,
  filterSecurityEvents,
  formatTickerTime,
  summarizeSecurityTickerStats,
} from './securityEventTickerCore';

const SAMPLE_ISO = '2026-12-28T16:20:00.000Z';

test('buildCypherWorxCredentialEvent produces deterministic verified credential records', () => {
  const course = CYPHERWORX_COURSES.find((c) => c.status === 'Passed')!;
  const eventA = buildCypherWorxCredentialEvent({
    course,
    timestampIso: SAMPLE_ISO,
    sequence: 1,
  });
  const eventB = buildCypherWorxCredentialEvent({
    course,
    timestampIso: SAMPLE_ISO,
    sequence: 1,
  });

  assert.equal(eventA.kind, 'cypherworx');
  assert.equal(eventA.sourceLabel, 'CypherWorx');
  assert.equal(eventA.digest, eventB.digest);
  assert.equal(eventA.digest.length, 12);
  assert.ok(eventA.outcome === 'Verified' || eventA.outcome === 'Passed');
  assert.ok(eventA.latencyMs >= 14 && eventA.latencyMs < 42);
});

test('buildFirewallHandshakeEvent reflects firewall rule mode accurately', () => {
  const grid = createInitialTacticalGridState(SAMPLE_ISO);
  const enforcingRule = grid.rules.find((r) => r.mode === 'enforcing')!;
  const blockingRule = grid.rules.find((r) => r.mode === 'blocking')!;
  const monitoringRule = grid.rules.find((r) => r.mode === 'monitoring')!;

  const enforcingEv = buildFirewallHandshakeEvent({
    rule: enforcingRule,
    timestampIso: SAMPLE_ISO,
    sequence: 2,
  });
  const blockingEv = buildFirewallHandshakeEvent({
    rule: blockingRule,
    timestampIso: SAMPLE_ISO,
    sequence: 3,
  });
  const monitoringEv = buildFirewallHandshakeEvent({
    rule: monitoringRule,
    timestampIso: SAMPLE_ISO,
    sequence: 4,
  });

  assert.equal(enforcingEv.outcome, 'Synced');
  assert.equal(blockingEv.outcome, 'Blocked');
  assert.equal(monitoringEv.outcome, 'Challenged');
  assert.equal(enforcingEv.metricLabel, `${enforcingEv.latencyMs}ms`);
});

test('createInitialSecurityEventFeed interleaves real CypherWorx and firewall events', () => {
  const grid = createInitialTacticalGridState(SAMPLE_ISO);
  const feed = createInitialSecurityEventFeed({
    courses: CYPHERWORX_COURSES,
    rules: grid.rules,
    nowIso: SAMPLE_ISO,
    count: 12,
  });

  assert.equal(feed.length, 12);
  const stats = summarizeSecurityTickerStats(feed);
  assert.equal(stats.totalEvents, 12);
  assert.equal(stats.cypherworxChecks, 6);
  assert.equal(stats.firewallHandshakes, 6);
  assert.ok(stats.avgLatencyMs > 0);
});

test('appendSecurityEvent prepends, deduplicates, and caps stream length', () => {
  const grid = createInitialTacticalGridState(SAMPLE_ISO);
  const initial = createInitialSecurityEventFeed({
    courses: CYPHERWORX_COURSES,
    rules: grid.rules,
    nowIso: SAMPLE_ISO,
    count: 6,
  });

  const duplicate = initial[2];
  const deduped = appendSecurityEvent(initial, duplicate, 10);
  assert.equal(deduped[0].id, duplicate.id);
  assert.equal(deduped.length, 6);

  let stream = initial;
  for (let i = 0; i < MAX_TICKER_EVENTS + 10; i += 1) {
    const ev = buildFirewallHandshakeEvent({
      rule: grid.rules[i % grid.rules.length],
      timestampIso: new Date(Date.parse(SAMPLE_ISO) + i * 1000).toISOString(),
      sequence: 100 + i,
    });
    stream = appendSecurityEvent(stream, ev);
  }
  assert.equal(stream.length, MAX_TICKER_EVENTS);
});

test('filterSecurityEvents isolates event kinds accurately', () => {
  const grid = createInitialTacticalGridState(SAMPLE_ISO);
  const feed = createInitialSecurityEventFeed({
    courses: CYPHERWORX_COURSES,
    rules: grid.rules,
    nowIso: SAMPLE_ISO,
    count: 10,
  });

  assert.equal(filterSecurityEvents(feed, 'all').length, 10);
  assert.equal(filterSecurityEvents(feed, 'cypherworx').length, 5);
  assert.equal(filterSecurityEvents(feed, 'firewall').length, 5);
  assert.ok(filterSecurityEvents(feed, 'cypherworx').every((e) => e.kind === 'cypherworx'));
  assert.ok(filterSecurityEvents(feed, 'firewall').every((e) => e.kind === 'firewall'));
});

test('formatTickerTime handles valid and invalid timestamps safely', () => {
  assert.match(formatTickerTime(SAMPLE_ISO), /^\d{2}:\d{2}:\d{2}$/);
  assert.equal(formatTickerTime('not-a-date'), '--:--:--');
});
