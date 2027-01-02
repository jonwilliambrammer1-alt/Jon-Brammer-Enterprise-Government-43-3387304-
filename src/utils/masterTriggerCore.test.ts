import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MASTER_TRIGGER_PHRASE,
  buildMasterTriggerContextLine,
  evaluateMasterTriggerSnapshot,
  isMasterTriggerMatch,
  normalizeTriggerPhrase,
  sanitizeMasterTriggerSource,
  type MasterTriggerExecutionRecord,
} from './masterTriggerCore';

describe('masterTriggerCore', () => {
  it('normalizes and matches "Apex vibe check" across casing, punctuation, and aliases', () => {
    assert.equal(normalizeTriggerPhrase('  Apex, Vibe Check!! '), 'apex vibe check');
    assert.equal(isMasterTriggerMatch('Apex vibe check'), true);
    assert.equal(isMasterTriggerMatch('APEX VIBE CHECK!'), true);
    assert.equal(isMasterTriggerMatch('Hey Apex vibe check'), true);
    assert.equal(isMasterTriggerMatch('ok apex vibe check'), true);
    assert.equal(isMasterTriggerMatch('apex vibecheck'), true);
    assert.equal(isMasterTriggerMatch('something else entirely'), false);
    assert.equal(isMasterTriggerMatch(''), false);
  });

  it('sanitizes trigger sources safely', () => {
    assert.equal(sanitizeMasterTriggerSource('voice'), 'voice');
    assert.equal(sanitizeMasterTriggerSource('typed'), 'typed');
    assert.equal(sanitizeMasterTriggerSource('api'), 'api');
    assert.equal(sanitizeMasterTriggerSource('unknown'), 'button');
  });

  it('evaluates armed and verified snapshot states and context line', () => {
    const armed = evaluateMasterTriggerSnapshot({
      history: [],
      targetName: 'Jon William Brammer',
    });
    assert.equal(armed.status, 'armed');
    assert.equal(armed.masterPhrase, MASTER_TRIGGER_PHRASE);
    assert.match(buildMasterTriggerContextLine(armed), /ARMED/);

    const run: MasterTriggerExecutionRecord = {
      id: 'mt-1',
      phrase: MASTER_TRIGGER_PHRASE,
      source: 'voice',
      triggeredAt: '2027-01-02T00:00:00Z',
      targetName: 'Jon William Brammer',
      overallStatus: 'pass',
      passedSteps: 6,
      totalSteps: 6,
      totalLatencyMs: 420,
      digestSha256: 'abcdef1234567890',
      digestShort: 'abcdef12',
      summary: 'All 6 stages passed.',
      steps: [],
    };
    const verified = evaluateMasterTriggerSnapshot({
      history: [run],
      totalRuns: 3,
      targetName: 'Jon William Brammer',
    });
    assert.equal(verified.status, 'verified');
    assert.equal(verified.totalRuns, 3);
    assert.match(buildMasterTriggerContextLine(verified), /PASS \(6\/6\) #abcdef12 runs=3/);
  });
});
