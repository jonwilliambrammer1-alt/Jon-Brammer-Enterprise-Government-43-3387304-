import {
  summarizeBurnNotices,
  verifyBurnNoticeChain,
  type BurnNoticePersistedState,
  type BurnNoticeSeverity,
} from './burnNoticeCore.ts';
import {
  AGENCY_DESKS,
  AGENCY_SECTORS,
  summarizeAgencyBurnNotices,
  verifyAgencyBurnChain,
  type AgencyBurnState,
  type AgencyDeskId,
} from './agencyBurnNoticerCore.ts';
import type { LiveConnectivitySnapshot } from './networkConnectorsCore.ts';

export type BurnNoticePosture = 'nominal' | 'elevated' | 'critical';

export interface BurnNoticeAiRiskMetrics {
  generatedAt: string;
  burnRiskScore: number; // 0 (calm) .. 100 (highest risk load)
  posture: BurnNoticePosture;
  chainIntegrityAllValid: boolean;
  internal: {
    totalNotices: number;
    activeNotices: number;
    criticalOpen: number;
    overdueCount: number;
    containedCount: number;
    rescindedCount: number;
    archivedCount: number;
    auditEntriesCount: number;
    chainValid: boolean;
    chainReason: string;
  };
  agency: {
    desksTracked: number;
    sectorsTracked: number;
    totalNotices: number;
    activeNotices: number;
    criticalOpen: number;
    overdueCount: number;
    queuedReceipts: number;
    deliveredReceipts: number;
    acknowledgedReceipts: number;
    blockedReceipts: number;
    auditEntriesCount: number;
    chainValid: boolean;
    chainReason: string;
  };
  topOpenTargets: Array<{
    source: 'internal' | 'agency';
    id: string;
    target: string;
    severity: BurnNoticeSeverity;
    status: string;
    reason: string;
  }>;
  mlRiskFeatures: {
    riskRatio: number; // 0..1
    openLoadRatio: number; // 0..1
    blockedRatio: number; // 0..1
    chainHealthy: boolean;
    recommendedEpochs: number;
    severitySignal: 'calm' | 'elevated' | 'urgent';
  };
  recommendedActions: string[];
}

export interface BurnNoticeAiReport {
  generatedAt: string;
  source: 'gemini' | 'deterministic';
  question: string | null;
  narrative: string;
  posture: BurnNoticePosture;
  burnRiskScore: number;
  recommendedActions: string[];
  mlActivated: boolean;
  mlGeneration?: number;
  mlConfidencePct?: number;
}

export interface BurnNoticeAiSnapshot {
  metrics: BurnNoticeAiRiskMetrics;
  lastReport: BurnNoticeAiReport | null;
  advisoryConnectivity: {
    cisaReachable: boolean;
    nvdReachable: boolean;
    nvdDetail: string | null;
    cisaDetail: string | null;
  };
}

export interface BurnNoticeDraftSuggestion {
  suggestedTarget: string;
  category:
    | 'compromised-key'
    | 'revoked-channel'
    | 'rogue-endpoint'
    | 'credential-leak'
    | 'deprecated-source'
    | 'policy-violation';
  severity: BurnNoticeSeverity;
  remediation: string;
  recommendedDeskIds: AgencyDeskId[];
  source: 'gemini' | 'deterministic';
}

const SEVERITY_ORDER: Record<BurnNoticeSeverity, number> = {
  critical: 4,
  high: 3,
  elevated: 2,
  low: 1,
};

