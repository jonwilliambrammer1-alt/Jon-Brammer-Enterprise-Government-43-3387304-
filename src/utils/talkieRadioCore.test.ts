import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STANDBY_PHONE,
  TALKIE_CHANNELS,
  buildTalkieRadioContextLine,
  createInitialTalkieRadioState,
  evaluateTalkieRadioSnapshot,
  isTalkieWakePhrase,
  sanitizeChannelId,
  sanitizeRadioMessage,
  sanitizeStandbyPhone,
  sanitizeWakeSource,
  toTelHref,
} from './talkieRadioCore';

describe('talkieRadioCore', () => {
  it('starts in armed standby mode with valid default channels and phone line', () => {
    const state = createInitialTalkieRadioState('2027-01-02T00:00:00.000Z');
    const snap = evaluateTalkieRadioSnapshot({ state, targetName: 'Jon William Brammer' });
    assert.equal(snap.mode, 'standby');
    assert.equal(snap.isStandby, true);
    assert.equal(snap.activeChannel.id, 'ch-1');
    assert.equal(snap.standbyPhone, DEFAULT_STANDBY_PHONE);
    assert.equal(snap.telHref, 'tel:5125684013');
    assert.equal(TALKIE_CHANNELS.length, 4);
    assert.match(buildTalkieRadioContextLine(snap), /TalkieRadio: STANDBY\(armed\)/);
  });

  it('sanitizes phone numbers, channels, wake sources, and radio messages', () => {
    assert.equal(sanitizeStandbyPhone('+1 (512) 568-4013'), '+1 (512) 568-4013');
    assert.equal(sanitizeStandbyPhone('bad'), DEFAULT_STANDBY_PHONE);
    assert.equal(toTelHref('(512) 555-0199'), 'tel:5125550199');
    assert.equal(sanitizeChannelId('ch-3'), 'ch-3');
    assert.equal(sanitizeChannelId('ch-99'), 'ch-1');
    assert.equal(sanitizeWakeSource('phone-call'), 'phone-call');
    assert.equal(sanitizeWakeSource('unknown'), 'manual');
    assert.equal(sanitizeRadioMessage('  <b>Roger</b>   that\nover  '), 'bRoger/b that over');
  });

  it('matches trigger word and Talkie Radio wake phrases reliably', () => {
    assert.equal(isTalkieWakePhrase('Apex vibe check'), true);
    assert.equal(isTalkieWakePhrase('hey apex vibe check!'), true);
    assert.equal(isTalkieWakePhrase('radio check, apex vibe check over'), true);
    assert.equal(isTalkieWakePhrase('Apex radio'), true);
    assert.equal(isTalkieWakePhrase('Wake up Apex'), true);
    assert.equal(isTalkieWakePhrase('hello world'), false);
    assert.equal(isTalkieWakePhrase(''), false);
  });
});
