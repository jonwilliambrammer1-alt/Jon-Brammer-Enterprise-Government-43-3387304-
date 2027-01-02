import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILT_IN_PROJECTS,
  OMEGA_ML_FEATURE_KEYS,
  buildOmegaNexusContextLine,
  createInitialOmegaMlState,
  evaluateOmegaNexusSnapshot,
  parseGitHubRepoUrl,
  parseProjectManifestJson,
  runOmegaMlEvolutionStep,
  sanitizeExternalProjectInput,
  type OmegaNexusSignals,
} from './omegaNexusCore';

const HEALTHY_SIGNALS: OmegaNexusSignals = {
  servicesOnline: 19,
  servicesTotal: 19,
  onlineLinksCount: 9,
  totalLinksCount: 9,
  integrityVerified: 14,
  integrityTotal: 14,
  chainsValid: true,
  aiRiseIndex: 98,
  mlGeneration: 22,
  mlConfidencePct: 92,
  vibeCheckLocked: true,
  youtubeDirectConnected: true,
  platformActive: true,
  routeGroups: 23,
  targetName: 'Jon William Brammer',
  vibeCheckDigestShort: '37c26462',
};

describe('omegaNexusCore', () => {
  it('catalogs unique built-in workspace projects across categories', () => {
    assert.ok(BUILT_IN_PROJECTS.length >= 16);
    const ids = new Set(BUILT_IN_PROJECTS.map((p) => p.id));
    assert.equal(ids.size, BUILT_IN_PROJECTS.length);
    assert.ok(BUILT_IN_PROJECTS.some((p) => p.id === 'ws-platform-server'));
    assert.ok(BUILT_IN_PROJECTS.some((p) => p.id === 'ws-youtube-vibecheck'));
    assert.ok(BUILT_IN_PROJECTS.some((p) => p.id === 'ws-recipes-workspace'));
    assert.ok(BUILT_IN_PROJECTS.some((p) => p.id === 'ws-python-core'));
  });

  it('validates GitHub repo URLs strictly and rejects unsafe URLs', () => {
    const valid = parseGitHubRepoUrl('https://github.com/octocat/hello-world');
    assert.deepEqual(valid, {
      owner: 'octocat',
      repo: 'hello-world',
      canonicalUrl: 'https://github.com/octocat/hello-world',
    });

    const withGit = parseGitHubRepoUrl('https://github.com/acme/my-ai.git');
    assert.equal(withGit?.canonicalUrl, 'https://github.com/acme/my-ai');

    assert.equal(parseGitHubRepoUrl('http://github.com/octocat/hello-world'), null);
    assert.equal(parseGitHubRepoUrl('https://evil.example/octocat/hello-world'), null);
    assert.equal(parseGitHubRepoUrl('https://169.254.169.254/latest/meta-data'), null);
    assert.equal(parseGitHubRepoUrl('https://user:pass@github.com/octocat/hello-world'), null);
    assert.equal(parseGitHubRepoUrl('https://github.com/octocat/hello-world?x=1'), null);
    assert.equal(parseGitHubRepoUrl('https://github.com/octocat/repo/extra'), null);
  });

  it('sanitizes manual external projects cleanly', () => {
    const res = sanitizeExternalProjectInput({
      name: '  <script>Voice</script> Assistant  ',
      sourceType: 'manual',
      category: 'ml-ai',
      description: 'My external voice pipeline.',
      capabilities: ['Audio ML', 'TTS!!'],
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.entry.origin, 'external');
      assert.ok(!res.entry.name.includes('<'));
      assert.deepEqual(res.entry.capabilities, ['audio-ml', 'tts']);
    }

    const badRepo = sanitizeExternalProjectInput({
      name: 'Bad',
      sourceType: 'github',
      repoUrl: 'https://notgithub.com/a/b',
    });
    assert.equal(badRepo.ok, false);
  });

  it('parses manifest JSON safely and blocks prototype keys', () => {
    const okBatch = parseProjectManifestJson(
      JSON.stringify({
        projects: [
          { name: 'External Alpha', category: 'ml-ai', version: '1.2.0', capabilities: ['nlp'] },
          { name: 'External Beta', category: 'security', description: 'Scanner tool' },
        ],
      })
    );
    assert.equal(okBatch.ok, true);
    if (okBatch.ok) {
      assert.equal(okBatch.entries.length, 2);
      assert.equal(okBatch.entries[0].metadataSummary, 'v1.2.0');
    }

    const protoAttempt = parseProjectManifestJson('{"name":"Bad","__proto__":{"polluted":true}}');
    assert.equal(protoAttempt.ok, false);
    if (!protoAttempt.ok) {
      assert.match(protoAttempt.error, /disallowed/i);
    }

    const invalid = parseProjectManifestJson('{not-json');
    assert.equal(invalid.ok, false);
  });

  it('evolves ML core weights with simplex normalization and bounded metrics', () => {
    let state = createInitialOmegaMlState();
    for (let i = 0; i < 4; i++) {
      state = runOmegaMlEvolutionStep(state, BUILT_IN_PROJECTS, HEALTHY_SIGNALS, `2027-01-01T00:00:0${i}Z`);
    }
    assert.equal(state.epoch, 4);
    assert.equal(state.history.length, 4);
    assert.ok(state.mlCoreIndex >= 90 && state.mlCoreIndex <= 100);
    assert.ok(state.confidencePct >= 55 && state.confidencePct <= 99);
    const weightSum = OMEGA_ML_FEATURE_KEYS.reduce((acc, k) => acc + state.weights[k], 0);
    assert.ok(Math.abs(weightSum - 1) < 0.002, `expected weightSum ~1, got ${weightSum}`);
  });

  it('produces deterministic canonical lock payload and reaches Nexus Peak stage when healthy', () => {
    const mlState = runOmegaMlEvolutionStep(
      createInitialOmegaMlState(),
      BUILT_IN_PROJECTS,
      HEALTHY_SIGNALS,
      '2027-01-01T00:00:00Z'
    );
    const snapA = evaluateOmegaNexusSnapshot({
      externalProjects: [],
      signals: HEALTHY_SIGNALS,
      mlState,
      nowIso: '2027-01-01T00:00:00Z',
    });
    const snapB = evaluateOmegaNexusSnapshot({
      externalProjects: [],
      signals: HEALTHY_SIGNALS,
      mlState,
      nowIso: '2027-01-01T00:05:00Z',
    });

    assert.equal(snapA.stage.id, 'prime-4.5-nexus-max');
    assert.ok(snapA.nexusReadinessScore >= 95);
    assert.deepEqual(snapA.canonicalLockPayload, snapB.canonicalLockPayload);
    const line = buildOmegaNexusContextLine(snapA);
    assert.match(line, /OmegaNexus: Omega Prime 4\.5 Nexus Peak/);
    assert.match(line, /Jon William Brammer/);
  });
});