export function evaluateBurnNoticeAiMetrics(
  internalState: BurnNoticePersistedState,
  agencyState: AgencyBurnState,
  nowMs: number = Date.now()
): BurnNoticeAiRiskMetrics {
  const internalSummary = summarizeBurnNotices(internalState, nowMs);
  const internalChain = verifyBurnNoticeChain(internalState.auditLogAscending);

  const agencySummary = summarizeAgencyBurnNotices(agencyState, nowMs);
  const agencyChain = verifyAgencyBurnChain(agencyState.auditLogAscending);

  let queuedReceipts = 0;
  let deliveredReceipts = 0;
  let acknowledgedReceipts = 0;
  let blockedReceipts = 0;

  for (const notice of agencyState.notices) {
    for (const r of notice.recipients) {
      if (r.status === 'queued') queuedReceipts += 1;
      else if (r.status === 'delivered') deliveredReceipts += 1;
      else if (r.status === 'acknowledged') acknowledgedReceipts += 1;
      else if (r.status === 'blocked') blockedReceipts += 1;
    }
  }

  const totalReceipts =
    queuedReceipts + deliveredReceipts + acknowledgedReceipts + blockedReceipts;
  const blockedRatio =
    totalReceipts > 0 ? Math.round((blockedReceipts / totalReceipts) * 1000) / 1000 : 0;

  const totalOpen = internalSummary.activeNotices + agencySummary.activeNotices;
  const totalCriticalOpen = internalSummary.criticalOpen + agencySummary.criticalOpen;
  const totalOverdue = internalSummary.overdueCount + agencySummary.overdueCount;
  const chainIntegrityAllValid = internalChain.valid && agencyChain.valid;

  let risk = 0;
  risk += Math.min(30, totalOpen * 5);
  risk += Math.min(36, totalCriticalOpen * 12);
  risk += Math.min(18, totalOverdue * 6);
  risk += Math.min(16, blockedReceipts * 4);
  if (!chainIntegrityAllValid) risk += 35;
  const burnRiskScore = Math.max(0, Math.min(100, Math.round(risk)));

  const posture: BurnNoticePosture =
    !chainIntegrityAllValid || totalCriticalOpen > 0 || burnRiskScore >= 60
      ? 'critical'
      : totalOpen > 0 || blockedReceipts > 0 || burnRiskScore >= 25
      ? 'elevated'
      : 'nominal';

  const openLoadRatio = Math.min(1, Math.round((totalOpen / 8) * 1000) / 1000);
  const riskRatio = Math.round((burnRiskScore / 100) * 1000) / 1000;
  const severitySignal: BurnNoticeAiRiskMetrics['mlRiskFeatures']['severitySignal'] =
    posture === 'critical' ? 'urgent' : posture === 'elevated' ? 'elevated' : 'calm';
  const recommendedEpochs = posture === 'critical' ? 4 : posture === 'elevated' ? 3 : 2;

  const openInternal = internalState.notices
    .filter((n) => n.status === 'issued' || n.status === 'acknowledged')
    .map((n) => ({
      source: 'internal' as const,
      id: n.id,
      target: n.target,
      severity: n.severity,
      status: n.status,
      reason: n.reason.slice(0, 140),
    }));

  const openAgency = agencyState.notices
    .filter(
      (n) =>
        n.status === 'issued' || n.status === 'dispatched' || n.status === 'acknowledged'
    )
    .map((n) => ({
      source: 'agency' as const,
      id: n.id,
      target: n.target,
      severity: n.severity,
      status: n.status,
      reason: n.reason.slice(0, 140),
    }));

  const topOpenTargets = [...openInternal, ...openAgency]
    .sort((a, b) => SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity])
    .slice(0, 5);

  const recommendedActions: string[] = [];
  if (!internalChain.valid) {
    recommendedActions.push(
      'Investigate the internal Burn Notice SHA-256 chain mismatch immediately and restore from a verified backup.'
    );
  }
  if (!agencyChain.valid) {
    recommendedActions.push(
      'Investigate the All-Agency Burn Noticer SHA-256 chain mismatch before dispatching new updates.'
    );
  }
  if (totalCriticalOpen > 0) {
    recommendedActions.push(
      `Triage and contain ${totalCriticalOpen} critical open burn notice(s) across internal and agency ledgers.`
    );
  }
  if (blockedReceipts > 0) {
    recommendedActions.push(
      `Follow up on ${blockedReceipts} blocked desk delivery receipt(s) to confirm alternate routing.`
    );
  }
  if (totalOverdue > 0) {
    recommendedActions.push(
      `Review ${totalOverdue} overdue notice SLA window(s) and rotate or contain affected targets.`
    );
  }
  if (queuedReceipts > 0) {
    recommendedActions.push(
      `Dispatch or acknowledge ${queuedReceipts} queued desk receipt(s) in the All-Agency tracker.`
    );
  }
  if (recommendedActions.length === 0) {
    recommendedActions.push(
      'Both burn-notice ledgers are nominal and hash-verified; keep periodic sweeps and advisory probes active.'
    );
  }

  return {
    generatedAt: new Date(nowMs).toISOString(),
    burnRiskScore,
    posture,
    chainIntegrityAllValid,
    internal: {
      totalNotices: internalSummary.totalNotices,
      activeNotices: internalSummary.activeNotices,
      criticalOpen: internalSummary.criticalOpen,
      overdueCount: internalSummary.overdueCount,
      containedCount: internalSummary.containedCount,
      rescindedCount: internalSummary.rescindedCount,
      archivedCount: internalSummary.archivedCount,
      auditEntriesCount: internalSummary.auditEntriesCount,
      chainValid: internalChain.valid,
      chainReason: internalChain.reason,
    },
    agency: {
      desksTracked: AGENCY_DESKS.length,
      sectorsTracked: AGENCY_SECTORS.length,
      totalNotices: agencySummary.totalNotices,
      activeNotices: agencySummary.activeNotices,
      criticalOpen: agencySummary.criticalOpen,
      overdueCount: agencySummary.overdueCount,
      queuedReceipts,
      deliveredReceipts,
      acknowledgedReceipts,
      blockedReceipts,
      auditEntriesCount: agencySummary.auditEntriesCount,
      chainValid: agencyChain.valid,
      chainReason: agencyChain.reason,
    },
    topOpenTargets,
    mlRiskFeatures: {
      riskRatio,
      openLoadRatio,
      blockedRatio,
      chainHealthy: chainIntegrityAllValid,
      recommendedEpochs,
      severitySignal,
    },
    recommendedActions: recommendedActions.slice(0, 4),
  };
}

