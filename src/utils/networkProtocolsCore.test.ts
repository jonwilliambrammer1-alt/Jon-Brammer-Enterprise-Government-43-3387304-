import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NETWORK_PROTOCOLS,
  OSI_LAYERS,
  buildEncapsulationStack,
  computeProtocolSummary,
  createPolicyForPreset,
  filterNetworkProtocols,
  getLayerComplianceStats,
} from './networkProtocolsCore';

test('catalog covers all 7 OSI layers with unique protocol IDs', () => {
  const ids = new Set<string>();
  for (const proto of NETWORK_PROTOCOLS) {
    assert.equal(ids.has(proto.id), false, `Duplicate protocol id: ${proto.id}`);
    ids.add(proto.id);
    assert.ok(proto.osiLayer >= 1 && proto.osiLayer <= 7);
    assert.ok(proto.name.trim().length > 0);
    assert.ok(proto.hardeningGuidance.trim().length > 0);
  }
  assert.equal(OSI_LAYERS.length, 7);
  for (const meta of OSI_LAYERS) {
    const count = NETWORK_PROTOCOLS.filter((p) => p.osiLayer === meta.layer).length;
    assert.ok(count >= 4, `Layer ${meta.layer} (${meta.name}) should have at least 4 protocols`);
  }
});

test('hardened and zero-trust presets block every legacy protocol', () => {
  const hardened = createPolicyForPreset('hardened');
  const zeroTrust = createPolicyForPreset('zero-trust');

  for (const proto of NETWORK_PROTOCOLS) {
    if (proto.securityStatus === 'legacy') {
      assert.equal(hardened[proto.id], 'block', `Expected ${proto.id} blocked in hardened`);
      assert.equal(zeroTrust[proto.id], 'block', `Expected ${proto.id} blocked in zero-trust`);
    }
    if (proto.securityStatus === 'plaintext') {
      assert.equal(zeroTrust[proto.id], 'block', `Expected ${proto.id} blocked in zero-trust`);
    }
    if (proto.securityStatus === 'encrypted') {
      assert.equal(hardened[proto.id], 'enforce', `Expected ${proto.id} enforced in hardened`);
      assert.equal(zeroTrust[proto.id], 'enforce', `Expected ${proto.id} enforced in zero-trust`);
    }
  }

  const ztSummary = computeProtocolSummary(NETWORK_PROTOCOLS, zeroTrust);
  assert.equal(ztSummary.legacyBlockedPct, 100);
  assert.equal(ztSummary.enforced + ztSummary.audited + ztSummary.blocked, ztSummary.total);
});

test('browser-native preset enforces only web-runtime protocols and filters accurately', () => {
  const policy = createPolicyForPreset('browser-native');
  const nativeList = filterNetworkProtocols(NETWORK_PROTOCOLS, policy, {
    browserNativeOnly: true,
  });
  assert.ok(nativeList.length >= 10);
  assert.ok(nativeList.every((p) => p.browserNative));
  assert.ok(nativeList.some((p) => p.id === 'https'));
  assert.ok(nativeList.some((p) => p.id === 'webrtc'));
  assert.equal(policy['http1'], 'block');
  assert.equal(policy['https'], 'enforce');
  assert.equal(policy['bgp'], 'audit');
});

test('filtering by OSI layer, security status, policy action, and search query works cleanly', () => {
  const policy = createPolicyForPreset('hardened');
  const l4 = filterNetworkProtocols(NETWORK_PROTOCOLS, policy, { osiLayer: 4 });
  assert.ok(l4.length >= 5);
  assert.ok(l4.every((p) => p.osiLayer === 4));

  const tlsResults = filterNetworkProtocols(NETWORK_PROTOCOLS, policy, {
    osiLayer: 4,
    query: 'tls',
  });
  assert.ok(tlsResults.some((p) => p.id === 'tls13'));
  assert.ok(tlsResults.some((p) => p.id === 'dtls13'));

  const blocked = filterNetworkProtocols(NETWORK_PROTOCOLS, policy, { policyAction: 'block' });
  assert.ok(blocked.length >= 4);
  assert.ok(blocked.every((p) => p.securityStatus === 'legacy'));
});

test('layer compliance stats sum to total catalog size', () => {
  const policy = createPolicyForPreset('hardened');
  const stats = getLayerComplianceStats(NETWORK_PROTOCOLS, policy);
  assert.equal(stats.length, 7);
  const sum = stats.reduce((acc, s) => acc + s.total, 0);
  assert.equal(sum, NETWORK_PROTOCOLS.length);
});

test('encapsulation stack builder returns ordered L7 through L1 layers', () => {
  const webrtcStack = buildEncapsulationStack('webrtc');
  assert.equal(webrtcStack.length, 7);
  assert.deepEqual(
    webrtcStack.map((l) => l.layer),
    [7, 6, 5, 4, 3, 2, 1]
  );
  assert.ok(webrtcStack[3].protocol.includes('DTLS'));

  const http3Stack = buildEncapsulationStack('http3');
  assert.ok(http3Stack[3].protocol.includes('QUIC'));
  assert.equal(http3Stack[3].pdu, 'Datagram');
});
