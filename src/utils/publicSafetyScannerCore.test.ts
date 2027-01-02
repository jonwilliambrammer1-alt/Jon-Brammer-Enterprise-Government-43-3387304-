import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LE_EQUIPMENT_CATALOG,
  PUBLIC_SAFETY_BANDS,
  createInitialPublicSafetyState,
  evaluatePublicSafetySnapshot,
  filterEquipmentCatalog,
  sanitizeBandId,
  sanitizeCustomStreamUrl,
  sanitizeEquipmentId,
  sanitizeSquelchLevel,
} from './publicSafetyScannerCore.ts';

describe('publicSafetyScannerCore', () => {
  it('initializes with real US public safety bands, full equipment reference, and zero fake detections', () => {
    const state = createInitialPublicSafetyState();
    const snap = evaluatePublicSafetySnapshot({ state });
    assert.equal(snap.logs.length, 0);
    assert.equal(snap.bands.length, PUBLIC_SAFETY_BANDS.length);
    assert.ok(snap.bands.length >= 10);
    assert.equal(snap.equipmentCounts.total, LE_EQUIPMENT_CATALOG.length);
    assert.ok(snap.equipmentCounts.total >= 16);
    assert.ok(snap.equipmentCatalog.every((e) => e.browserDetectable === false));
  });

  it('sanitizes stream URLs, band IDs, equipment IDs, and squelch level strictly', () => {
    assert.equal(sanitizeCustomStreamUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeCustomStreamUrl('data:text/html,<script>'), '');
    assert.equal(
      sanitizeCustomStreamUrl('https://broadcastify.example.org/live.mp3'),
      'https://broadcastify.example.org/live.mp3'
    );
    assert.equal(sanitizeBandId('unknown-band'), 'ps-700-p25');
    assert.equal(sanitizeBandId('ps-vlaw31'), 'ps-vlaw31');
    assert.equal(sanitizeEquipmentId('eq-radar-ka'), 'eq-radar-ka');
    assert.equal(sanitizeEquipmentId('nonexistent'), null);
    assert.equal(sanitizeSquelchLevel(99), 10);
    assert.equal(sanitizeSquelchLevel(-5), 0);
  });

  it('filters equipment catalog accurately by category and search query', () => {
    const speed = filterEquipmentCatalog('speed-traffic', '');
    assert.ok(speed.length >= 5);
    assert.ok(speed.every((i) => i.category === 'speed-traffic'));

    const alpr = filterEquipmentCatalog('all', 'license plate');
    assert.ok(alpr.some((i) => i.id === 'eq-alpr'));

    const empty = filterEquipmentCatalog('optical-surveillance', '34.7 ghz');
    assert.equal(empty.length, 0);
  });
});