export function extractAdvisoryConnectivity(
  snapshot: LiveConnectivitySnapshot | null
): BurnNoticeAiSnapshot['advisoryConnectivity'] {
  if (!snapshot) {
    return {
      cisaReachable: false,
      nvdReachable: false,
      cisaDetail: null,
      nvdDetail: null,
    };
  }
  const cisa = snapshot.connectors.find((c) => c.id === 'cisa-kev-advisory');
  const nvd = snapshot.connectors.find((c) => c.id === 'nist-nvd-advisory');
  return {
    cisaReachable: cisa?.status === 'online',
    nvdReachable: nvd?.status === 'online',
    cisaDetail: cisa?.detail ?? null,
    nvdDetail: nvd?.detail ?? null,
  };
}

export function buildBurnNoticeAiContextLine(metrics: BurnNoticeAiRiskMetrics): string {
  return `Burn Notice AI: posture=${metrics.posture} risk=${metrics.burnRiskScore}/100 internalOpen=${metrics.internal.activeNotices} (crit=${metrics.internal.criticalOpen}) agencyOpen=${metrics.agency.activeNotices} (crit=${metrics.agency.criticalOpen}, blockedReceipts=${metrics.agency.blockedReceipts}) chains=${metrics.chainIntegrityAllValid ? 'valid' : 'ALERT'}.`;
}

export function buildBurnNoticeAiFallbackBriefing(
  metrics: BurnNoticeAiRiskMetrics,
  connectivity: LiveConnectivitySnapshot | null,
  question?: string | null
): string {
  const advisory = extractAdvisoryConnectivity(connectivity);
  const advisorySentence =
    advisory.cisaReachable || advisory.nvdReachable
      ? `Public advisory feeds show CISA KEV ${advisory.cisaReachable ? 'online' : 'unreachable'} and NIST NVD ${advisory.nvdReachable ? 'online' : 'unreachable'}.`
      : 'Public advisory feeds (CISA KEV and NIST NVD) have not been probed yet—run Connect & Activate ML to refresh live reachability.';

  const lead = question?.trim()
    ? `Regarding "${question.trim().slice(0, 80)}": `
    : '';

  return (
    `${lead}Unified Burn Notice posture is ${metrics.posture.toUpperCase()} (${metrics.burnRiskScore}/100 risk score) with ${metrics.internal.activeNotices} active internal notice(s) (${metrics.internal.criticalOpen} critical) and ${metrics.agency.activeNotices} active agency notice(s) across ${metrics.agency.desksTracked} tracked local desks (${metrics.agency.blockedReceipts} blocked, ${metrics.agency.queuedReceipts} queued receipt(s)). ` +
    `Both SHA-256 audit chains are currently ${metrics.chainIntegrityAllValid ? 'verified valid' : 'FLAGGED for immediate review'}. ` +
    `${advisorySentence} Top action: ${metrics.recommendedActions[0]}`
  );
}

