import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EVOLUTION_PROFILES,
  buildHydraBriefFromUnifiedBuild,
  runUnifiedIntelligenceBuild,
} from './unifiedBuildCore';

test('all 4 evolution profiles execute real unified ML builds with valid metrics', () => {
  assert.equal(EVOLUTION_PROFILES.length, 4);

  let prevScore: number | null = null;
  for (let i = 0; i < EVOLUTION_PROFILES.length; i++) {
    const profile = EVOLUTION_PROFILES[i];
    const report = runUnifiedIntelligenceBuild({
      profileId: profile.id,
      buildNumber: i + 1,
      previousScore: prevScore,
      metaCoreReadiness: 100,
      metaCoreDomains: 8,
      metaCoreTotalDomains: 8,
    });

    assert.equal(report.profileId, profile.id);
    assert.equal(report.engines.length, 6);
    assert.equal(report.hyperMlEntries.length, 3);
    assert.ok(report.compositeScore > 0 && report.compositeScore <= 100);
    assert.ok(report.evolutionIdeas.length >= 1);
    if (prevScore !== null) {
      assert.equal(
        report.deltaFromPrevious,
        Math.round((report.compositeScore - prevScore) * 10) / 10
      );
    } else {
      assert.equal(report.deltaFromPrevious, null);
    }
    prevScore = report.compositeScore;
  }
});

test('buildHydraBriefFromUnifiedBuild formats every engine metric cleanly', () => {
  const report = runUnifiedIntelligenceBuild({
    profileId: 'balanced',
    buildNumber: 1,
    metaCoreReadiness: 96,
    metaCoreDomains: 8,
    metaCoreTotalDomains: 8,
  });
  const brief = buildHydraBriefFromUnifiedBuild(report);
  assert.match(brief, /Unified Intelligence Build #1/);
  assert.match(brief, /Balanced Fusion/);
  assert.match(brief, /Deep MLP Sweep=/);
  assert.match(brief, /Hyper-ML Tournament=/);
  assert.match(brief, /Ridge Poly Predictor=/);
  assert.match(brief, /K-Means\+\+ Detector=/);
  assert.match(brief, /Intent Router \(NLP\)=/);
  assert.match(brief, /Meta Core Build One=/);
});
