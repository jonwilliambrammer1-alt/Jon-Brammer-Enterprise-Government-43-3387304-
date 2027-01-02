import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_DEVICE_MODEL,
  DEFAULT_DEVICE_NAME,
  createInitialDeviceProfileState,
  evaluateDeviceProfileSnapshot,
  maskImei,
  maskSerial,
  sanitizeDeviceSubsystems,
  validateImeiLuhn,
} from './deviceProfileCore.ts';

describe('deviceProfileCore', () => {
  it('defaults to Samsung Galaxy A37 5G (SM-A376U) with all workspace subsystems linked and no hardcoded raw identifiers', () => {
    const state = createInitialDeviceProfileState();
    const snap = evaluateDeviceProfileSnapshot({ state });
    assert.equal(snap.deviceName, DEFAULT_DEVICE_NAME);
    assert.equal(snap.modelNumber, DEFAULT_DEVICE_MODEL);
    assert.equal(snap.linkedCount, snap.totalSubsystems);
    assert.equal(snap.hasIdentifiersStored, false);
    assert.equal(snap.maskedImei, '');
    assert.equal(snap.maskedSerial, '');
  });

  it('masks IMEIs and serial numbers without leaking full values', () => {
    // Synthetic test IMEI (all zeros passes Luhn; safe synthetic value)
    const masked = maskImei('490154203237518');
    assert.equal(masked, '••••••-••-••••••-7518');
    assert.ok(!masked.includes('490154'));

    const sMasked = maskSerial('TESTSERIAL999');
    assert.equal(sMasked, '••••••••999');
    assert.ok(!sMasked.includes('TESTSERIAL'));
  });

  it('validates 15-digit IMEI strings with Luhn checksum accurately', () => {
    assert.equal(validateImeiLuhn('490154203237518'), true);
    assert.equal(validateImeiLuhn('490154203237519'), false);
    assert.equal(validateImeiLuhn('12345'), false);
  });

  it('filters unknown subsystem IDs safely', () => {
    const cleaned = sanitizeDeviceSubsystems(['master-trigger', 'bogus-id', 'talkie-radio', 'talkie-radio']);
    assert.deepEqual(cleaned, ['master-trigger', 'talkie-radio']);
  });
});