export function buildBurnNoticeAiPrompt(
  metrics: BurnNoticeAiRiskMetrics,
  connectivity: LiveConnectivitySnapshot | null,
  mlContextSummary: string,
  userQuestion?: string | null
): string {
  const targets =
    metrics.topOpenTargets.length > 0
      ? metrics.topOpenTargets
          .map((t) => `- [${t.source.toUpperCase()}] ${t.id} (${t.severity}, ${t.status}) target="${t.target}": ${t.reason}`)
          .join('\n')
      : '- None open';

  const advisory = extractAdvisoryConnectivity(connectivity);
  const q = userQuestion?.trim()
    ? `Operator question: ${userQuestion.trim().slice(0, 500)}`
    : 'Provide a concise 3-sentence defensive triage briefing covering internal notices, all-agency local desk status, public advisory reachability, and the single highest-priority containment step.';

  return [
    'You are the Burn Notice & All-Agency Advisory AI inside a defensive software workspace.',
    'GROUNDING RULES: Use ONLY the verified telemetry below. Clearly treat agency entries as local workspace tracking desks—never claim classified access, real government clearances, or that external government orders were transmitted.',
    `Posture: ${metrics.posture.toUpperCase()} | Risk Score: ${metrics.burnRiskScore}/100`,
    `Internal Ledger: ${metrics.internal.activeNotices} active (${metrics.internal.criticalOpen} critical, ${metrics.internal.overdueCount} overdue), ${metrics.internal.containedCount} contained, chain=${metrics.internal.chainValid ? 'VALID' : 'BROKEN'}`,
    `All-Agency Local Tracker: ${metrics.agency.desksTracked} desks across ${metrics.agency.sectorsTracked} sectors, ${metrics.agency.activeNotices} active (${metrics.agency.criticalOpen} critical), receipts(queued=${metrics.agency.queuedReceipts}, delivered=${metrics.agency.deliveredReceipts}, ack=${metrics.agency.acknowledgedReceipts}, blocked=${metrics.agency.blockedReceipts}), chain=${metrics.agency.chainValid ? 'VALID' : 'BROKEN'}`,
    `Public Advisory Feeds: CISA KEV=${advisory.cisaReachable ? advisory.cisaDetail || 'online' : 'not yet verified/offline'}, NIST NVD=${advisory.nvdReachable ? advisory.nvdDetail || 'online' : 'not yet verified/offline'}`,
    `ML & Network Mesh: ${mlContextSummary}`,
    'Top open notices:',
    targets,
    'Deterministic action queue:',
    metrics.recommendedActions.map((a, i) => `${i + 1}. ${a}`).join('\n'),
    q,
  ].join('\n');
}

export function buildDeterministicDraftSuggestion(summary: string): BurnNoticeDraftSuggestion {
  const lower = summary.toLowerCase();
  let category: BurnNoticeDraftSuggestion['category'] = 'policy-violation';
  let severity: BurnNoticeSeverity = 'elevated';
  let remediation = 'Review the affected resource, verify SHA-256 baseline hashes, and record closure steps.';
  const desks = new Set<AgencyDeskId>(['cyber-defense', 'legal-compliance']);

  if (lower.includes('key') || lower.includes('token') || lower.includes('secret') || lower.includes('hmac')) {
    category = 'compromised-key';
    severity = 'critical';
    remediation = 'Rotate the affected signing/encryption key immediately and revoke tokens from the prior epoch.';
    desks.add('key-custody');
    desks.add('cisa');
  } else if (lower.includes('credential') || lower.includes('password') || lower.includes('leak') || lower.includes('exposed')) {
    category = 'credential-leak';
    severity = 'critical';
    remediation = 'Invalidate the exposed credential, rotate secrets, and audit access logs for unauthorized requests.';
    desks.add('key-custody');
    desks.add('privacy-office');
  } else if (lower.includes('endpoint') || lower.includes('rogue') || lower.includes('ssrf') || lower.includes('ip')) {
    category = 'rogue-endpoint';
    severity = 'high';
    remediation = 'Remove the endpoint from allowlists, verify origin guards, and require fresh attestation before restoring.';
    desks.add('vendor-watch');
    desks.add('cisa');
  } else if (lower.includes('channel') || lower.includes('webhook') || lower.includes('relay')) {
    category = 'revoked-channel';
    severity = 'high';
    remediation = 'Disable dispatch on the revoked channel and archive the last verified transcript.';
    desks.add('field-comms');
  } else if (lower.includes('legacy') || lower.includes('deprecated') || lower.includes('old')) {
    category = 'deprecated-source';
    severity = 'elevated';
    remediation = 'Cut over downstream consumers to the replacement endpoint and retire the legacy source.';
    desks.add('vendor-watch');
  }

  const slug = summary
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);

  return {
    suggestedTarget: slug ? `${slug}-REV` : 'PENDING-TARGET-REV',
    category,
    severity,
    remediation,
    recommendedDeskIds: Array.from(desks),
    source: 'deterministic',
  };
}
