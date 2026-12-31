import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CAMERA_FEEDS,
  classifyDetectionSeverity,
  computeMockCameraBoxes,
  detectMotionBoxesFromFrames,
  rectOverlapFraction,
  rectsOverlap,
} from './cameraFeedEngine';
import { createInitialCameraAiWeights } from './laviewSecurityAiCore';

test('computeMockCameraBoxes produces bounded normalized boxes across all cameras', () => {
  const model = createInitialCameraAiWeights();
  for (const cam of CAMERA_FEEDS) {
    const boxes = computeMockCameraBoxes(cam.id, 3.2, model);
    assert.ok(boxes.length >= 1, `expected active boxes on ${cam.id}`);
    for (const box of boxes) {
      assert.ok(box.x >= 0 && box.x <= 1, `x out of bounds: ${box.x}`);
      assert.ok(box.y >= 0 && box.y <= 1, `y out of bounds: ${box.y}`);
      assert.ok(box.w > 0 && box.x + box.w <= 1.0001, `width out of bounds`);
      assert.ok(box.h > 0 && box.y + box.h <= 1.0001, `height out of bounds`);
      assert.ok(box.threatProb >= 0 && box.threatProb <= 1);
      assert.ok(box.confidencePct >= 60 && box.confidencePct <= 99);
    }
  }
});

test('raising decision threshold downgrades borderline boxes from alert to watch or nominal', () => {
  const strictModel = { ...createInitialCameraAiWeights(), threshold: 0.35 };
  const relaxedModel = { ...createInitialCameraAiWeights(), threshold: 0.78 };
  const strictBoxes = computeMockCameraBoxes('cam-front-entry', 4.5, strictModel);
  const relaxedBoxes = computeMockCameraBoxes('cam-front-entry', 4.5, relaxedModel);
  const strictAlerts = strictBoxes.filter((b) => b.severity === 'alert').length;
  const relaxedAlerts = relaxedBoxes.filter((b) => b.severity === 'alert').length;
  assert.ok(strictAlerts >= relaxedAlerts, `expected ${strictAlerts} >= ${relaxedAlerts}`);
  assert.equal(classifyDetectionSeverity(0.7, 0.65), 'alert');
  assert.equal(classifyDetectionSeverity(0.55, 0.65), 'watch');
  assert.equal(classifyDetectionSeverity(0.3, 0.65), 'nominal');
});

test('rectOverlapFraction computes accurate ROI intersection ratios', () => {
  const zone = { x: 0.3, y: 0.3, w: 0.4, h: 0.4 };
  assert.equal(rectsOverlap({ x: 0.0, y: 0.0, w: 0.2, h: 0.2 }, zone), false);
  assert.equal(rectOverlapFraction({ x: 0.0, y: 0.0, w: 0.2, h: 0.2 }, zone), 0);
  const full = rectOverlapFraction({ x: 0.4, y: 0.4, w: 0.1, h: 0.1 }, zone);
  assert.ok(Math.abs(full - 1) < 1e-9, `expected ~1, got ${full}`);
  const half = rectOverlapFraction({ x: 0.2, y: 0.4, w: 0.2, h: 0.1 }, zone);
  assert.ok(Math.abs(half - 0.5) < 0.01, `expected ~0.5, got ${half}`);
});

test('detectMotionBoxesFromFrames clusters connected motion blobs for WebRTC feeds', () => {
  const cols = 32;
  const rows = 24;
  const prev = new Uint8Array(cols * rows).fill(30);
  const curr = new Uint8Array(cols * rows).fill(30);

  // Paint a vertical person-like moving blob inside the driveway restricted zone
  for (let y = 10; y <= 18; y++) {
    for (let x = 14; x <= 17; x++) {
      curr[y * cols + x] = 140;
    }
  }
  // Single-pixel noise should be ignored by minCells
  curr[2 * cols + 2] = 200;

  const boxes = detectMotionBoxesFromFrames(
    prev,
    curr,
    cols,
    rows,
    createInitialCameraAiWeights(),
    { diffThreshold: 25, minCells: 6, nightMode: true, cameraId: 'cam-front-entry' }
  );

  assert.equal(boxes.length, 1);
  assert.equal(boxes[0].source, 'webrtc');
  assert.equal(boxes[0].label, 'Person');
  assert.equal(boxes[0].inRestrictedZone, true);
  assert.ok(boxes[0].x >= 0.4 && boxes[0].x <= 0.5);
  assert.ok(boxes[0].y >= 0.4 && boxes[0].y <= 0.5);
});
