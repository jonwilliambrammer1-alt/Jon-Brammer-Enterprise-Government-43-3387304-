import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildEsimOrderSpecJson,
  maskEid,
  parseCarrierLpaString,
  sanitizeEidForSpec,
  validateEidMod97,
} from './esimProfileCore.ts';

/** Builds a valid 32-digit synthetic EID whose value mod 97 === 1. */
function makeSyntheticValidEid(prefix30: string): string {
  assert.equal(prefix30.length, 30);
  let rem = 0;
  for (const ch of `${prefix30}00`) {
    rem = (rem * 10 + Number(ch)) % 97;
  }
  const check = (98 - rem) % 97;
  return `${prefix30}${String(check).padStart(2, '0')}`;
}

describe('esimProfileCore', () => {
  it('validates 32-digit EID using ISO 7064 Mod 97-10 and masks prefix', () => {
    const validEid = makeSyntheticValidEid('890490320000010000000000000001');
    assert.equal(validEid.length, 32);
    assert.equal(validateEidMod97(validEid), true);

    const lastDigit = (Number(validEid[31]) + 1) % 10;
    const tampered = `${validEid.slice(0, 31)}${lastDigit}`;
    assert.equal(validateEidMod97(tampered), false);

    const res = sanitizeEidForSpec(validEid);
    assert.equal(res.validFormat, true);
    assert.equal(res.checksumValid, true);
    assert.equal(res.masked, maskEid(validEid));
    assert.ok(res.masked.startsWith('•'));
    assert.ok(res.masked.endsWith(validEid.slice(-6)));
    assert.ok(!res.masked.includes('89049032'));

    const short = sanitizeEidForSpec('12345');
    assert.equal(short.validFormat, false);
  });

  it('parses valid carrier-issued LPA strings and rejects malformed input', () => {
    const ok = parseCarrierLpaString('LPA:1$smdp.example-carrier.com$MATCH-ABC-123$1.2.3.4$1');
    assert.equal(ok.valid, true);
    assert.equal(ok.smdpHost, 'smdp.example-carrier.com');
    assert.equal(ok.matchingId, 'MATCH-ABC-123');
    assert.equal(ok.smdpOid, '1.2.3.4');
    assert.equal(ok.confirmationCodeRequired, true);

    assert.equal(parseCarrierLpaString('FAKE:1$host.com$id').valid, false);
    assert.equal(parseCarrierLpaString('LPA:1$notahost$id').valid, false);
    assert.equal(parseCarrierLpaString('LPA:1$smdp.example.com$').valid, false);
    assert.equal(parseCarrierLpaString('LPA:1$smdp.example.com$bad space').valid, false);
  });

  it('exports a draft JSON handoff spec honestly marked non-live without raw EID', () => {
    const doc = buildEsimOrderSpecJson({
      id: 'esim-spec-1',
      label: 'Primary Device Draft',
      deviceModel: 'Samsung Galaxy A37 5G (SM-A376U)',
      standard: 'sgp22-consumer',
      carrierName: 'Sample MVNO',
      countryCode: 'US',
      planType: 'voice-data',
      apn: 'internet',
      roamingEnabled: true,
      maskedEid: '••••••••••••••••••••••••••000181',
      eidFingerprint: 'abcdef123456',
      eidChecksumValid: true,
      notes: 'Draft order package',
      createdAt: '2027-01-02T00:00:00Z',
    });
    assert.equal(doc.liveEsimProfile, false);
    assert.equal(doc.documentType, 'draft-esim-carrier-handoff-spec');
    const serialized = JSON.stringify(doc);
    assert.ok(!serialized.includes('89049032'));
    assert.ok(serialized.includes('abcdef123456'));
  });
});
