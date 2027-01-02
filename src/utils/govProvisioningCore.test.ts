import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CARRIER_ADAPTER_CATALOG,
  COMPANY_ONBOARDING_CHECKLIST,
  buildProvisioningExportCsv,
  createInitialGovProvisioningState,
  csvEscapeCell,
  evaluateAdapterReadiness,
  evaluateGovProvisioningSnapshot,
  sanitizeCountryCode,
  sanitizeImeiForQueue,
} from './govProvisioningCore.ts';

describe('govProvisioningCore', () => {
  it('starts empty with all carrier adapters honestly marked credentials-required', () => {
    const state = createInitialGovProvisioningState('Test Mobility Co');
    const snap = evaluateGovProvisioningSnapshot({ state });
    assert.equal(snap.accounts.length, 0);
    assert.equal(snap.requests.length, 0);
    assert.equal(snap.adapters.length, CARRIER_ADAPTER_CATALOG.length);
    assert.ok(snap.adapters.every((a) => a.status === 'credentials-required'));
    assert.equal(snap.adapterReadiness.length, CARRIER_ADAPTER_CATALOG.length);
    assert.equal(snap.metrics.envConfiguredAdapters, 0);
    assert.equal(snap.metrics.credentialsRequiredAdapters, CARRIER_ADAPTER_CATALOG.length);
    assert.equal(snap.onboardingChecklist.length, COMPANY_ONBOARDING_CHECKLIST.length);
  });

  it('evaluates env var readiness using strict boolean presence without exposing values', () => {
    const tmobile = CARRIER_ADAPTER_CATALOG.find((a) => a.id === 'adapter-tmobile-gov')!;
    const empty = evaluateAdapterReadiness(tmobile, {});
    assert.equal(empty.status, 'credentials-required');
    assert.equal(empty.configuredCount, 0);
    assert.equal(empty.requiredCount, 2);
    assert.deepEqual(empty.missingVars, ['TMOBILE_GOV_BASE_URL', 'TMOBILE_GOV_API_KEY']);

    const partial = evaluateAdapterReadiness(tmobile, { TMOBILE_GOV_BASE_URL: true });
    assert.equal(partial.status, 'credentials-required');
    assert.equal(partial.configuredCount, 1);
    assert.deepEqual(partial.configuredVars, ['TMOBILE_GOV_BASE_URL']);
    assert.deepEqual(partial.missingVars, ['TMOBILE_GOV_API_KEY']);

    // Truthy non-boolean value must NOT count as configured
    const nonBoolean = evaluateAdapterReadiness(tmobile, {
      TMOBILE_GOV_BASE_URL: 'secret-value' as unknown as boolean,
      TMOBILE_GOV_API_KEY: true,
    });
    assert.equal(nonBoolean.status, 'credentials-required');
    assert.ok(!JSON.stringify(nonBoolean).includes('secret-value'));

    const complete = evaluateAdapterReadiness(tmobile, {
      TMOBILE_GOV_BASE_URL: true,
      TMOBILE_GOV_API_KEY: true,
    });
    assert.equal(complete.status, 'env-configured');
    assert.equal(complete.configuredCount, 2);
    assert.equal(complete.missingVars.length, 0);

    const state = createInitialGovProvisioningState('Test Mobility Co');
    const snap = evaluateGovProvisioningSnapshot({
      state,
      envPresence: { TMOBILE_GOV_BASE_URL: true, TMOBILE_GOV_API_KEY: true },
    });
    assert.equal(snap.metrics.envConfiguredAdapters, 1);
    assert.equal(snap.metrics.credentialsRequiredAdapters, CARRIER_ADAPTER_CATALOG.length - 1);
  });

  it('normalizes country codes and validates/masks IMEIs for queue entries', () => {
    assert.equal(sanitizeCountryCode('uk'), 'UK');
    assert.equal(sanitizeCountryCode('123'), 'US');

    const bad = sanitizeImeiForQueue('999');
    assert.equal(bad.validFormat, false);

    const good = sanitizeImeiForQueue('490154203237518');
    assert.equal(good.validFormat, true);
    assert.equal(good.luhnValid, true);
    assert.equal(good.masked, '••••••-••-••••••-7518');
  });

  it('neutralizes CSV formula injection in batch export', () => {
    assert.equal(csvEscapeCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
    const csv = buildProvisioningExportCsv([
      {
        id: 'req-1',
        accountId: 'acc-1',
        accountName: 'Sample Dept',
        countryCode: 'US',
        deviceModel: 'SM-A376U',
        simType: 'esim',
        carrierAdapterId: 'adapter-gsma-smdp',
        carrierAdapterName: 'GSMA SM-DP+',
        maskedImei: '••••••-••-••••••-7518',
        imeiFingerprint: 'abc123def456',
        imeiLuhnValid: true,
        status: 'ready-for-carrier',
        notes: '+formula',
        createdAt: '2027-01-02T00:00:00Z',
        updatedAt: '2027-01-02T00:00:00Z',
      },
    ]);
    assert.ok(csv.includes('RequestID,AccountName'));
    assert.ok(csv.includes(`"'+formula"`));
  });
});
