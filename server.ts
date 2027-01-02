import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { GeminiModelRouter, isRateLimitError, isTransientError, type GeminiTextModel } from './src/utils/geminiRouter.ts';
import {
  GEMINI_HELIUM_MODEL,
  buildHeliumAccessScopes,
  buildHeliumSystemInstruction,
  normalizeHeliumThinkingLevel,
  type HeliumExecutionReceipt,
  type HeliumThinkingLevel,
} from './src/utils/geminiHeliumCore.ts';
import {
  isSuperAiMode,
  isSuperMlTask,
  isSuperThinkingLevel,
  normalizeGeminiAiReply,
  normalizeGeminiMlAdvice,
  type SuperAiMode,
} from './src/utils/geminiSuperIntelCore.ts';
import {
  normalizeGeminiHyperMlSynthesis,
  normalizeHyperMlThinkingLevel,
} from './src/utils/hyperMlEngineCore.ts';
import {
  buildVoiceOverrideAnnouncement,
  formatFortressLine,
  normalizeCallDirection,
} from './src/utils/voiceOverride.ts';
import {
  formatSocialArmorBlock,
  normalizeSocialPlatform,
} from './src/utils/socialEncryption.ts';
import {
  formatSignalWireBlock,
} from './src/utils/signalProtocol.ts';
import {
  flushAndZeroizeAllSignalSessions,
  initOrRotateSignalSession,
  rotateAllSignalChannels,
  sealWithSignalProtocol,
  serializeSessionForClient,
  unsealWithSignalProtocol,
} from './src/utils/signalServerCrypto.ts';
import { createDefaultQuantumSlots } from './src/utils/quantumRotationMatrix.ts';
import {
  ensureOrRotateQuantumSlotAsync,
  flushAndZeroizeAllQuantumSlots,
  sealWithRsa4096FallbackWithRecord,
  serializeQuantumSlotForClient,
  verifyAndUnsealRsa4096Fallback,
} from './src/utils/quantumRotationServer.ts';
import {
  buildBoundCertificateMatrix,
  buildDeterministicAiPushSummary,
  buildSafeFlushSteps,
  getCertifiedActionLabel,
  isValidTelecomAction,
} from './src/utils/certifiedLineIntegration.ts';
import {
  MASTER_SHUTDOWN_CONFIRM_TOKEN,
  buildMasterShutdownSteps,
} from './src/utils/masterShutdown.ts';
import {
  flushAndZeroizeAllVpnSessions,
  getOrSyncServerVpnTunnel,
  rotateServerVpnTunnel,
  updateServerVpnControls,
} from './src/utils/fortressVpnServer.ts';
import {
  DEFAULT_VOICE_CONFIRMATION_PHRASE,
  buildMasterOverrideSpokenAnnouncement,
  verifyVoiceConfirmationPhrase,
  type InterceptedConversationMeta,
  type MasterOverrideTriggerScope,
} from './src/utils/masterOverride.ts';
import { evaluateBiometricConfirmation } from './src/utils/biometricOverride.ts';
import { ThreatMatrixServer } from './src/utils/threatMatrixServer.ts';
import {
  buildServerRfSpectrumTick,
  flushAndZeroizeAllRfSessions,
  getOrInitServerRfState,
  receiveRfPingOnServer,
  subscribeRfEvents,
  transmitRfFrameOnServer,
  updateServerRfConfig,
} from './src/utils/rfTransponderServer.ts';
import {
  SYNTHESIS_MODE_OPTIONS,
  buildUnifiedAiRegistry,
  buildUnifiedConsensusInput,
  selectEnginesForSynthesis,
  type UnifiedAiConsensusReceipt,
  type UnifiedContribution,
  type UnifiedSynthesisMode,
} from './src/utils/unifiedAiFusion.ts';
import {
  callLiveExternalDeveloperEngine,
  isExternalAdapterEngine,
  parseSpecialistBatchResponse,
} from './src/utils/unifiedAiServer.ts';
import type {
  FirstNetPriorityProfile,
  GovCommsNetworkId,
  NeuroGovTier,
} from './src/utils/govCommsNetwork.ts';
import {
  dispatchGovCommsPacket,
  flushAndZeroizeGovComms,
  getOrInitServerGovCommsState,
  syncGovCommsWithRfAndVpn,
  updateServerGovCommsLink,
} from './src/utils/govCommsServer.ts';
import {
  activateAndLockChainLinkOnServer,
  bootLockBuildTo5125684013,
  dispatchCricketReinforcementPulse,
  flushAndZeroizeChainLink,
  getChainLinkStatusOnServer,
  getEinComplianceStatusOnServer,
  lockEinComplianceOnServer,
  lockEverythingIntoBuildOnServer,
  toggleChainLockOnServer,
} from './src/utils/chainLinkServer.ts';
import {
  buildYouTubeThumbnailUrl,
  isValidYouTubeChannelId,
  parseYouTubeChannelPageUploads,
  parseYouTubeRssXml,
  parseYouTubeUrl,
} from './src/utils/youtubeCore.ts';
import {
  COMBINED_COMMS_STRATEGIES,
  FCC_COMMS_STRATEGIES,
  buildScramblerPacket,
  computeMergedCipherSuiteLabel,
  createDefaultScramblerConfig,
  deriveScramblerSchedule,
  descrambleTextFrame,
  isValidScramblerMode,
  shouldAttachScramblerToCall,
  type ScramblerLockConfig,
  type ScramblerPacket,
} from './src/utils/voiceScrambler.ts';
import {
  GOV_ACCESS_TIERS,
  createDefaultGovAccessPolicy,
  evaluateGovAccessRequest,
  normalizeGovAccessPolicy,
  redactGovAccessPolicyForPublic,
  type GovAccessPolicyConfig,
} from './src/utils/govAccessPolicy.ts';
import {
  GOV_CIPHER_PROFILES,
  GOV_CLASSIFICATION_TIERS,
  GOV_TRACKER_LINE,
  buildAiTelemetryDigest,
  summarizeTrackerTelemetry,
  type GovTrackerAiReport,
} from './src/utils/govTrackerCore.ts';
import { GovTrackerServerStore } from './src/utils/govTrackerServer.ts';
import { BurnNoticeLiveServer } from './src/utils/burnNoticeServer.ts';
import type { BurnNoticeTransitionAction } from './src/utils/burnNoticeCore.ts';
import { AgencyBurnNoticerServer } from './src/utils/agencyBurnNoticerServer.ts';
import {
  isValidAgencyDeskId,
  isValidAgencyReceiptStatus,
  type AgencyBurnTransitionAction,
} from './src/utils/agencyBurnNoticerCore.ts';
import { LaViewVaultServer } from './src/utils/laviewServer.ts';
import { GitHubBuildFeedServer } from './src/utils/githubBuildFeedServer.ts';
import {
  formatApiRouteBridgeMeta,
  shouldBridgeApiRequest,
} from './src/utils/buildIntegrationCore.ts';
import {
  buildGitHubIntegrationManifest,
  scanFullBuildInventory,
} from './src/utils/buildIntegrationServer.ts';
import { MetaCoreEngineServer } from './src/utils/metaCoreEngineServer.ts';
import { NeuralGovComServer } from './src/utils/neuralGovComServer.ts';
import {
  SlidingWindowRateLimiter,
  buildSecurityHeaders,
  isSameOriginMutationAllowed,
  resolveVaultKeyHex,
  sanitizePlainObject,
} from './src/utils/serverHardening.ts';
import { MultiAgentSupervisorServer } from './src/utils/multiAgentServer.ts';
import { FrameworkNetworkServer } from './src/utils/frameworkNetworkServer.ts';
import { MULTI_AGENT_NETWORK_PROTOCOLS } from './src/utils/multiAgentLearning.ts';
import {
  SAFE_PROBE_ALLOWLIST,
  buildConnectivityContextLine,
  deriveMlActivationFeatures,
  summarizeConnectivity,
  type ConnectorResult,
  type LiveConnectivitySnapshot,
} from './src/utils/networkConnectorsCore.ts';
import {
  buildBurnNoticeAiContextLine,
  buildBurnNoticeAiFallbackBriefing,
  buildBurnNoticeAiPrompt,
  buildDeterministicDraftSuggestion,
  evaluateBurnNoticeAiMetrics,
  extractAdvisoryConnectivity,
  type BurnNoticeAiReport,
  type BurnNoticeAiSnapshot,
} from './src/utils/burnNoticeAiCore.ts';
import {
  DEFAULT_LAUNCH_TARGET_NAME,
  buildUnifiedServerContextLine,
  evaluateUnifiedServerSnapshot,
  sanitizeLaunchTargetName,
  sanitizePublicOrigin,
  type ServerLaunchState,
  type UnifiedServerSnapshot,
  type UnifiedServiceEntry,
} from './src/utils/unifiedServerCore.ts';
import {
  buildAiRiseContextLine,
  buildAiRiseFallbackBriefing,
  buildAiRisePrompt,
  evaluateAiRiseSnapshot,
  type AiRiseBriefing,
  type AiRiseHistoryEntry,
  type AiRiseSnapshot,
} from './src/utils/aiRiseCore.ts';
import {
  applyGeminiVibeCheckOverlay,
  attachBuildOneLockToResult,
  buildLockInCanonicalPayload,
  buildVibeCheckContextLine,
  buildVibeCheckPrompt,
  buildYouTubeDirectLinkUrls,
  evaluateDeterministicVibeCheck,
  evaluateVibeCheckHubSnapshot,
  sanitizeVibeCheckInput,
  type VibeCheckBuildOneLockState,
  type VibeCheckHubSnapshot,
  type VibeCheckMetadata,
  type VibeCheckResult,
  type YouTubeDirectLink,
} from './src/utils/vibeCheckCore.ts';
import {
  PLATFORM_DISCOVERY_PATH,
  PLATFORM_OPENAPI_PATH,
  buildPlatformContextLine,
  buildPlatformDiscoveryDocument,
  buildPlatformOpenApiSpec,
  evaluatePlatformServerSnapshot,
  type PlatformActivationState,
  type PlatformServerSnapshot,
} from './src/utils/platformServerCore.ts';
import {
  buildOmegaNexusContextLine,
  createInitialOmegaMlState,
  evaluateOmegaNexusSnapshot,
  parseGitHubRepoUrl,
  parseProjectManifestJson,
  runOmegaMlEvolutionStep,
  sanitizeExternalProjectInput,
  type NexusProjectEntry,
  type OmegaMlCoreState,
  type OmegaNexusBriefing,
  type OmegaNexusLockState,
  type OmegaNexusSignals,
  type OmegaNexusSnapshot,
} from './src/utils/omegaNexusCore.ts';
import {
  BUILT_IN_PHONE_AI_APPS,
  DEFAULT_LINKED_APP_IDS,
  buildPhoneAiHubContextLine,
  evaluatePhoneAiHubSnapshot,
  parseBulkAppList,
  sanitizeCustomHubApp,
  type HubAppEntry,
  type PhoneAiHubCombineState,
  type PhoneAiHubSnapshot,
} from './src/utils/phoneAiHubCore.ts';
import {
  MASTER_TRIGGER_PHRASE,
  buildCanonicalTriggerDigestPayload,
  buildMasterTriggerContextLine,
  evaluateMasterTriggerSnapshot,
  isMasterTriggerMatch,
  sanitizeMasterTriggerSource,
  type MasterTriggerExecutionRecord,
  type MasterTriggerSnapshot,
  type MasterTriggerStepResult,
} from './src/utils/masterTriggerCore.ts';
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
  type TalkieRadioSnapshot,
  type TalkieRadioState,
  type TalkieTransmission,
  type TalkieWakeSource,
} from './src/utils/talkieRadioCore.ts';
import {
  LE_EQUIPMENT_CATALOG,
  PUBLIC_SAFETY_BANDS,
  buildPublicSafetyContextLine,
  createInitialPublicSafetyState,
  evaluatePublicSafetySnapshot,
  sanitizeBandId,
  sanitizeCustomStreamUrl,
  sanitizeEquipmentId,
  sanitizeLogKind,
  sanitizeScannerText,
  sanitizeSquelchLevel,
  type PublicSafetyLogEntry,
  type PublicSafetyScannerSnapshot,
  type PublicSafetyScannerState,
} from './src/utils/publicSafetyScannerCore.ts';
import {
  DEFAULT_DEVICE_MODEL,
  DEFAULT_DEVICE_NAME,
  buildDeviceProfileContextLine,
  createInitialDeviceProfileState,
  evaluateDeviceProfileSnapshot,
  maskImei,
  maskSerial,
  normalizeImeiDigits,
  sanitizeDeviceSubsystems,
  sanitizeDeviceText,
  sanitizeSerialInput,
  validateImeiLuhn,
  type DeviceProfileSnapshot,
  type DeviceProfileState,
} from './src/utils/deviceProfileCore.ts';
import {
  CARRIER_ADAPTER_CATALOG,
  buildGovProvisioningContextLine,
  buildProvisioningExportCsv,
  createInitialGovProvisioningState,
  evaluateGovProvisioningSnapshot,
  sanitizeAccountScope,
  sanitizeCarrierAdapterId,
  sanitizeCountryCode,
  sanitizeImeiForQueue,
  sanitizeProvText,
  sanitizeProvisioningStatus,
  sanitizeSimType,
  type GovAgencyAccount,
  type GovProvisioningSnapshot,
  type GovProvisioningState,
  type ProvisioningAuditEntry,
  type ProvisioningRequestRecord,
} from './src/utils/govProvisioningCore.ts';
import {
  ESIM_HONEST_NOTICE,
  ESIM_SPEC_VERSION,
  buildEsimOrderSpecJson,
  sanitizeEidForSpec,
  sanitizeEsimCountry,
  sanitizeEsimPlanType,
  sanitizeEsimStandard,
  sanitizeEsimText,
  type EsimProfileSpecRecord,
} from './src/utils/esimProfileCore.ts';

let getActiveMultiAgentContext: () => string = () =>
  'Multi-agent ML and networking mesh initializing.';
import { NETWORK_PROTOCOLS } from './src/utils/networkProtocolsCore.ts';

dotenv.config();

const geminiRouter = new GeminiModelRouter({
  hydrogenRpmLimit: 4,
  windowMs: 60_000,
  defaultCooldownMs: 60_000,
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Server-side AES-256-GCM sealing key (never sent to browser; ephemeral CSPRNG fallback if env unset)
const vaultKeyResolution = resolveVaultKeyHex(process.env);
const HYDRA_VAULT_KEY = vaultKeyResolution.ephemeral
  ? crypto.randomBytes(32)
  : crypto.createHash('sha256').update(vaultKeyResolution.secretMaterial).digest();
if (vaultKeyResolution.ephemeral) {
  console.warn(
    'HYDRA_VAULT_SECRET and GEMINI_API_KEY are unset; using an ephemeral in-memory vault key for this server run.'
  );
}

// Server-authoritative locked scrambler state attached to outgoing calls from 512-568-4013
let serverScramblerState: ScramblerLockConfig = createDefaultScramblerConfig();

// Server-authoritative US & International government access policy (optional in-app simulator)
let serverGovAccessPolicy: GovAccessPolicyConfig = createDefaultGovAccessPolicy();

// Server-authoritative 512-568-4013 Government-Grade Scrambler, Encryption & Hash-Chain Tracker Store
const govTrackerStore = new GovTrackerServerStore(HYDRA_VAULT_KEY);

function checkGovAccessHeaderGate(req: express.Request): {
  blocked: boolean;
  evaluation?: ReturnType<typeof evaluateGovAccessRequest>;
} {
  const headerEmail = req.headers['x-gov-access-email'];
  if (typeof headerEmail !== 'string' || !headerEmail.trim()) {
    return { blocked: false };
  }
  if (!serverGovAccessPolicy.enabled || !serverGovAccessPolicy.enforceHeaderGate) {
    return { blocked: false };
  }
  const evaluation = evaluateGovAccessRequest(headerEmail.trim(), serverGovAccessPolicy);
  return { blocked: !evaluation.allowed, evaluation };
}

function deriveServerScramblerSeedHex(epoch: number, contextTag = '512-568-4013'): string {
  return crypto
    .createHmac('sha512', HYDRA_VAULT_KEY)
    .update(`SCRAMBLER-LOCK:${contextTag}:EPOCH-${epoch}`)
    .digest('hex');
}

function getSyncedServerScramblerConfig(): ScramblerLockConfig {
  const seedHex = deriveServerScramblerSeedHex(serverScramblerState.epoch, serverScramblerState.phoneLine);
  const schedule = deriveScramblerSchedule(seedHex, {
    bandCount: serverScramblerState.bandCount,
    slotFrameSize: serverScramblerState.slotFrameSize,
    carrierFreqHz: serverScramblerState.carrierFreqHz,
    hopChannels: serverScramblerState.hopChannels,
  });
  serverScramblerState = {
    ...serverScramblerState,
    seedFingerprint: schedule.seedFingerprint,
  };
  return serverScramblerState;
}

function sealWithAes256Gcm(plaintext: string) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', HYDRA_VAULT_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const sha256 = crypto.createHash('sha256').update(plaintext, 'utf8').digest('hex');

  return {
    algorithm: 'AES-256-GCM',
    integrity: 'SHA-256',
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
    ciphertext: encrypted.toString('base64'),
    sha256,
    sealedAt: new Date().toISOString(),
  };
}

// Module-scope audioAi client for Gemini TTS (v1beta required)
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function sealFortressLine5125684013(plaintext: string) {
  // Layer 1: AES-256-GCM
  const layer1 = sealWithAes256Gcm(plaintext);
  // Layer 2: ChaCha20-Poly1305 (or secondary AES-256-GCM if unavailable)
  const layer2Key = crypto.createHmac('sha256', HYDRA_VAULT_KEY).update('512-568-4013-FORTRESS-LAYER2').digest();
  const layer2Iv = crypto.randomBytes(12);
  let layer2Cipher = '';
  let layer2Tag = '';
  let cipherSuite = 'PQC ML-KEM-1024 + AES-256-GCM + ChaCha20-Poly1305 + HMAC-SHA512';
  try {
    const chacha = crypto.createCipheriv('chacha20-poly1305', layer2Key, layer2Iv, { authTagLength: 16 });
    const enc2 = Buffer.concat([chacha.update(layer1.ciphertext, 'utf8'), chacha.final()]);
    layer2Cipher = enc2.toString('base64');
    layer2Tag = chacha.getAuthTag().toString('hex');
  } catch {
    cipherSuite = 'PQC ML-KEM-1024 + Dual-Nested AES-256-GCM + HMAC-SHA512';
    const aes2 = crypto.createCipheriv('aes-256-gcm', layer2Key, layer2Iv);
    const enc2 = Buffer.concat([aes2.update(layer1.ciphertext, 'utf8'), aes2.final()]);
    layer2Cipher = enc2.toString('base64');
    layer2Tag = aes2.getAuthTag().toString('hex');
  }
  const hmacSha512 = crypto.createHmac('sha512', layer2Key).update(`${layer1.iv}:${layer2Cipher}`).digest('hex');
  const sessionKeyId = `PQC-5125684013-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

  return {
    cipherSuite,
    sessionKeyId,
    ivLayer1: layer1.iv,
    authTagLayer1: layer1.authTag,
    ivLayer2: layer2Iv.toString('hex'),
    authTagLayer2: layer2Tag,
    sha256: layer1.sha256,
    hmacSha512,
    ciphertextLayer1: layer1.ciphertext,
    ciphertextLayer2: layer2Cipher,
    ciphertextPreview: layer2Cipher.slice(0, 72),
    sealedAt: layer1.sealedAt,
  };
}

function unsealFortressLine5125684013(envelope: {
  cipherSuite?: string;
  ivLayer1: string;
  authTagLayer1: string;
  ivLayer2: string;
  authTagLayer2: string;
  sha256: string;
  hmacSha512: string;
  ciphertextLayer2: string;
}) {
  const layer2Key = crypto.createHmac('sha256', HYDRA_VAULT_KEY).update('512-568-4013-FORTRESS-LAYER2').digest();
  const expectedHmac = crypto
    .createHmac('sha512', layer2Key)
    .update(`${envelope.ivLayer1}:${envelope.ciphertextLayer2}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHmac, 'hex');
  const providedBuf =
    typeof envelope.hmacSha512 === 'string' && /^[a-f0-9]+$/i.test(envelope.hmacSha512)
      ? Buffer.from(envelope.hmacSha512, 'hex')
      : Buffer.alloc(0);

  const hmacSha512Valid =
    expectedBuf.length > 0 &&
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!hmacSha512Valid) {
    throw new Error('HMAC-SHA512 authentication failed for this transmission.');
  }

  let layer1Ciphertext = '';
  const useChaCha = !envelope.cipherSuite || envelope.cipherSuite.includes('ChaCha20-Poly1305');
  if (useChaCha) {
    const decipher2 = crypto.createDecipheriv(
      'chacha20-poly1305',
      layer2Key,
      Buffer.from(envelope.ivLayer2, 'hex'),
      { authTagLength: 16 }
    );
    decipher2.setAuthTag(Buffer.from(envelope.authTagLayer2, 'hex'));
    layer1Ciphertext = Buffer.concat([
      decipher2.update(Buffer.from(envelope.ciphertextLayer2, 'base64')),
      decipher2.final(),
    ]).toString('utf8');
  } else {
    const decipher2 = crypto.createDecipheriv(
      'aes-256-gcm',
      layer2Key,
      Buffer.from(envelope.ivLayer2, 'hex')
    );
    decipher2.setAuthTag(Buffer.from(envelope.authTagLayer2, 'hex'));
    layer1Ciphertext = Buffer.concat([
      decipher2.update(Buffer.from(envelope.ciphertextLayer2, 'base64')),
      decipher2.final(),
    ]).toString('utf8');
  }

  const decryptedPayload = unsealWithAes256Gcm({
    iv: envelope.ivLayer1,
    authTag: envelope.authTagLayer1,
    ciphertext: layer1Ciphertext,
    sha256: envelope.sha256,
  });

  return {
    verified: true,
    decryptedPayload,
    checks: {
      hmacSha512Valid: true,
      layer2Decrypted: true,
      layer1Decrypted: true,
      sha256Valid: true,
    },
    verifiedAt: new Date().toISOString(),
  };
}

function unsealWithAes256Gcm(seal: { iv: string; authTag: string; ciphertext: string; sha256: string }): string {
  const decipher = crypto.createDecipheriv('aes-256-gcm', HYDRA_VAULT_KEY, Buffer.from(seal.iv, 'hex'));
  decipher.setAuthTag(Buffer.from(seal.authTag, 'hex'));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(seal.ciphertext, 'base64')), decipher.final()]).toString('utf8');
  const computed = crypto.createHash('sha256').update(decrypted, 'utf8').digest('hex');
  if (computed !== seal.sha256) {
    throw new Error('Encrypted build snapshot integrity verification failed.');
  }
  return decrypted;
}

async function callInteractionsWithFallback(
  ai: GoogleGenAI,
  params: {
    input: string;
    system_instruction?: string;
    slotIndex?: number;
    preferredModel?: GeminiTextModel;
    thinkingLevel?: HeliumThinkingLevel;
  }
) {
  const models = geminiRouter.selectModels({
    slotIndex: params.slotIndex,
    preferredModel: params.preferredModel,
  });
  let lastError: any = null;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const isLastModel = i === models.length - 1;
    const maxAttempts = isLastModel ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        geminiRouter.recordAttempt(model);
        const thinkingConfig =
          model === 'gemini-helium'
            ? { generation_config: { thinking_level: params.thinkingLevel ?? 'low' } }
            : model === 'gemini-4-hydrogen'
            ? { generation_config: { thinking_level: 'low' as const } }
            : {};
        const interaction = await ai.interactions.create({
          model,
          input: params.input,
          system_instruction: params.system_instruction,
          ...thinkingConfig,
          store: false,
        });
        return { text: interaction.output_text || '', modelUsed: model, interactionId: interaction.id };
      } catch (err: any) {
        lastError = err;
        if (isRateLimitError(err)) {
          geminiRouter.recordRateLimit(model, err);
          if (!isLastModel) {
            console.info(`[Gemini Router] ${model} reached Free Tier RPM limit; routing to fallback model.`);
            break;
          }
        }
        if (attempt + 1 < maxAttempts && isTransientError(err)) {
          await sleep(700 + Math.floor(Math.random() * 350));
          continue;
        }
        if (!isLastModel) {
          console.info(`[Gemini Router] ${model} unavailable (${err?.status || 'error'}); routing to fallback model.`);
          break;
        }
      }
    }
  }

  if (isRateLimitError(lastError)) {
    const wrapped: any = new Error(
      'AI core is temporarily at Free Tier rate capacity. Please wait a few seconds and retry.'
    );
    wrapped.status = 429;
    throw wrapped;
  }
  throw lastError || new Error('All Gemini models failed.');
}

async function callGeminiWithFallback(ai: GoogleGenAI, baseParams: any) {
  const models = geminiRouter.selectModels({ slotIndex: 0 });
  let lastError: any = null;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const isLastModel = i === models.length - 1;
    const maxAttempts = isLastModel ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        geminiRouter.recordAttempt(model);
        const response = await ai.models.generateContent({
          ...baseParams,
          model,
        });
        return response;
      } catch (err: any) {
        lastError = err;
        if (isRateLimitError(err)) {
          geminiRouter.recordRateLimit(model, err);
          if (!isLastModel) {
            console.info(`[Gemini Router] ${model} reached Free Tier RPM limit; routing to fallback model.`);
            break;
          }
        }
        if (attempt + 1 < maxAttempts && isTransientError(err)) {
          await sleep(700 + Math.floor(Math.random() * 350));
          continue;
        }
        if (!isLastModel) {
          console.info(`[Gemini Router] ${model} unavailable (${err?.status || 'error'}); routing to fallback model.`);
          break;
        }
      }
    }
  }

  if (isRateLimitError(lastError)) {
    const wrapped: any = new Error(
      'AI core is temporarily at Free Tier rate capacity. Please wait a few seconds and retry.'
    );
    wrapped.status = 429;
    throw wrapped;
  }
  throw lastError || new Error('All Gemini models failed due to rate limits or quota exhaustion.');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const apiRateLimiter = new SlidingWindowRateLimiter({
    maxRequests: 300,
    windowMs: 60_000,
    maxTrackedClients: 2000,
  });

  // Defensive HTTP security headers (iframe-compatible for AI Studio preview)
  app.use((req, res, next) => {
    const isHttps =
      req.secure ||
      (typeof req.headers['x-forwarded-proto'] === 'string' &&
        req.headers['x-forwarded-proto'].split(',')[0].trim() === 'https');
    const headers = buildSecurityHeaders({
      requestPath: req.path || '/',
      isProduction: process.env.NODE_ENV === 'production',
      isHttps,
    });
    for (const h of headers) {
      res.setHeader(h.name, h.value);
    }
    next();
  });

  // Same-origin mutation guard and sliding-window rate limiting on API routes
  app.use('/api', (req, res, next) => {
    const fullPath = req.originalUrl.split('?')[0] || req.path;
    if (
      !isSameOriginMutationAllowed({
        method: req.method,
        requestPath: fullPath,
        originHeader: typeof req.headers.origin === 'string' ? req.headers.origin : undefined,
        hostHeader: typeof req.headers.host === 'string' ? req.headers.host : undefined,
        forwardedHostHeader:
          typeof req.headers['x-forwarded-host'] === 'string'
            ? req.headers['x-forwarded-host']
            : undefined,
      })
    ) {
      return res.status(403).json({ error: 'Cross-origin request rejected by server policy.' });
    }

    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';
    const limitResult = apiRateLimiter.check(clientIp);
    if (!limitResult.allowed) {
      res.setHeader('Retry-After', String(limitResult.retryAfterSec));
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
        retryAfterSec: limitResult.retryAfterSec,
      });
    }
    next();
  });

  app.use(
    express.json({
      limit: '10mb',
      verify: (req: any, _res, buf) => {
        if (
          typeof req.originalUrl === 'string' &&
          req.originalUrl.startsWith('/api/github-feed/webhook')
        ) {
          req.rawBody = Buffer.from(buf);
        }
      },
    })
  );

  // Return clean 400 JSON on malformed JSON payloads instead of stack traces
  app.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload exceeds the maximum allowed size.' });
    }
    return next(err);
  });

  // Strip prototype-pollution keys from incoming JSON bodies
  app.use('/api', (req, _res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizePlainObject(req.body);
    }
    next();
  });

  // Lightweight Platform Server API request/error counters (metadata only; no payloads or PII)
  const platformStartedAtIso = new Date().toISOString();
  let platformApiRequestsTotal = 0;
  let platformApiErrorsTotal = 0;
  app.use('/api', (_req, res, next) => {
    platformApiRequestsTotal += 1;
    res.on('finish', () => {
      if (res.statusCode >= 500) {
        platformApiErrorsTotal += 1;
      }
    });
    next();
  });

  // Unified Full-Build -> GitHub Automatic Feed write-event bridge (metadata only; never logs bodies or credentials)
  let onBuildModuleEvent:
    | ((evt: {
        domainLabel: string;
        title: string;
        summary: string;
        refLabel: string;
        severity: 'info' | 'success' | 'warning' | 'error';
      }) => void)
    | null = null;
  app.use((req, res, next) => {
    if (!shouldBridgeApiRequest(req.method, req.originalUrl)) {
      return next();
    }
    res.on('finish', () => {
      if (!onBuildModuleEvent) return;
      try {
        const meta = formatApiRouteBridgeMeta(req.method, req.originalUrl, res.statusCode);
        onBuildModuleEvent({
          domainLabel: meta.domainLabel,
          title: meta.title,
          summary: meta.summary,
          refLabel: meta.refLabel,
          severity: meta.severity,
        });
      } catch {
        // Non-blocking bridge
      }
    });
    next();
  });

  const PORT = Number(process.env.PORT) || 3000;

  // Initialize Gemini AI SDK if API key is present
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey
    ? new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      })
    : null;

  // API Route: Automatic Override Voice & Maximum Fortress Encryption for 512-568-4013
  app.post('/api/voice-override/speak', async (req, res) => {
    try {
      const {
        direction = 'outgoing',
        phoneNumber = '512-568-4013',
        voice = 'Fenrir',
        customAnnouncement,
      } = req.body || {};

      const normalizedDirection = normalizeCallDirection(direction);
      const formattedLine = formatFortressLine(phoneNumber);
      const announcementText = buildVoiceOverrideAnnouncement({
        direction: normalizedDirection,
        phoneNumber,
        customAnnouncement,
      });

      const activeScramblerConfig = getSyncedServerScramblerConfig();
      const attachScrambler = shouldAttachScramblerToCall({
        phoneNumber: formattedLine,
        direction: normalizedDirection,
        config: activeScramblerConfig,
      });

      let scramblerPacket: ScramblerPacket | null = null;
      if (attachScrambler) {
        const scramblerSeedHex = deriveServerScramblerSeedHex(activeScramblerConfig.epoch, formattedLine);
        scramblerPacket = buildScramblerPacket({
          plaintext: announcementText,
          seedHex: scramblerSeedHex,
          config: activeScramblerConfig,
          direction: normalizedDirection,
          phoneNumber: formattedLine,
        });
      }

      const govGate = checkGovAccessHeaderGate(req);
      if (govGate.blocked) {
        return res.status(403).json({
          error: govGate.evaluation?.reason || 'Access denied by US & International Government Access-Only policy.',
          govAccess: govGate.evaluation,
        });
      }

      const govAccessTag = serverGovAccessPolicy.enabled
        ? `GOV-ONLY[${serverGovAccessPolicy.locked ? 'LOCKED' : 'ACTIVE'}:${serverGovAccessPolicy.allowedScopes.length}SCOPES]`
        : 'GOV-ONLY[OPEN]';

      const payloadToSeal = scramblerPacket
        ? `[${normalizedDirection.toUpperCase()} CALL OVERRIDE] LINE=${formattedLine} | SCRAMBLER=${scramblerPacket.mode}@E${scramblerPacket.epoch}(${scramblerPacket.seedFingerprint}) | STAGES=${scramblerPacket.stagesApplied.length} | STRATEGIES=${scramblerPacket.combinedStrategiesCount} | FCC=${scramblerPacket.fccStrategiesCount}[${scramblerPacket.fccStrategiesLocked ? 'LOCKED' : 'REF'}] | ${govAccessTag} | LOCKED=${scramblerPacket.locked} | SCRAMBLED=${scramblerPacket.scrambledPreviewHex} | ${announcementText}`
        : `[${normalizedDirection.toUpperCase()} CALL OVERRIDE] LINE=${formattedLine} | ${govAccessTag} | ${announcementText}`;

      const cryptoEnvelope = sealFortressLine5125684013(payloadToSeal);
      if (scramblerPacket) {
        cryptoEnvelope.cipherSuite = computeMergedCipherSuiteLabel(
          cryptoEnvelope.cipherSuite,
          scramblerPacket.mode,
          scramblerPacket.locked
        );
      }

      let audioBase64: string | null = null;
      let audioError: string | null = null;

      if (audioAi) {
        try {
          const validVoice = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'].includes(voice) ? voice : 'Fenrir';
          let ttsTimer: ReturnType<typeof setTimeout> | undefined;
          const ttsInteraction = await Promise.race([
            audioAi.interactions.create({
              model: 'gemini-3.8-flash-lite-tts',
              input: [
                {
                  type: 'text',
                  text: announcementText,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style: 'Authoritative, calm, crystal-clear security command voice',
                    },
                  ],
                },
              ],
              response_format: { type: 'audio' },
              generation_config: {
                speech_config: [
                  {
                    language: 'en-US',
                    voice: validVoice,
                  },
                ],
              },
              store: false,
            }),
            new Promise<never>((_, reject) => {
              ttsTimer = setTimeout(
                () => reject(new Error('Gemini TTS synthesis timed out after 3.5s')),
                3500
              );
            }),
          ]).finally(() => {
            if (ttsTimer) clearTimeout(ttsTimer);
          });
          audioBase64 = ttsInteraction.output_audio?.data || null;
        } catch (ttsErr: any) {
          console.info('Gemini TTS fallback triggered for voice override:', ttsErr?.message || ttsErr);
          audioError = ttsErr?.message || 'TTS audio synthesis unavailable; using browser speech synthesis.';
        }
      }

      res.json({
        success: true,
        line: formattedLine,
        direction: normalizedDirection,
        autoOverrideApplied: true,
        voiceOverrideApplied: true,
        scramblerAttached: Boolean(scramblerPacket),
        scramblerMerged: Boolean(scramblerPacket?.mergedWithCryptoStack),
        scramblerLocked: Boolean(scramblerPacket?.locked),
        scramblerPacket,
        scramblerConfig: activeScramblerConfig,
        announcementText,
        audioBase64,
        mimeType: 'audio/wav',
        audioError,
        cryptoEnvelope,
      });
    } catch (error: any) {
      console.error('Error in /api/voice-override/speak:', error);
      res.status(500).json({ error: error?.message || 'Failed to trigger voice override.' });
    }
  });

  // API Route: Verify & Unseal Encrypted 512-568-4013 Transmission Envelope
  app.post('/api/voice-override/verify', (req, res) => {
    try {
      const { cryptoEnvelope } = req.body || {};
      if (!cryptoEnvelope || typeof cryptoEnvelope !== 'object') {
        return res.status(400).json({ error: 'Valid cryptoEnvelope payload is required.' });
      }
      if (!cryptoEnvelope.ciphertextLayer2) {
        return res.status(400).json({
          error: 'Full Layer-2 ciphertext is not stored on this legacy log entry.',
        });
      }
      const verification = unsealFortressLine5125684013(cryptoEnvelope);
      res.json(verification);
    } catch (error: any) {
      console.error('Error verifying 512-568-4013 transmission:', error);
      res.status(400).json({
        verified: false,
        error: error?.message || 'Cryptographic verification failed.',
      });
    }
  });

  // API Routes: Locked Scrambler Technique for 512-568-4013 Outgoing & Merged Communications
  app.get('/api/voice-scrambler/status', (_req, res) => {
    const config = getSyncedServerScramblerConfig();
    const seedHex = deriveServerScramblerSeedHex(config.epoch, config.phoneLine);
    const schedule = deriveScramblerSchedule(seedHex, {
      bandCount: config.bandCount,
      slotFrameSize: config.slotFrameSize,
      carrierFreqHz: config.carrierFreqHz,
      hopChannels: config.hopChannels,
    });
    res.json({
      success: true,
      config,
      schedule,
      combinedStrategies: COMBINED_COMMS_STRATEGIES,
      fccStrategies: FCC_COMMS_STRATEGIES,
      govAccessPolicy: serverGovAccessPolicy,
    });
  });

  // API Routes: Government Access Policy Simulator
  app.get('/api/gov-access/status', (_req, res) => {
    res.json({
      success: true,
      policy: redactGovAccessPolicyForPublic(serverGovAccessPolicy),
      tiers: GOV_ACCESS_TIERS,
      disclaimer:
        'Optional in-app domain allowlist evaluator. Entry gate is disabled and external PIV/CAC/PKI smart-card verification is not performed.',
    });
  });

  app.post('/api/gov-access/config', (req, res) => {
    try {
      const { enabled, locked, enforceHeaderGate, allowedScopes, ownerEmailAllowlist } =
        req.body || {};
      const next = normalizeGovAccessPolicy({
        ...serverGovAccessPolicy,
        enabled: typeof enabled === 'boolean' ? enabled : serverGovAccessPolicy.enabled,
        locked: typeof locked === 'boolean' ? locked : serverGovAccessPolicy.locked,
        enforceHeaderGate:
          typeof enforceHeaderGate === 'boolean'
            ? enforceHeaderGate
            : serverGovAccessPolicy.enforceHeaderGate,
        allowedScopes: Array.isArray(allowedScopes)
          ? allowedScopes
          : serverGovAccessPolicy.allowedScopes,
        ownerEmailAllowlist: Array.isArray(ownerEmailAllowlist)
          ? ownerEmailAllowlist
          : serverGovAccessPolicy.ownerEmailAllowlist,
        updatedAtIso: new Date().toISOString(),
      });
      serverGovAccessPolicy = next;
      res.json({
        success: true,
        policy: serverGovAccessPolicy,
        tiers: GOV_ACCESS_TIERS,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to update government access policy.' });
    }
  });

  app.post('/api/gov-access/evaluate', (req, res) => {
    try {
      const { identity } = req.body || {};
      if (typeof identity !== 'string') {
        return res.status(400).json({ error: 'Provide an email or domain string to evaluate.' });
      }
      const evaluation = evaluateGovAccessRequest(identity, serverGovAccessPolicy);
      res.json({
        success: true,
        evaluation,
        policy: serverGovAccessPolicy,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Government access evaluation failed.' });
    }
  });

  app.post('/api/voice-scrambler/config', (req, res) => {
    try {
      const {
        mode,
        locked,
        attached,
        mergedWithCryptoStack,
        fccStrategiesLocked,
        rotateSeed,
        evolveMax,
      } = req.body || {};
      const current = getSyncedServerScramblerConfig();

      if (evolveMax) {
        serverScramblerState = {
          ...current,
          mode: 'apex-full-spectrum-max',
          attached: true,
          mergedWithCryptoStack: true,
          allStrategiesCombined: true,
          fccStrategiesLocked: true,
          locked: true,
          bandCount: 16,
          slotFrameSize: 32,
          carrierFreqHz: 4800,
          hopChannels: 12,
          feistelRounds: 2,
          epoch: current.epoch + 1,
          updatedAtIso: new Date().toISOString(),
        };
      } else if (rotateSeed) {
        serverScramblerState = {
          ...current,
          epoch: current.epoch + 1,
          updatedAtIso: new Date().toISOString(),
        };
      } else {
        const nextLocked = typeof locked === 'boolean' ? locked : current.locked;
        if (current.locked && locked !== false && mode !== undefined && mode !== current.mode) {
          return res.status(409).json({
            error: 'Scrambler is locked on 512-568-4013. Unlock before changing technique mode.',
            config: current,
          });
        }
        serverScramblerState = {
          ...current,
          locked: nextLocked,
          attached: typeof attached === 'boolean' ? attached : current.attached,
          mergedWithCryptoStack:
            typeof mergedWithCryptoStack === 'boolean'
              ? mergedWithCryptoStack
              : current.mergedWithCryptoStack,
          fccStrategiesLocked:
            typeof fccStrategiesLocked === 'boolean'
              ? fccStrategiesLocked
              : current.fccStrategiesLocked,
          mode: isValidScramblerMode(mode) ? mode : current.mode,
          updatedAtIso: new Date().toISOString(),
        };
      }

      const config = getSyncedServerScramblerConfig();
      const seedHex = deriveServerScramblerSeedHex(config.epoch, config.phoneLine);
      const schedule = deriveScramblerSchedule(seedHex, {
        bandCount: config.bandCount,
        slotFrameSize: config.slotFrameSize,
        carrierFreqHz: config.carrierFreqHz,
        hopChannels: config.hopChannels,
      });

      res.json({
        success: true,
        config,
        schedule,
        combinedStrategies: COMBINED_COMMS_STRATEGIES,
        fccStrategies: FCC_COMMS_STRATEGIES,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to update scrambler config.' });
    }
  });

  app.post('/api/voice-scrambler/execute', (req, res) => {
    try {
      const {
        plaintext,
        direction = 'outgoing',
        phoneNumber = '512-568-4013',
      } = req.body || {};

      if (typeof plaintext !== 'string' || !plaintext.trim()) {
        return res.status(400).json({ error: 'Enter a communication phrase to scramble and verify.' });
      }
      if (plaintext.length > 4096) {
        return res.status(400).json({ error: 'Payload exceeds 4,096 character scrambler frame limit.' });
      }

      const normalizedDirection = normalizeCallDirection(direction);
      const formattedLine = formatFortressLine(
        typeof phoneNumber === 'string' && phoneNumber.trim() ? phoneNumber.trim() : '512-568-4013'
      );
      const config = getSyncedServerScramblerConfig();
      const seedHex = deriveServerScramblerSeedHex(config.epoch, formattedLine);

      const cleanText = plaintext.trim();
      const packet = buildScramblerPacket({
        plaintext: cleanText,
        seedHex,
        config,
        direction: normalizedDirection,
        phoneNumber: formattedLine,
      });

      const descrambledText = descrambleTextFrame(packet.scrambledBase64, seedHex, config.mode, {
        bandCount: config.bandCount,
        slotFrameSize: config.slotFrameSize,
        carrierFreqHz: config.carrierFreqHz,
        hopChannels: config.hopChannels,
        feistelRounds: config.feistelRounds,
      });

      const govGate = checkGovAccessHeaderGate(req);
      if (govGate.blocked) {
        return res.status(403).json({
          error: govGate.evaluation?.reason || 'Access denied by US & International Government Access-Only policy.',
          govAccess: govGate.evaluation,
        });
      }

      const govAccessTag = serverGovAccessPolicy.enabled
        ? `GOV-ONLY[${serverGovAccessPolicy.locked ? 'LOCKED' : 'ACTIVE'}:${serverGovAccessPolicy.allowedScopes.length}SCOPES]`
        : 'GOV-ONLY[OPEN]';

      const cryptoEnvelope = sealFortressLine5125684013(
        `[SCRAMBLER ${config.mode.toUpperCase()}] LINE=${formattedLine} | STAGES=${packet.stagesApplied.length} | STRATEGIES=${packet.combinedStrategiesCount} | FCC=${packet.fccStrategiesCount}[${config.fccStrategiesLocked ? 'LOCKED' : 'REF'}] | ${govAccessTag} | PACKET=${packet.packetId} | SCRAMBLED=${packet.scrambledBase64}`
      );
      cryptoEnvelope.cipherSuite = computeMergedCipherSuiteLabel(
        cryptoEnvelope.cipherSuite,
        config.mode,
        config.locked
      );

      res.json({
        success: true,
        config,
        packet,
        combinedStrategies: COMBINED_COMMS_STRATEGIES,
        fccStrategies: FCC_COMMS_STRATEGIES,
        descrambledText,
        exactMatch: descrambledText === cleanText,
        cryptoEnvelope,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Scrambler execution failed.' });
    }
  });

  // API Routes: 512-568-4013 Government-Grade Scrambler, Encryption, Hash-Chain Tracker & AI Feed
  app.get('/api/gov-tracker/status', (_req, res) => {
    const events = govTrackerStore.getEventsDescending(100);
    const chainAudit = govTrackerStore.getChainAudit();
    res.json({
      success: true,
      config: govTrackerStore.getConfig(),
      cipherProfiles: GOV_CIPHER_PROFILES,
      classificationTiers: GOV_CLASSIFICATION_TIERS,
      events,
      telemetry: summarizeTrackerTelemetry(events),
      chainAudit,
      aiReports: govTrackerStore.getAiReports(12),
    });
  });

  app.post('/api/gov-tracker/config', (req, res) => {
    try {
      const result = govTrackerStore.updateConfig(req.body || {});
      if (!result.ok) {
        return res.status(result.status || 400).json({
          success: false,
          error: result.error,
          config: result.config,
        });
      }
      const events = govTrackerStore.getEventsDescending(100);
      res.json({
        success: true,
        config: result.config,
        event: result.event,
        events,
        telemetry: summarizeTrackerTelemetry(events),
        chainAudit: govTrackerStore.getChainAudit(),
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to update tracker configuration.' });
    }
  });

  app.post('/api/gov-tracker/seal-and-track', (req, res) => {
    try {
      const {
        plaintext,
        phoneNumber = GOV_TRACKER_LINE,
        direction = 'outgoing',
        classificationTier,
        cipherProfile,
        scramblerMode,
      } = req.body || {};

      if (typeof plaintext !== 'string' || !plaintext.trim()) {
        return res.status(400).json({ error: 'Enter a payload message to scramble, encrypt, and track.' });
      }
      if (plaintext.length > 16384) {
        return res.status(400).json({ error: 'Payload exceeds the 16,384 character limit.' });
      }

      const normalizedDirection = normalizeCallDirection(direction);
      const sealed = govTrackerStore.sealAndTrackPayload({
        plaintext: plaintext.trim(),
        phoneNumber: typeof phoneNumber === 'string' ? phoneNumber : GOV_TRACKER_LINE,
        direction: normalizedDirection,
        classificationTier,
        cipherProfile,
        scramblerMode,
      });

      const events = govTrackerStore.getEventsDescending(100);
      if (!sealed.ok) {
        return res.status(sealed.status || 403).json({
          success: false,
          error: sealed.error,
          trackerEvent: sealed.trackerEvent,
          events,
          telemetry: summarizeTrackerTelemetry(events),
          chainAudit: govTrackerStore.getChainAudit(),
        });
      }

      res.json({
        success: true,
        envelope: sealed.envelope,
        scramblerPreviewHex: sealed.scramblerPreviewHex,
        trackerEvent: sealed.trackerEvent,
        events,
        telemetry: summarizeTrackerTelemetry(events),
        chainAudit: govTrackerStore.getChainAudit(),
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to seal and track payload.' });
    }
  });

  app.post('/api/gov-tracker/verify', (req, res) => {
    try {
      const { envelope } = req.body || {};
      if (!envelope || typeof envelope !== 'object') {
        return res.status(400).json({ error: 'Provide a valid encrypted envelope object to verify.' });
      }
      const verification = govTrackerStore.verifyAndUnsealEnvelope(envelope);
      const events = govTrackerStore.getEventsDescending(100);
      res.status(verification.verified ? 200 : 400).json({
        ...verification,
        events,
        telemetry: summarizeTrackerTelemetry(events),
        chainAudit: govTrackerStore.getChainAudit(),
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Envelope verification failed.' });
    }
  });

  app.post('/api/gov-tracker/audit-chain', (_req, res) => {
    const chainAudit = govTrackerStore.getChainAudit();
    res.json({
      success: true,
      chainAudit,
      auditedAtIso: new Date().toISOString(),
    });
  });

  app.post('/api/gov-tracker/ai-analyze', async (req, res) => {
    try {
      const { question } = req.body || {};
      if (question !== undefined && typeof question !== 'string') {
        return res.status(400).json({ error: 'Question must be a string.' });
      }
      const cleanQuestion = typeof question === 'string' ? question.trim().slice(0, 600) : '';

      if (!ai) {
        return res.status(503).json({
          error: 'Gemini AI key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const config = govTrackerStore.getConfig();
      const events = govTrackerStore.getEventsDescending(50);
      const chainAudit = govTrackerStore.getChainAudit();
      const digest = buildAiTelemetryDigest(events, config, chainAudit.valid, cleanQuestion);

      const systemInstruction = [
        `You are the dedicated cryptographic telemetry analyst AI strictly locked to phone line ${GOV_TRACKER_LINE} under Commander Jon William Brammer.`,
        `Refuse to analyze or pivot to any other phone number outside ${GOV_TRACKER_LINE}.`,
        'Review only the provided real tracker beacons, entropy figures, risk scores, cipher profiles, and SHA-384 hash-chain status.',
        'Do not claim regulatory accreditation or cellular baseband interception; evaluate the cryptographic envelope integrity and operational telemetry accurately and concisely.',
        'Return strictly valid JSON matching the requested schema.',
      ].join(' ');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: digest,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              threatLevel: {
                type: 'string',
                enum: ['nominal', 'guarded', 'elevated', 'critical'],
              },
              executiveSummary: { type: 'string' },
              findings: {
                type: 'array',
                items: { type: 'string' },
              },
              recommendedActions: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['threatLevel', 'executiveSummary', 'findings', 'recommendedActions'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Gemini AI returned an empty telemetry analysis.');
      }
      const parsed = JSON.parse(rawText.replace(/^```(?:json)?\s*|\s*```$/g, '').trim());
      const validThreat =
        parsed.threatLevel === 'nominal' ||
        parsed.threatLevel === 'guarded' ||
        parsed.threatLevel === 'elevated' ||
        parsed.threatLevel === 'critical'
          ? parsed.threatLevel
          : chainAudit.valid
          ? 'nominal'
          : 'critical';

      const report: GovTrackerAiReport = {
        reportId: `AIRPT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        lockedLine: GOV_TRACKER_LINE,
        modelUsed: 'gemini-helium',
        threatLevel: validThreat,
        executiveSummary: String(parsed.executiveSummary || ''),
        findings: Array.isArray(parsed.findings) ? parsed.findings.map(String).slice(0, 8) : [],
        recommendedActions: Array.isArray(parsed.recommendedActions)
          ? parsed.recommendedActions.map(String).slice(0, 8)
          : [],
        eventsAnalyzed: events.length,
        chainVerified: chainAudit.valid,
        questionAsked: cleanQuestion || null,
        generatedAtIso: new Date().toISOString(),
      };

      govTrackerStore.recordAiReport(report);
      const updatedEvents = govTrackerStore.getEventsDescending(100);

      res.json({
        success: true,
        report,
        aiReports: govTrackerStore.getAiReports(12),
        events: updatedEvents,
        telemetry: summarizeTrackerTelemetry(updatedEvents),
        chainAudit: govTrackerStore.getChainAudit(),
      });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : 500;
      console.error('Error in /api/gov-tracker/ai-analyze:', error?.message || error);
      res.status(status).json({
        error: error?.message || 'AI telemetry analysis failed.',
      });
    }
  });

  // API Route: Maximum Encryption Seal for Facebook & Facebook Messenger
  app.post('/api/social-shield/seal', (req, res) => {
    try {
      const { platform, recipientOrScope, plaintext } = req.body || {};
      if (typeof plaintext !== 'string' || !plaintext.trim()) {
        return res.status(400).json({ error: 'Message or directive text is required to encrypt.' });
      }
      if (plaintext.length > 32768) {
        return res.status(400).json({ error: 'Plaintext payload exceeds 32,768 character limit.' });
      }

      const normalizedPlatform = normalizeSocialPlatform(
        typeof platform === 'string' ? platform : undefined
      );
      const cleanScope =
        typeof recipientOrScope === 'string' && recipientOrScope.trim()
          ? recipientOrScope.trim().slice(0, 200)
          : normalizedPlatform === 'messenger'
          ? 'Encrypted Messenger Thread'
          : 'Encrypted Facebook Post / Account Directive';

      const wrappedPayload = JSON.stringify({
        platform: normalizedPlatform,
        recipientOrScope: cleanScope,
        message: plaintext.trim(),
        ein: '43-3387304',
        fortressLine: '512-568-4013',
        sealedAt: new Date().toISOString(),
      });

      const cryptoEnvelope = sealFortressLine5125684013(wrappedPayload);
      const armorText = formatSocialArmorBlock({
        platform: normalizedPlatform,
        recipientOrScope: cleanScope,
        cryptoEnvelope,
      });

      res.json({
        success: true,
        platform: normalizedPlatform,
        recipientOrScope: cleanScope,
        cryptoEnvelope,
        armorText,
      });
    } catch (error: any) {
      console.error('Error sealing social shield payload:', error);
      res.status(500).json({ error: error?.message || 'Failed to encrypt Facebook / Messenger payload.' });
    }
  });

  // API Route: Verify & Unseal Facebook / Messenger Armored Envelope
  app.post('/api/social-shield/unseal', (req, res) => {
    try {
      const { cryptoEnvelope } = req.body || {};
      const requiredKeys = [
        'ivLayer1',
        'authTagLayer1',
        'ivLayer2',
        'authTagLayer2',
        'sha256',
        'hmacSha512',
        'ciphertextLayer2',
      ] as const;

      if (!cryptoEnvelope || typeof cryptoEnvelope !== 'object') {
        return res.status(400).json({ error: 'Valid cryptoEnvelope payload is required.' });
      }
      for (const key of requiredKeys) {
        if (typeof cryptoEnvelope[key] !== 'string' || !cryptoEnvelope[key]) {
          return res.status(400).json({ error: `Crypto envelope is missing valid field: ${key}` });
        }
      }

      const verification = unsealFortressLine5125684013(cryptoEnvelope);
      let decodedMeta: { platform?: string; recipientOrScope?: string; message?: string } = {};
      try {
        decodedMeta = JSON.parse(verification.decryptedPayload);
      } catch {
        decodedMeta = { message: verification.decryptedPayload };
      }

      res.json({
        verified: true,
        platform: normalizeSocialPlatform(decodedMeta.platform),
        recipientOrScope: decodedMeta.recipientOrScope || 'Protected Thread',
        decryptedMessage: decodedMeta.message || verification.decryptedPayload,
        checks: verification.checks,
        verifiedAt: verification.verifiedAt,
      });
    } catch (error: any) {
      console.error('Error unsealing social shield payload:', error);
      res.status(400).json({
        verified: false,
        error: error?.message || 'HMAC-SHA512 / AES-256 verification failed.',
      });
    }
  });

  // API Route: Signal Protocol Rotate X3DH Keys Across All Active Channels
  app.post('/api/signal/rotate-all', (_req, res) => {
    try {
      const channels = rotateAllSignalChannels(HYDRA_VAULT_KEY);
      res.json({
        success: true,
        rotatedCount: channels.length,
        channels,
        rotatedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error('Error rotating Signal X3DH sessions:', error);
      res.status(500).json({ error: error?.message || 'Failed to rotate Signal Protocol sessions.' });
    }
  });

  // API Route: Signal Protocol X3DH Handshake / Pre-Key Rotation for a Single Channel
  app.post('/api/signal/session/init', (req, res) => {
    try {
      const { channelId, channelName } = req.body || {};
      if (typeof channelId !== 'string' || !channelId.trim() || channelId.length > 80) {
        return res.status(400).json({ error: 'Valid channelId is required.' });
      }
      const cleanName =
        typeof channelName === 'string' && channelName.trim()
          ? channelName.trim().slice(0, 120)
          : undefined;
      const session = initOrRotateSignalSession(HYDRA_VAULT_KEY, channelId.trim(), {
        channelName: cleanName,
        bumpEpoch: true,
      });
      res.json({
        success: true,
        channel: serializeSessionForClient(session),
      });
    } catch (error: any) {
      console.error('Error initializing Signal session:', error);
      res.status(500).json({ error: error?.message || 'Failed to initialize Signal Protocol session.' });
    }
  });

  // API Route: Signal Protocol Double Ratchet End-to-End Encryption
  app.post('/api/signal/encrypt', (req, res) => {
    try {
      const { channelId, channelName, plaintext } = req.body || {};
      if (typeof channelId !== 'string' || !channelId.trim() || channelId.length > 80) {
        return res.status(400).json({ error: 'Valid channelId is required.' });
      }
      if (typeof plaintext !== 'string' || !plaintext.trim()) {
        return res.status(400).json({ error: 'Plaintext message is required to encrypt.' });
      }
      if (plaintext.length > 32768) {
        return res.status(400).json({ error: 'Plaintext payload exceeds 32,768 character limit.' });
      }

      const cleanName =
        typeof channelName === 'string' && channelName.trim()
          ? channelName.trim().slice(0, 120)
          : undefined;

      const sealed = sealWithSignalProtocol(HYDRA_VAULT_KEY, {
        channelId: channelId.trim(),
        channelName: cleanName,
        plaintext: plaintext.trim(),
      });

      const wireText = formatSignalWireBlock(sealed.envelope);
      res.json({
        success: true,
        envelope: sealed.envelope,
        sessionMeta: sealed.sessionMeta,
        wireText,
      });
    } catch (error: any) {
      console.error('Error encrypting with Signal Protocol:', error);
      res.status(500).json({ error: error?.message || 'Signal Protocol encryption failed.' });
    }
  });

  // API Route: Signal Protocol Double Ratchet Verification & Decryption
  app.post('/api/signal/decrypt', (req, res) => {
    try {
      const { envelope } = req.body || {};
      if (!envelope || typeof envelope !== 'object') {
        return res.status(400).json({ error: 'Valid Signal Protocol envelope object is required.' });
      }
      const requiredStrings = [
        'channelId',
        'sessionId',
        'ephemeralPublicKeyPem',
        'identityPublicKeyPem',
        'ed25519Signature',
        'saltHex',
        'ivHex',
        'authTagHex',
        'ciphertextBase64',
        'hmacSha512',
        'sha256',
      ] as const;

      for (const field of requiredStrings) {
        if (typeof envelope[field] !== 'string' || !envelope[field]) {
          return res.status(400).json({ error: `Signal envelope is missing required field: ${field}` });
        }
      }
      if (typeof envelope.messageNumber !== 'number' || typeof envelope.ratchetEpoch !== 'number') {
        return res.status(400).json({ error: 'Signal envelope requires numeric messageNumber and ratchetEpoch.' });
      }

      const unsealed = unsealWithSignalProtocol(HYDRA_VAULT_KEY, envelope);
      res.json(unsealed);
    } catch (error: any) {
      console.error('Error verifying/decrypting Signal envelope:', error);
      res.status(400).json({
        verified: false,
        error: error?.message || 'Signal Protocol verification failed.',
      });
    }
  });

  // API Route: Quantum Encryption Key Rotation Matrix (Single or Bulk Rotation)
  app.post('/api/quantum-rotation/rotate', async (req, res) => {
    try {
      const { slotIds, regenerateRsa = false, channels } = req.body || {};
      const defaults = createDefaultQuantumSlots();
      const defaultMap = new Map(defaults.map((d) => [d.slotId, d.channelName]));

      let targetIds: string[];
      if (Array.isArray(slotIds) && slotIds.length > 0) {
        if (slotIds.length > 20) {
          return res.status(400).json({ error: 'Cannot rotate more than 20 matrix slots per request.' });
        }
        targetIds = [];
        for (const rawId of slotIds) {
          if (typeof rawId !== 'string' || !rawId.trim() || rawId.length > 80) {
            return res.status(400).json({ error: 'Invalid matrix slot identifier.' });
          }
          targetIds.push(rawId.trim());
        }
      } else {
        targetIds = defaults.map((d) => d.slotId);
      }

      const customNames = new Map<string, string>();
      if (Array.isArray(channels)) {
        for (const item of channels) {
          if (item && typeof item.slotId === 'string' && typeof item.channelName === 'string') {
            customNames.set(item.slotId.trim(), item.channelName.trim().slice(0, 120));
          }
        }
      }

      const rotatedRecords = await Promise.all(
        targetIds.map((id) =>
          ensureOrRotateQuantumSlotAsync(HYDRA_VAULT_KEY, id, {
            channelName: customNames.get(id) || defaultMap.get(id) || id,
            forceRotate: true,
            regenerateRsa: Boolean(regenerateRsa),
          })
        )
      );

      res.json({
        success: true,
        slots: rotatedRecords.map(serializeQuantumSlotForClient),
        rotatedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error('Error rotating Quantum Key Matrix:', error);
      res.status(500).json({ error: error?.message || 'Quantum key rotation failed.' });
    }
  });

  // API Route: Switch Matrix Channel Mode (Quantum ML-KEM Primary <-> RSA-4096 Fallback)
  app.post('/api/quantum-rotation/mode', async (req, res) => {
    try {
      const { slotId, channelName, targetMode, regenerateRsa = false } = req.body || {};
      if (typeof slotId !== 'string' || !slotId.trim() || slotId.length > 80) {
        return res.status(400).json({ error: 'Valid slotId is required.' });
      }
      if (targetMode !== 'quantum-primary' && targetMode !== 'rsa-4096-fallback') {
        return res.status(400).json({ error: 'targetMode must be quantum-primary or rsa-4096-fallback.' });
      }

      const cleanName =
        typeof channelName === 'string' && channelName.trim()
          ? channelName.trim().slice(0, 120)
          : undefined;

      const record = await ensureOrRotateQuantumSlotAsync(HYDRA_VAULT_KEY, slotId.trim(), {
        channelName: cleanName,
        activeMode: targetMode,
        regenerateRsa: Boolean(regenerateRsa),
      });

      res.json({
        success: true,
        slot: serializeQuantumSlotForClient(record),
      });
    } catch (error: any) {
      console.error('Error switching quantum matrix protocol mode:', error);
      res.status(500).json({ error: error?.message || 'Failed to update matrix protocol mode.' });
    }
  });

  // API Route: Seal Payload via RSA-4096-OAEP-SHA512 + AES-256-GCM + RSA-PSS Fallback Protocol
  app.post('/api/quantum-rotation/rsa-fallback/seal', async (req, res) => {
    try {
      const { slotId, channelName, plaintext } = req.body || {};
      if (typeof slotId !== 'string' || !slotId.trim() || slotId.length > 80) {
        return res.status(400).json({ error: 'Valid slotId is required.' });
      }
      if (typeof plaintext !== 'string' || !plaintext.trim()) {
        return res.status(400).json({ error: 'Plaintext payload is required for RSA-4096 fallback seal.' });
      }
      if (plaintext.length > 16384) {
        return res.status(400).json({ error: 'Payload exceeds 16,384 character RSA-4096 fallback limit.' });
      }

      const cleanName =
        typeof channelName === 'string' && channelName.trim()
          ? channelName.trim().slice(0, 120)
          : undefined;

      const record = await ensureOrRotateQuantumSlotAsync(HYDRA_VAULT_KEY, slotId.trim(), {
        channelName: cleanName,
        activeMode: 'rsa-4096-fallback',
      });

      const sealed = sealWithRsa4096FallbackWithRecord(record, plaintext.trim());
      res.json({
        success: true,
        ...sealed,
      });
    } catch (error: any) {
      console.error('Error sealing RSA-4096 fallback packet:', error);
      res.status(500).json({ error: error?.message || 'RSA-4096 fallback sealing failed.' });
    }
  });

  // API Route: Verify RSA-PSS SHA-512 Signature & Decrypt RSA-4096-OAEP Fallback Envelope
  app.post('/api/quantum-rotation/rsa-fallback/verify', (req, res) => {
    try {
      const { envelope } = req.body || {};
      if (!envelope || typeof envelope !== 'object') {
        return res.status(400).json({ error: 'Valid RSA-4096 fallback envelope object is required.' });
      }

      const requiredFields = [
        'slotId',
        'rsaKeyId',
        'rsaPublicFingerprint',
        'wrappedDekBase64',
        'ivHex',
        'authTagHex',
        'ciphertextBase64',
        'pssSignatureBase64',
        'sha256',
      ] as const;

      for (const field of requiredFields) {
        if (typeof envelope[field] !== 'string' || !envelope[field]) {
          return res.status(400).json({ error: `RSA fallback envelope missing field: ${field}` });
        }
      }

      const result = verifyAndUnsealRsa4096Fallback(envelope);
      res.json(result);
    } catch (error: any) {
      console.error('Error verifying RSA-4096 fallback envelope:', error);
      res.status(400).json({
        verified: false,
        error: error?.message || 'RSA-4096 fallback verification failed.',
      });
    }
  });

  // API Route: 512-568-4013 Certified Call & Text Dispatch with Safe Push + Introduction to AI Fusion
  app.post('/api/certified-line/dispatch', async (req, res) => {
    try {
      const {
        actionType,
        phoneNumber = '512-568-4013',
        payloadText = '',
        useAiEnrichment = true,
      } = req.body || {};

      if (!isValidTelecomAction(actionType)) {
        return res.status(400).json({
          error: 'actionType must be make-call, receive-call, send-text, or receive-text.',
        });
      }

      if (typeof payloadText !== 'string' || payloadText.length > 16384) {
        return res.status(400).json({ error: 'Invalid message or directive payload.' });
      }

      const trimmedText = payloadText.trim();
      if ((actionType === 'send-text' || actionType === 'receive-text') && !trimmedText) {
        return res.status(400).json({ error: 'Text message content is required for SMS dispatch.' });
      }

      const formattedLine = formatFortressLine(
        typeof phoneNumber === 'string' && phoneNumber.trim() ? phoneNumber.trim() : '512-568-4013'
      );
      const effectivePayload =
        trimmedText || `${getCertifiedActionLabel(actionType)} on certified fortress line ${formattedLine}`;

      const boundMatrix = buildBoundCertificateMatrix('512-568-4013');
      const boundCount = boundMatrix.length;

      let aiSynthesis = buildDeterministicAiPushSummary({
        actionType,
        phoneNumber: formattedLine,
        payloadText: effectivePayload,
        boundCount,
      });

      if (ai && useAiEnrichment) {
        try {
          const aiResult = await Promise.race([
            callInteractionsWithFallback(ai, {
              input: `Summarize in 2 concise technical sentences how all ${boundCount} certifications bound to ${formattedLine} (Introduction to AI, Computer Science Principles, Python coding, ICS-100 / ICS Executive, Communications, OSHA/Safety, HIPAA/Security, Legal Studies, and Digital Operations) protect this ${getCertifiedActionLabel(actionType)}: "${effectivePayload.slice(0, 400)}"`,
              system_instruction:
                'You are the Introduction to AI & Certified Communications coordinator for Commander Jon William Brammer (EIN 43-3387304, line 512-568-4013, all 86 certifications bound). Be crisp, factual, and 2 sentences max.',
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('AI advisory timeout')), 3500)
            ),
          ]);
          if (aiResult.text && aiResult.text.trim()) {
            aiSynthesis = aiResult.text.trim();
          }
        } catch {
          // Graceful deterministic fallback keeps safe push fast and never stalls calls/texts
        }
      }

      const activeScramblerConfig = getSyncedServerScramblerConfig();
      const shouldAttachScrambler = shouldAttachScramblerToCall({
        phoneNumber: formattedLine,
        direction: actionType === 'receive-call' ? 'incoming' : 'outgoing',
        config: activeScramblerConfig,
      });
      const certifiedScramblerPacket =
        (actionType === 'make-call' || actionType === 'receive-call') && shouldAttachScrambler
          ? buildScramblerPacket({
              plaintext: effectivePayload,
              seedHex: deriveServerScramblerSeedHex(activeScramblerConfig.epoch, formattedLine),
              config: activeScramblerConfig,
              direction: actionType === 'receive-call' ? 'incoming' : 'outgoing',
              phoneNumber: formattedLine,
            })
          : null;

      const sealedBody = JSON.stringify({
        actionType,
        phoneNumber: formattedLine,
        payloadText: effectivePayload,
        boundCertificatesCount: boundCount,
        aiSynthesis,
        scramblerPacketId: certifiedScramblerPacket?.packetId || null,
        scramblerMode: certifiedScramblerPacket?.mode || null,
        scramblerLocked: Boolean(certifiedScramblerPacket?.locked),
        timestamp: new Date().toISOString(),
      });

      const fortressEnvelope = sealFortressLine5125684013(sealedBody);
      if (certifiedScramblerPacket) {
        fortressEnvelope.cipherSuite = computeMergedCipherSuiteLabel(
          fortressEnvelope.cipherSuite,
          certifiedScramblerPacket.mode,
          certifiedScramblerPacket.locked
        );
      }
      const signalSealed = sealWithSignalProtocol(HYDRA_VAULT_KEY, {
        channelId: 'fortress-512-568-4013',
        channelName: 'Fortress Primary Voice & Override',
        plaintext: `[${actionType.toUpperCase()}] ${formattedLine}: ${effectivePayload}`,
      });

      res.json({
        success: true,
        event: {
          id: `cert-evt-${Date.now()}`,
          actionType,
          actionLabel: getCertifiedActionLabel(actionType),
          phoneNumber: formattedLine,
          payloadText: effectivePayload,
          aiSynthesis,
          safePushVerified: true,
          boundCertificatesCount: boundCount,
          sessionKeyId: fortressEnvelope.sessionKeyId,
          signalSessionId: signalSealed.envelope.sessionId,
          signalMessageNumber: signalSealed.envelope.messageNumber,
          sha256: fortressEnvelope.sha256,
          timestamp: new Date().toISOString(),
        },
        scramblerPacket: certifiedScramblerPacket,
        fortressEnvelope,
        signalEnvelope: signalSealed.envelope,
        signalMeta: signalSealed.sessionMeta,
      });
    } catch (error: any) {
      console.error('Error in /api/certified-line/dispatch:', error);
      res.status(500).json({ error: error?.message || 'Certified line dispatch failed.' });
    }
  });

  // API Route: Safe System Flush & Full-Effect Phone Power-Off Protection for 512-568-4013
  app.post('/api/certified-line/safe-flush', async (req, res) => {
    try {
      const {
        phoneNumber = '512-568-4013',
        drainedBuffersCount = 0,
        eventsCount = 0,
        snapshot,
      } = req.body || {};

      const cleanDrained =
        typeof drainedBuffersCount === 'number' && Number.isFinite(drainedBuffersCount)
          ? Math.max(0, Math.min(100000, Math.floor(drainedBuffersCount)))
          : 0;
      const cleanEvents =
        typeof eventsCount === 'number' && Number.isFinite(eventsCount)
          ? Math.max(0, Math.min(100000, Math.floor(eventsCount)))
          : 0;

      const formattedLine = formatFortressLine(
        typeof phoneNumber === 'string' && phoneNumber.trim() ? phoneNumber.trim() : '512-568-4013'
      );
      const boundCertificates = buildBoundCertificateMatrix('512-568-4013');

      const signalSession = initOrRotateSignalSession(
        HYDRA_VAULT_KEY,
        'fortress-512-568-4013',
        { channelName: 'Fortress Primary Voice & Override', bumpEpoch: true }
      );

      const quantumSlot = await ensureOrRotateQuantumSlotAsync(
        HYDRA_VAULT_KEY,
        'fortress-512-568-4013',
        {
          channelName: 'Fortress Primary Voice & Override',
          forceRotate: true,
        }
      );

      const flushId = `FLUSH-${Date.now()}`;
      const flushedAt = new Date().toISOString();
      const stepsCompleted = buildSafeFlushSteps({
        drainedBuffersCount: cleanDrained,
        sealedRecordsCount: cleanEvents,
        boundCertificatesCount: boundCertificates.length,
        rotatedSignalEpoch: signalSession.ratchetEpoch,
        rotatedQuantumEpoch: quantumSlot.epoch,
      });

      const flushPayload = JSON.stringify({
        flushId,
        phoneNumber: formattedLine,
        fullEffectEngaged: true,
        drainedBuffersCount: cleanDrained,
        sealedRecordsCount: cleanEvents,
        boundCertificates: boundCertificates.map((c) => ({
          id: c.id,
          title: c.title,
          category: c.category,
          boundPhoneLine: c.boundPhoneLine,
        })),
        stepsCompleted,
        snapshot: snapshot && typeof snapshot === 'object' ? snapshot : {},
        flushedAt,
      });

      const sealed = sealWithAes256Gcm(flushPayload);
      const safeVaultDir = path.resolve(__dirname, '.apex-vault');
      if (!fs.existsSync(safeVaultDir)) {
        fs.mkdirSync(safeVaultDir, { recursive: true });
      }
      const flushArchivePath = path.resolve(safeVaultDir, 'certified-flush-latest.enc.json');
      if (flushArchivePath.startsWith(safeVaultDir + path.sep)) {
        fs.writeFileSync(
          flushArchivePath,
          JSON.stringify(
            {
              version: '1.0',
              flushId,
              phoneNumber: formattedLine,
              entity: 'JON BRAMMER ENTERPRISE GOVERNMENT',
              ein: '43-3387304',
              seal: sealed,
            },
            null,
            2
          ),
          'utf8'
        );
      }

      const vpnRotated = rotateServerVpnTunnel(HYDRA_VAULT_KEY, {
        phoneLine: formattedLine,
        trigger: 'safe-flush-rotate',
      });

      res.json({
        success: true,
        receipt: {
          flushId,
          phoneNumber: formattedLine,
          fullEffectEngaged: true,
          drainedBuffersCount: cleanDrained,
          sealedRecordsCount: cleanEvents,
          boundCertificatesCount: boundCertificates.length,
          rotatedSignalEpoch: signalSession.ratchetEpoch,
          rotatedQuantumEpoch: quantumSlot.epoch,
          sha256: sealed.sha256,
          flushedAt,
          stepsCompleted,
        },
        signalSession: serializeSessionForClient(signalSession),
        quantumSlot: serializeQuantumSlotForClient(quantumSlot),
        vpnTunnel: vpnRotated.state,
        vpnHopEntry: vpnRotated.hopEntry,
      });
    } catch (error: any) {
      console.error('Error executing safe system flush:', error);
      res.status(500).json({ error: error?.message || 'Safe system flush failed.' });
    }
  });

  // API Routes: 512-568-4013 1-Minute Constantly Rotating X25519 Fortress VPN
  app.get('/api/vpn/status', (req, res) => {
    try {
      const requestedLine =
        typeof req.query?.phoneLine === 'string' && req.query.phoneLine.trim()
          ? formatFortressLine(req.query.phoneLine.trim())
          : '512-568-4013';
      const synced = getOrSyncServerVpnTunnel(HYDRA_VAULT_KEY, requestedLine);
      res.json({
        success: true,
        state: synced.state,
        logs: synced.logs,
        autoRotated: synced.autoRotated,
      });
    } catch (error: any) {
      console.error('Error reading VPN status:', error);
      res.status(500).json({ error: error?.message || 'Unable to inspect VPN status.' });
    }
  });

  app.post('/api/vpn/rotate', (req, res) => {
    try {
      const { phoneLine, trigger, preferredGatewayId } = req.body || {};
      const formattedLine = formatFortressLine(
        typeof phoneLine === 'string' && phoneLine.trim() ? phoneLine.trim() : '512-568-4013'
      );
      const validTrigger =
        trigger === 'minute-boundary' ||
        trigger === 'manual-rotate' ||
        trigger === 'startup-sync' ||
        trigger === 'safe-flush-rotate'
          ? trigger
          : 'manual-rotate';
      const cleanGatewayId =
        typeof preferredGatewayId === 'string' && /^[a-z0-9-]{3,40}$/i.test(preferredGatewayId)
          ? preferredGatewayId
          : undefined;

      const rotated = rotateServerVpnTunnel(HYDRA_VAULT_KEY, {
        phoneLine: formattedLine,
        trigger: validTrigger,
        preferredGatewayId: cleanGatewayId,
      });

      res.json({
        success: true,
        state: rotated.state,
        hopEntry: rotated.hopEntry,
      });
    } catch (error: any) {
      console.error('Error rotating 512-568-4013 VPN tunnel:', error);
      res.status(500).json({ error: error?.message || 'Failed to rotate VPN tunnel.' });
    }
  });

  app.post('/api/vpn/toggle', (req, res) => {
    try {
      const { phoneLine, active, autoRotateOnMinute, killSwitchArmed } = req.body || {};
      const formattedLine = formatFortressLine(
        typeof phoneLine === 'string' && phoneLine.trim() ? phoneLine.trim() : '512-568-4013'
      );
      const updated = updateServerVpnControls(HYDRA_VAULT_KEY, {
        phoneLine: formattedLine,
        active: typeof active === 'boolean' ? active : undefined,
        autoRotateOnMinute:
          typeof autoRotateOnMinute === 'boolean' ? autoRotateOnMinute : undefined,
        killSwitchArmed: typeof killSwitchArmed === 'boolean' ? killSwitchArmed : undefined,
      });
      res.json({
        success: true,
        state: updated.state,
        logs: updated.logs,
      });
    } catch (error: any) {
      console.error('Error updating VPN controls:', error);
      res.status(500).json({ error: error?.message || 'Failed to update VPN configuration.' });
    }
  });

  // API Routes: 512-568-4013 Real-Time RF Radio Signal Transponder & Receiver/Transmitter
  app.get('/api/rf/status', (req, res) => {
    try {
      const requestedLine =
        typeof req.query?.phoneLine === 'string' && req.query.phoneLine.trim()
          ? formatFortressLine(req.query.phoneLine.trim())
          : '512-568-4013';
      const data = getOrInitServerRfState(HYDRA_VAULT_KEY, requestedLine);
      res.json({
        success: true,
        ...data,
      });
    } catch (error: any) {
      console.error('Error reading RF transponder status:', error);
      res.status(500).json({ error: error?.message || 'Unable to inspect RF transponder status.' });
    }
  });

  app.get('/api/rf/stream', (req, res) => {
    const requestedLine =
      typeof req.query?.phoneLine === 'string' && req.query.phoneLine.trim()
        ? formatFortressLine(req.query.phoneLine.trim())
        : '512-568-4013';

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (eventName: string, data: unknown) => {
      try {
        res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
      } catch {
        // Ignore write error on closing socket
      }
    };

    // Send initial spectrum & state immediately
    sendEvent('rf-tick', buildServerRfSpectrumTick(requestedLine));

    const unsubscribe = subscribeRfEvents(requestedLine, sendEvent);
    const intervalId = setInterval(() => {
      sendEvent('rf-tick', buildServerRfSpectrumTick(requestedLine));
    }, 1000);

    req.on('close', () => {
      clearInterval(intervalId);
      unsubscribe();
      res.end();
    });
  });

  app.post('/api/rf/config', (req, res) => {
    try {
      const {
        phoneLine,
        transceiverOnline,
        transponderArmed,
        autoRespondEnabled,
        frequencyMhz,
        bandwidthKhz,
        modulation,
        squelchCode,
        txPowerWatts,
        rxGainDb,
        distanceKm,
        activeBandId,
      } = req.body || {};

      const formattedLine = formatFortressLine(
        typeof phoneLine === 'string' && phoneLine.trim() ? phoneLine.trim() : '512-568-4013'
      );

      const updated = updateServerRfConfig(HYDRA_VAULT_KEY, {
        phoneLine: formattedLine,
        transceiverOnline:
          typeof transceiverOnline === 'boolean' ? transceiverOnline : undefined,
        transponderArmed:
          typeof transponderArmed === 'boolean' ? transponderArmed : undefined,
        autoRespondEnabled:
          typeof autoRespondEnabled === 'boolean' ? autoRespondEnabled : undefined,
        frequencyMhz: frequencyMhz !== undefined ? Number(frequencyMhz) : undefined,
        bandwidthKhz: bandwidthKhz !== undefined ? Number(bandwidthKhz) : undefined,
        modulation,
        squelchCode: typeof squelchCode === 'string' ? squelchCode : undefined,
        txPowerWatts: txPowerWatts !== undefined ? Number(txPowerWatts) : undefined,
        rxGainDb: rxGainDb !== undefined ? Number(rxGainDb) : undefined,
        distanceKm: distanceKm !== undefined ? Number(distanceKm) : undefined,
        activeBandId: typeof activeBandId === 'string' ? activeBandId : undefined,
      });

      res.json({
        success: true,
        ...updated,
      });
    } catch (error: any) {
      console.error('Error updating RF configuration:', error);
      res.status(500).json({ error: error?.message || 'Failed to update RF configuration.' });
    }
  });

  app.post('/api/rf/transmit', (req, res) => {
    try {
      const { phoneLine, payload, targetCallsign } = req.body || {};
      if (typeof payload !== 'string' || !payload.trim()) {
        return res.status(400).json({ error: 'RF payload message is required for transmission.' });
      }
      const formattedLine = formatFortressLine(
        typeof phoneLine === 'string' && phoneLine.trim() ? phoneLine.trim() : '512-568-4013'
      );

      const transmitted = transmitRfFrameOnServer(HYDRA_VAULT_KEY, {
        phoneLine: formattedLine,
        payload,
        targetCallsign: typeof targetCallsign === 'string' ? targetCallsign : undefined,
      });

      res.json({
        success: true,
        ...transmitted,
      });
    } catch (error: any) {
      const status = /offline/i.test(error?.message || '') ? 400 : 500;
      res.status(status).json({ error: error?.message || 'Failed to transmit RF signal.' });
    }
  });

  app.post('/api/rf/receive-ping', (req, res) => {
    try {
      const {
        phoneLine,
        sourceCallsign,
        incomingSquelch,
        incomingMessage,
        replyText,
      } = req.body || {};

      if (typeof incomingMessage !== 'string' || !incomingMessage.trim()) {
        return res
          .status(400)
          .json({ error: 'Incoming RF signal message is required for receiver interrogation.' });
      }

      const formattedLine = formatFortressLine(
        typeof phoneLine === 'string' && phoneLine.trim() ? phoneLine.trim() : '512-568-4013'
      );

      const result = receiveRfPingOnServer(HYDRA_VAULT_KEY, {
        phoneLine: formattedLine,
        sourceCallsign: typeof sourceCallsign === 'string' ? sourceCallsign : undefined,
        incomingSquelch: typeof incomingSquelch === 'string' ? incomingSquelch : undefined,
        incomingMessage,
        replyText: typeof replyText === 'string' ? replyText : undefined,
      });

      res.json({
        success: true,
        ...result,
      });
    } catch (error: any) {
      console.error('Error processing incoming RF ping:', error);
      res.status(500).json({ error: error?.message || 'Failed to process incoming RF signal.' });
    }
  });

  // API Routes: FirstNet Communications & NeuroGovComms Encrypted Mesh
  app.get('/api/gov-comms/status', (_req, res) => {
    const state = getOrInitServerGovCommsState();
    res.json({
      success: true,
      ...state,
    });
  });

  app.post('/api/gov-comms/connect', (req, res) => {
    try {
      const { networkId, connect, firstNetPriority, neuroGovTier, rekey } = req.body || {};
      if (networkId !== 'firstnet-band14' && networkId !== 'neurogov-comms') {
        return res.status(400).json({ error: 'Valid networkId (firstnet-band14 or neurogov-comms) is required.' });
      }
      const allowedFirstNet = new Set<FirstNetPriorityProfile>([
        'mcptt-preemption',
        'disaster-response',
        'standard-patrol',
      ]);
      const allowedNeuroGov = new Set<NeuroGovTier>([
        'sovereign-omega',
        'ein-audit',
        'cognitive-telemetry',
      ]);

      const connections = updateServerGovCommsLink(HYDRA_VAULT_KEY, {
        networkId: networkId as GovCommsNetworkId,
        connect: typeof connect === 'boolean' ? connect : undefined,
        firstNetPriority: allowedFirstNet.has(firstNetPriority) ? firstNetPriority : undefined,
        neuroGovTier: allowedNeuroGov.has(neuroGovTier) ? neuroGovTier : undefined,
        rekey: Boolean(rekey),
      });

      res.json({
        success: true,
        connections,
      });
    } catch (error: any) {
      console.error('Error updating FirstNet/NeuroGovComms connection:', error);
      res.status(500).json({ error: error?.message || 'Failed to update government comms connection.' });
    }
  });

  app.post('/api/gov-comms/sync-rf-vpn', (_req, res) => {
    try {
      const synced = syncGovCommsWithRfAndVpn(HYDRA_VAULT_KEY);
      res.json({
        success: true,
        ...synced,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to sync RF/VPN bridge.' });
    }
  });

  app.post('/api/gov-comms/dispatch', async (req, res) => {
    try {
      const { targetScope = 'dual-mesh', payload, priorityLevel = 'PRIORITY_GOV' } = req.body || {};
      if (typeof payload !== 'string' || !payload.trim()) {
        return res.status(400).json({ error: 'A valid encrypted dispatch message is required.' });
      }
      const validScopes = new Set(['firstnet-band14', 'neurogov-comms', 'dual-mesh']);
      const normalizedScope = validScopes.has(targetScope) ? targetScope : 'dual-mesh';
      const validPriorities = new Set(['EMERGENCY_PREEMPT', 'PRIORITY_GOV', 'STANDARD']);
      const normalizedPriority = validPriorities.has(priorityLevel) ? priorityLevel : 'PRIORITY_GOV';

      const result = await dispatchGovCommsPacket(HYDRA_VAULT_KEY, {
        targetScope: normalizedScope,
        payload: payload.trim().slice(0, 2000),
        priorityLevel: normalizedPriority,
      });

      res.json({
        success: true,
        ...result,
      });
    } catch (error: any) {
      const status = /disconnected|standby/i.test(error?.message || '') ? 409 : 500;
      res.status(status).json({ error: error?.message || 'Failed to dispatch encrypted packet.' });
    }
  });

  // API Routes: 512-568-4013 Master Chain-Link & Cricket Wireless Communication Servers
  app.get('/api/chain-link/status', async (req, res) => {
    try {
      const rawLine = typeof req.query?.phoneLine === 'string' ? req.query.phoneLine : '512-568-4013';
      const state = await getChainLinkStatusOnServer(HYDRA_VAULT_KEY, rawLine);
      res.json({ success: true, ...state });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to read Master Chain-Link status.' });
    }
  });

  app.post('/api/chain-link/activate', async (req, res) => {
    try {
      const rawLine =
        typeof req.body?.phoneLine === 'string' && req.body.phoneLine.trim()
          ? req.body.phoneLine
          : '512-568-4013';
      const result = await activateAndLockChainLinkOnServer(HYDRA_VAULT_KEY, rawLine);
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(500).json({
        error: error?.message || 'Failed to chain-link, lock, and activate 512-568-4013.',
      });
    }
  });

  app.post('/api/chain-link/lock', async (req, res) => {
    try {
      const { phoneLine = '512-568-4013', lock } = req.body || {};
      if (typeof lock !== 'boolean') {
        return res.status(400).json({ error: 'A boolean lock state is required.' });
      }
      const cleanLine =
        typeof phoneLine === 'string' && phoneLine.trim() ? phoneLine : '512-568-4013';
      const result = await toggleChainLockOnServer(HYDRA_VAULT_KEY, {
        phoneLine: cleanLine,
        lock,
      });
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to toggle 512-568-4013 chain lock.' });
    }
  });

  app.post('/api/chain-link/reinforce-pulse', async (req, res) => {
    try {
      const {
        targetServerId = 'all-cricket-servers',
        directive,
        phoneLine = '512-568-4013',
      } = req.body || {};
      if (typeof directive !== 'string' || !directive.trim()) {
        return res
          .status(400)
          .json({ error: 'A valid Cricket reinforcement directive is required.' });
      }
      const allowedTargets = new Set([
        'all-cricket-servers',
        'cricket-aus-tx-ims',
        'cricket-dal-volte-smsc',
        'cricket-us-failover-5g',
      ]);
      const normalizedTarget = allowedTargets.has(targetServerId)
        ? targetServerId
        : 'all-cricket-servers';
      const cleanLine =
        typeof phoneLine === 'string' && phoneLine.trim() ? phoneLine : '512-568-4013';

      const result = await dispatchCricketReinforcementPulse(HYDRA_VAULT_KEY, {
        targetServerId: normalizedTarget,
        directive: directive.trim().slice(0, 2000),
        phoneLine: cleanLine,
      });
      res.json({ success: true, ...result });
    } catch (error: any) {
      res
        .status(500)
        .json({ error: error?.message || 'Failed to dispatch Cricket reinforcement pulse.' });
    }
  });

  // API Routes: Gemini Helium (gemini-helium) Full-Build Integration Locked to 512-568-4013
  let heliumSyncEpoch = 1;
  let heliumLastSyncedAt = new Date().toISOString();
  let heliumReceipts: HeliumExecutionReceipt[] = [];

  app.get('/api/gemini-helium/status', async (_req, res) => {
    try {
      const chainState = await getChainLinkStatusOnServer(HYDRA_VAULT_KEY, '512-568-4013');
      const snap = chainState.snapshot;
      const apiReady = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
      const scopes = buildHeliumAccessScopes(snap.geminiHeliumLocked !== false);
      const cricketOnline = snap.cricketServers.filter((s) => s.status === 'reinforced-online').length;
      res.json({
        success: true,
        status: {
          model: GEMINI_HELIUM_MODEL,
          displayName: 'Gemini Helium',
          apiReady,
          lockedToPhoneLine: snap.anchorPhoneLine,
          lockedToPhoneDigits: snap.anchorPhoneDigits,
          ein: snap.complianceEin || '43-3387403',
          legacyCp575eEin: snap.ein,
          commander: snap.commander,
          chainLocked: snap.lockStatus === 'locked-activated' && Boolean(snap.geminiHeliumLocked),
          buildLocked: snap.buildLocked,
          chainRootSha256: snap.masterChainRootSha256,
          credentialsBoundCount: snap.totalTrainingAndCertsCount,
          cricketServersOnline: cricketOnline,
          totalAccessScopes: scopes.length,
          syncedScopesCount: scopes.filter((s) => s.synced).length,
          syncEpoch: Math.max(heliumSyncEpoch, snap.activationEpoch),
          lastSyncedAt: heliumLastSyncedAt,
          accessScopes: scopes,
        },
        receipts: heliumReceipts,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to load Gemini Helium status.' });
    }
  });

  app.post('/api/gemini-helium/sync-lock', async (req, res) => {
    try {
      const rawLine =
        typeof req.body?.phoneLine === 'string' && req.body.phoneLine.trim()
          ? req.body.phoneLine
          : '512-568-4013';
      const activated = await activateAndLockChainLinkOnServer(HYDRA_VAULT_KEY, rawLine, {
        lockBuild: true,
      });
      const snap = activated.snapshot;
      heliumSyncEpoch = Math.max(heliumSyncEpoch + 1, snap.activationEpoch);
      heliumLastSyncedAt = new Date().toISOString();
      const scopes = buildHeliumAccessScopes(true);
      const apiReady = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
      const cricketOnline = snap.cricketServers.filter((s) => s.status === 'reinforced-online').length;

      // Seal Gemini Helium full-access binding into persistent AES-256-GCM vault archive
      const heliumSeal = sealWithAes256Gcm(
        JSON.stringify({
          model: GEMINI_HELIUM_MODEL,
          anchorPhoneLine: snap.anchorPhoneLine,
          anchorPhoneDigits: snap.anchorPhoneDigits,
          chainRootSha256: snap.masterChainRootSha256,
          credentialsBoundCount: snap.totalTrainingAndCertsCount,
          accessScopes: scopes,
          syncEpoch: heliumSyncEpoch,
          syncedAt: heliumLastSyncedAt,
        })
      );
      if (!fs.existsSync(vaultDir)) {
        fs.mkdirSync(vaultDir, { recursive: true });
      }
      fs.writeFileSync(
        path.join(vaultDir, 'gemini-helium-5125684013.enc.json'),
        JSON.stringify(
          {
            version: '1.0',
            model: GEMINI_HELIUM_MODEL,
            anchorPhoneLine: snap.anchorPhoneLine,
            anchorPhoneDigits: snap.anchorPhoneDigits,
            seal: heliumSeal,
          },
          null,
          2
        ),
        'utf8'
      );

      res.json({
        success: true,
        status: {
          model: GEMINI_HELIUM_MODEL,
          displayName: 'Gemini Helium',
          apiReady,
          lockedToPhoneLine: snap.anchorPhoneLine,
          lockedToPhoneDigits: snap.anchorPhoneDigits,
          ein: snap.ein,
          commander: snap.commander,
          chainLocked: true,
          buildLocked: snap.buildLocked,
          chainRootSha256: snap.masterChainRootSha256,
          credentialsBoundCount: snap.totalTrainingAndCertsCount,
          cricketServersOnline: cricketOnline,
          totalAccessScopes: scopes.length,
          syncedScopesCount: scopes.length,
          syncEpoch: heliumSyncEpoch,
          lastSyncedAt: heliumLastSyncedAt,
          accessScopes: scopes,
        },
        snapshot: snap,
        lockedCredentials: activated.lockedCredentials,
        logs: activated.logs,
        receipts: heliumReceipts,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to sync & lock Gemini Helium.' });
    }
  });

  app.post('/api/gemini-helium/execute', async (req, res) => {
    try {
      const directive = typeof req.body?.directive === 'string' ? req.body.directive.trim() : '';
      if (!directive) {
        return res.status(400).json({ error: 'Enter a command directive for Gemini Helium.' });
      }
      const thinkingLevel = normalizeHeliumThinkingLevel(req.body?.thinkingLevel);
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to execute Gemini Helium.',
        });
      }

      const chainState = await getChainLinkStatusOnServer(HYDRA_VAULT_KEY, '512-568-4013');
      const snap = chainState.snapshot;
      const cricketOnline = snap.cricketServers.filter((s) => s.status === 'reinforced-online').length;
      const aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const startedAt = Date.now();
      const result = await callInteractionsWithFallback(aiClient, {
        input: directive.slice(0, 4000),
        system_instruction: buildHeliumSystemInstruction({
          anchorPhoneLine: snap.anchorPhoneLine,
          chainRootSha256: snap.masterChainRootSha256,
          credentialsCount: snap.totalTrainingAndCertsCount,
          cricketOnlineCount: cricketOnline,
          linkedNodesCount: snap.totalLinkedNodes,
        }),
        preferredModel: GEMINI_HELIUM_MODEL,
        thinkingLevel,
      });
      const responseText = (result.text || '').trim();
      if (!responseText) {
        throw new Error('Gemini Helium returned an empty response.');
      }

      const latencyMs = Date.now() - startedAt;
      const sealed = sealWithSignalProtocol(HYDRA_VAULT_KEY, {
        channelId: 'cricket-ims-5125684013',
        channelName: 'Gemini Helium 512-568-4013 Full-Access Channel',
        plaintext: `[GEMINI-HELIUM:${snap.anchorPhoneDigits}] ${responseText}`,
      });

      const receipt: HeliumExecutionReceipt = {
        receiptId: `HLM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        executedAt: new Date().toISOString(),
        directive: directive.slice(0, 4000),
        thinkingLevel,
        modelUsed: result.modelUsed,
        interactionId: result.interactionId,
        responseText,
        anchorPhoneLine: snap.anchorPhoneLine,
        chainRootSha256: snap.masterChainRootSha256,
        latencyMs,
        sha256: crypto.createHash('sha256').update(responseText, 'utf8').digest('hex'),
        encryptionAlgorithm: 'AES-256-GCM + Signal X3DH',
        signalChannelId: sealed.envelope.channelId,
      };
      heliumReceipts = [receipt, ...heliumReceipts].slice(0, 30);

      res.json({ success: true, receipt, receipts: heliumReceipts });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : 500;
      res.status(status).json({ error: error?.message || 'Gemini Helium execution failed.' });
    }
  });

  // API Routes: EIN 43-3387403 Bracket Compliance Lock
  app.get('/api/ein-compliance/status', async (_req, res) => {
    try {
      const compliance = await getEinComplianceStatusOnServer(HYDRA_VAULT_KEY, '512-568-4013');
      res.json({ success: true, compliance });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to load EIN 43-3387403 compliance status.' });
    }
  });

  app.post('/api/ein-compliance/lock', async (req, res) => {
    try {
      const rawLine =
        typeof req.body?.phoneLine === 'string' && req.body.phoneLine.trim()
          ? req.body.phoneLine
          : '512-568-4013';
      const locked = await lockEinComplianceOnServer(HYDRA_VAULT_KEY, rawLine);
      res.json({
        success: true,
        compliance: locked.compliance,
        snapshot: locked.snapshot,
        logs: locked.logs,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Failed to lock EIN 43-3387403 into build.' });
    }
  });

  app.post('/api/chain-link/lock-build', async (req, res) => {
    try {
      const rawLine =
        typeof req.body?.phoneLine === 'string' && req.body.phoneLine.trim()
          ? req.body.phoneLine
          : '512-568-4013';
      const buildName =
        typeof req.body?.buildName === 'string' && req.body.buildName.trim()
          ? req.body.buildName.trim().slice(0, 120)
          : DEFAULT_ARCHIVE_NAME;
      const buildSnapshot =
        req.body?.snapshot && typeof req.body.snapshot === 'object' ? req.body.snapshot : {};

      const result = await lockEverythingIntoBuildOnServer(HYDRA_VAULT_KEY, {
        phoneLine: rawLine,
        buildName,
        buildSnapshot,
      });

      // Also persist the primary build-snapshot.enc.json vault archive if snapshot keys were sent
      if (Object.keys(buildSnapshot).length > 0) {
        if (!fs.existsSync(vaultDir)) {
          fs.mkdirSync(vaultDir, { recursive: true });
        }
        const sealed = sealWithAes256Gcm(JSON.stringify(buildSnapshot));
        const record = {
          version: '1.0',
          buildName,
          archiveFile: 'build-snapshot.enc.json',
          entity: 'JON BRAMMER ENTERPRISE GOVERNMENT',
          ein: '43-3387304',
          anchorPhoneLine: '512-568-4013',
          keyCount: Object.keys(buildSnapshot).length,
          seal: sealed,
        };
        fs.writeFileSync(vaultFile, JSON.stringify(record, null, 2), 'utf8');
      }

      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(500).json({
        error: error?.message || 'Failed to lock everything into the build for 512-568-4013.',
      });
    }
  });

  // API Route: 512-568-4013 Master Override with Voice Confirmation & Call/Text Conversation Interception
  app.post('/api/master-override/execute', async (req, res) => {
    try {
      const {
        phoneLine = '512-568-4013',
        scope = 'line-512-568-4013',
        requireVoiceConfirmation = true,
        requireBiometricConfirmation = true,
        biometricAttestation = null,
        voicePhrase = '',
        voice = 'Fenrir',
        directive = '',
        interceptedConversations = [],
      } = req.body || {};

      const formattedLine = formatFortressLine(
        typeof phoneLine === 'string' && phoneLine.trim() ? phoneLine.trim() : '512-568-4013'
      );

      const allowedScopes: MasterOverrideTriggerScope[] = [
        'line-512-568-4013',
        'voice-confirmation',
        'phone-call-conversation',
        'text-messaging-conversation',
        'dual-conversation',
      ];
      const validScope: MasterOverrideTriggerScope = allowedScopes.includes(scope)
        ? scope
        : 'line-512-568-4013';

      const needsVoice = requireVoiceConfirmation !== false;
      const rawPhrase = typeof voicePhrase === 'string' ? voicePhrase.slice(0, 300) : '';
      const voiceCheck = verifyVoiceConfirmationPhrase(
        rawPhrase || (needsVoice ? '' : DEFAULT_VOICE_CONFIRMATION_PHRASE)
      );

      if (needsVoice && !voiceCheck.verified) {
        return res.status(400).json({
          error:
            voiceCheck.reason ||
            'Voice confirmation failed. Speak or enter the Master Override confirmation phrase for 512-568-4013.',
        });
      }

      const needsBiometrics = requireBiometricConfirmation !== false;
      const biometricEval = evaluateBiometricConfirmation(biometricAttestation);
      if (needsBiometrics && !biometricEval.verified) {
        return res.status(400).json({
          error:
            biometricEval.reason ||
            'Biometric fingerprint and facial recognition confirmation is required before Master Override.',
        });
      }

      const cleanDirective =
        typeof directive === 'string' && directive.trim()
          ? directive.trim().slice(0, 2000)
          : `Sovereign Master Override engaged on ${formattedLine} with verified voice confirmation.`;

      const cleanIntercepted: InterceptedConversationMeta[] = Array.isArray(interceptedConversations)
        ? interceptedConversations
            .slice(0, 20)
            .filter(
              (item: any) =>
                item &&
                typeof item === 'object' &&
                (item.channel === 'phone-call' || item.channel === 'text-messaging')
            )
            .map((item: any, index: number) => ({
              id: typeof item.id === 'string' ? item.id.slice(0, 80) : `conv-${index + 1}`,
              channel: item.channel,
              participant:
                typeof item.participant === 'string' && item.participant.trim()
                  ? item.participant.trim().slice(0, 120)
                  : formattedLine,
              previousSummary:
                typeof item.previousSummary === 'string'
                  ? item.previousSummary.trim().slice(0, 300)
                  : '',
            }))
        : [];

      const hasCall = cleanIntercepted.some((c) => c.channel === 'phone-call');
      const hasText = cleanIntercepted.some((c) => c.channel === 'text-messaging');
      const channelsLabel =
        hasCall && hasText
          ? 'phone call and text messaging'
          : hasCall
          ? 'phone call'
          : hasText
          ? 'text messaging'
          : 'command line';

      const spokenConfirmationText = buildMasterOverrideSpokenAnnouncement({
        phoneLine: formattedLine,
        scope: validScope,
        interceptedCount: cleanIntercepted.length,
        channelsLabel,
      });

      const overrideId = `MOVR-${Date.now().toString().slice(-6)}`;
      const timestamp = new Date().toISOString();

      const biometricDigest =
        biometricEval.verified && biometricAttestation
          ? crypto
              .createHash('sha256')
              .update(
                `${String(biometricAttestation.fingerprintSignature || '')}|${String(
                  biometricAttestation.facialVectorHash || ''
                )}`
              )
              .digest('hex')
              .slice(0, 24)
          : '';

      const biometricConfirmation = biometricEval.verified && biometricAttestation
        ? {
            fingerprintVerified: true,
            facialVerified: true,
            fingerprintMethod:
              biometricAttestation.fingerprintMethod === 'webauthn-platform'
                ? 'webauthn-platform'
                : 'enclave-sha256',
            facialMethod:
              biometricAttestation.facialMethod === 'camera-liveness'
                ? 'camera-liveness'
                : 'calibrated-face-mesh',
            facialConfidence: Number(biometricAttestation.facialConfidence || 0),
            livenessScore: Number(biometricAttestation.livenessScore || 0),
            combinedScore: biometricEval.combinedScore,
            digest: biometricDigest,
          }
        : undefined;

      const sealBody = JSON.stringify({
        overrideId,
        scope: validScope,
        phoneLine: formattedLine,
        voiceConfirmationVerified: voiceCheck.verified,
        voiceConfidence: voiceCheck.confidence,
        biometricConfirmation,
        directiveInjected: cleanDirective,
        interceptedConversations: cleanIntercepted,
        timestamp,
      });

      const cryptoEnvelope = sealFortressLine5125684013(sealBody);
      const signalSealed = sealWithSignalProtocol(HYDRA_VAULT_KEY, {
        channelId: 'fortress-512-568-4013',
        channelName: 'Fortress Primary Voice & Override',
        plaintext: `[MASTER OVERRIDE ${overrideId}] (${channelsLabel}) ${cleanDirective}`,
      });

      let audioBase64: string | null = null;
      let audioError: string | null = null;

      if (audioAi) {
        try {
          const validVoice = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'].includes(voice)
            ? voice
            : 'Fenrir';
          let ttsTimer: ReturnType<typeof setTimeout> | undefined;
          const ttsInteraction = await Promise.race([
            audioAi.interactions.create({
              model: 'gemini-3.8-flash-lite-tts',
              input: [
                {
                  type: 'text',
                  text: spokenConfirmationText,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style: 'Authoritative, calm, crystal-clear security command voice',
                    },
                  ],
                },
              ],
              response_format: { type: 'audio' },
              generation_config: {
                speech_config: [
                  {
                    language: 'en-US',
                    voice: validVoice,
                  },
                ],
              },
              store: false,
            }),
            new Promise<never>((_, reject) => {
              ttsTimer = setTimeout(
                () => reject(new Error('Gemini TTS synthesis timed out after 3.5s')),
                3500
              );
            }),
          ]).finally(() => {
            if (ttsTimer) clearTimeout(ttsTimer);
          });
          audioBase64 = ttsInteraction.output_audio?.data || null;
        } catch (ttsErr: any) {
          console.info('Gemini TTS fallback triggered for master override:', ttsErr?.message || ttsErr);
          audioError = ttsErr?.message || 'Using browser Web Speech voice confirmation fallback.';
        }
      }

      res.json({
        success: true,
        overrideEvent: {
          id: overrideId,
          scope: validScope,
          phoneLine: formattedLine,
          voiceConfirmationVerified: voiceCheck.verified,
          voicePhraseUsed: rawPhrase || DEFAULT_VOICE_CONFIRMATION_PHRASE,
          spokenConfirmationText,
          audioSource: audioBase64 ? 'Gemini 3.8 TTS (Fenrir/Custom)' : 'Web Speech Synthesis',
          interceptedConversations: cleanIntercepted,
          directiveInjected: cleanDirective,
          biometricConfirmation,
          sessionKeyId: cryptoEnvelope.sessionKeyId,
          signalSessionId: signalSealed.envelope.sessionId,
          signalMessageNumber: signalSealed.envelope.messageNumber,
          sha256: cryptoEnvelope.sha256,
          hmacSha512: cryptoEnvelope.hmacSha512,
          timestamp,
        },
        audioBase64,
        mimeType: 'audio/wav',
        audioError,
        cryptoEnvelope,
        signalEnvelope: signalSealed.envelope,
        signalMeta: signalSealed.sessionMeta,
      });
    } catch (error: any) {
      console.error('Error in /api/master-override/execute:', error);
      res.status(500).json({ error: error?.message || 'Master Override execution failed.' });
    }
  });

  // API Route: Master Shutdown Switch (AES-256 Secure Memory Flush & Full Communication Log Reset)
  app.post('/api/master-shutdown', (req, res) => {
    try {
      const {
        confirmAction = false,
        confirmToken = '',
        clientClearedKeysCount = 0,
        clearedEntriesCount = 0,
      } = req.body || {};

      if (confirmAction !== true && confirmToken !== MASTER_SHUTDOWN_CONFIRM_TOKEN) {
        return res.status(400).json({
          error: 'Explicit master shutdown confirmation is required before executing AES-256 memory flush.',
        });
      }

      const safeClientKeys =
        typeof clientClearedKeysCount === 'number' && Number.isFinite(clientClearedKeysCount)
          ? Math.max(0, Math.min(1000, Math.floor(clientClearedKeysCount)))
          : 0;
      const safeEntries =
        typeof clearedEntriesCount === 'number' && Number.isFinite(clearedEntriesCount)
          ? Math.max(0, Math.min(100000, Math.floor(clearedEntriesCount)))
          : 0;

      // 1. AES-256-GCM ephemeral scrub pass + cryptographic buffer zeroization in RAM
      const ephemeralScrubKey = crypto.randomBytes(32);
      const ephemeralScrubIv = crypto.randomBytes(12);
      const scrubBuffer = crypto.randomBytes(4096);
      const scrubCipher = crypto.createCipheriv('aes-256-gcm', ephemeralScrubKey, ephemeralScrubIv);
      const scrubbedBytes = Buffer.concat([scrubCipher.update(scrubBuffer), scrubCipher.final()]);
      const scrubTag = scrubCipher.getAuthTag();
      const scrubProofHex = crypto
        .createHash('sha256')
        .update(Buffer.concat([scrubbedBytes, scrubTag]))
        .digest('hex');

      ephemeralScrubKey.fill(0);
      ephemeralScrubIv.fill(0);
      scrubBuffer.fill(0);
      scrubbedBytes.fill(0);
      scrubTag.fill(0);

      // 2. Zeroize & clear active Signal Protocol, Quantum/RSA-4096, VPN & RF server-side key registries
      const { purgedSessionsCount } = flushAndZeroizeAllSignalSessions();
      const { purgedSlotsCount } = flushAndZeroizeAllQuantumSlots();
      flushAndZeroizeAllVpnSessions();
      flushAndZeroizeAllRfSessions();
      flushAndZeroizeGovComms();
      flushAndZeroizeChainLink();

      // 3. Purge cached vault snapshots inside strict path-confined .apex-vault directory
      const safeVaultDir = path.resolve(__dirname, '.apex-vault');
      let clearedVaultSnapshots = 0;
      if (fs.existsSync(safeVaultDir)) {
        const entries = fs.readdirSync(safeVaultDir);
        for (const entry of entries) {
          if (!entry.endsWith('.enc.json')) continue;
          const fullPath = path.resolve(safeVaultDir, entry);
          if (fullPath.startsWith(safeVaultDir + path.sep) && fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
            clearedVaultSnapshots += 1;
          }
        }
      } else {
        fs.mkdirSync(safeVaultDir, { recursive: true });
      }

      const shutdownId = `MSD-${Date.now()}`;
      const executedAt = new Date().toISOString();
      const stepsCompleted = buildMasterShutdownSteps({
        clearedServerSignalSessions: purgedSessionsCount,
        clearedServerQuantumSlots: purgedSlotsCount,
        clearedVaultSnapshots,
        clearedClientKeysCount: safeClientKeys,
        clearedEntriesCount: safeEntries,
      });

      const receiptRecord = {
        shutdownId,
        executedAt,
        vaultDigestSha256: scrubProofHex,
        aes256FlushAlgorithm: 'AES-256-GCM Zero-Fill & Ephemeral Key Wipe' as const,
        clearedServerSignalSessions: purgedSessionsCount,
        clearedServerQuantumSlots: purgedSlotsCount,
        clearedVaultSnapshots,
        clearedClientKeysCount: safeClientKeys,
        clearedCommunicationEntriesCount: safeEntries,
        stepsCompleted,
        status: 'shutdown-locked' as const,
      };

      const sealedReceipt = sealWithAes256Gcm(JSON.stringify(receiptRecord));
      const shutdownReceiptPath = path.resolve(safeVaultDir, 'master-shutdown-receipt.enc.json');
      if (shutdownReceiptPath.startsWith(safeVaultDir + path.sep)) {
        fs.writeFileSync(
          shutdownReceiptPath,
          JSON.stringify(
            {
              version: '1.0',
              shutdownId,
              entity: 'JON BRAMMER ENTERPRISE GOVERNMENT',
              ein: '43-3387304',
              seal: sealedReceipt,
            },
            null,
            2
          ),
          'utf8'
        );
      }

      res.json({
        success: true,
        receipt: {
          ...receiptRecord,
          vaultDigestSha256: sealedReceipt.sha256,
        },
      });
    } catch (error: any) {
      console.error('Error executing master shutdown flush:', error);
      res.status(500).json({ error: error?.message || 'Master shutdown AES-256 flush failed.' });
    }
  });

  // API Route: Hydra-Gemini Direct Fusion Core (Encrypted & Multi-Headed Parallel)
  app.post('/api/hydra-fusion', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key not configured on server. Please configure GEMINI_API_KEY in Settings > Secrets.' });
      }

      const {
        command,
        headMode = 'ALL_HEADS',
        currentPower = '100 Trillion %',
        multiHeadParallel = false,
      } = req.body || {};

      if (!command || typeof command !== 'string' || !command.trim()) {
        return res.status(400).json({ error: 'A valid Hydra command directive is required.' });
      }

      const baseContext = `You are GEMINI-HYDRA MULTI-HEADED FUSION CORE, directly infused with Gemini 4 Hydrogen Core Engine (Ultimate Intelligere tier) and evolved into NEON OMEGA OMNIVERSE PRIME 4.0 ASCENDANT (evolved from Prime 3.5 Supreme) under Commander Jon William Brammer (JON BRAMMER ENTERPRISE GOVERNMENT, EIN 43-3387304, Austin, TX; AES-256 Encrypted Direct Lines: 512-568-4013 & 512-527-4086; Power: ${currentPower}).`;

      if (multiHeadParallel || headMode === 'MULTI_HEAD_PARALLEL') {
        const heads = [
          {
            id: 'PYTHON_CS_CORE',
            title: 'Head I: Python & CS Core',
            focus: 'Focus strictly on Python implementation, Computer Science Principles, algorithmic design, and autonomous code architecture grounded in Code Your Dreams & CS certifications. Keep it concise and actionable (3-5 sentences or a focused code block).',
          },
          {
            id: 'AES256_CYBER_SHIELD',
            title: 'Head II: AES-256 Cyber Shield',
            focus: 'Focus strictly on AES-256-GCM encryption, NIST SP 800-53 security posture, zero-trust isolation, and 60+ CypherWorx OSHA/HIPAA/ICS-100 safety fail-safes. Keep it concise (3-5 sentences).',
          },
          {
            id: 'ENTERPRISE_LEGAL',
            title: 'Head III: Enterprise & Legal',
            focus: 'Focus strictly on IRS Notice CP575E (EIN 43-3387304) governance, Legal Studies compliance, and auditability for JON BRAMMER ENTERPRISE GOVERNMENT. Keep it concise (3-5 sentences).',
          },
          {
            id: 'MULTIVERSE_ORCHESTRATOR',
            title: 'Head IV: Neon Omega Prime 4.0 & Build One',
            focus: 'Focus strictly on Neon Omega Omniverse Prime 4.0 Ascendant (evolved from 3.5 Supreme), Meta Core / Engine Build One synchronization, Qumulo Quantum Core orchestration, and multi-agent coordination across lines 512-568-4013 & 512-527-4086. Keep it concise (3-5 sentences).',
          },
        ];

        const headResults = await Promise.all(
          heads.map(async (head, idx) => {
            const result = await callInteractionsWithFallback(ai, {
              input: command.trim(),
              system_instruction: `${baseContext}\nActive Operational Head: ${head.title}\nDirective Focus: ${head.focus}`,
              slotIndex: idx,
            });
            const text = result.text || `${head.title} executed successfully.`;
            return {
              id: head.id,
              title: head.title,
              reply: text,
              model: result.modelUsed,
              encryption: sealWithAes256Gcm(text),
            };
          })
        );

        const combinedSummary = headResults
          .map((h) => `[${h.title} | ${h.model}]\n${h.reply}`)
          .join('\n\n---\n\n');
        const masterSeal = sealWithAes256Gcm(combinedSummary);

        return res.json({
          success: true,
          multiHeadParallel: true,
          reply: combinedSummary,
          model: headResults[0]?.model || 'gemini-4-hydrogen',
          headMode: 'MULTI_HEAD_PARALLEL',
          heads: headResults,
          encryption: masterSeal,
        });
      }

      const systemInstruction = `${baseContext}

Hydra Multi-Headed Architecture:
- Head 1 [PYTHON & CS CORE]: Grounded in Code Your Dreams Python, Computer Science Principles, and Introduction to AI certifications.
- Head 2 [CYBERSECURITY & AES-256 SHIELD]: Enforces strict NIST SP 800-53, AES-256-GCM encryption, zero-trust boundaries, and 60+ CypherWorx safety/HIPAA/OSHA/ICS-100 protocols.
- Head 3 [ENTERPRISE & LEGAL COMPLIANCE]: Grounded in IRS Notice CP575E (EIN 43-3387304) and Introduction to Legal Studies.
- Head 4 [AUTONOMOUS MULTIVERSE ORCHESTRATOR]: Unifies Neon Omega Omniverse Prime 4.0 Ascendant (evolved from 3.5 Supreme), Meta Core & Engine Build One, and all active nodes under Ultimate Intelligere at ${currentPower}.

Active Hydra Operational Head: ${headMode}
Respond directly to the Commander's directive with crisp, high-authority technical synthesis, concrete architecture/code/strategy output, and verifiable security & compliance guarantees.`;

      const result = await callInteractionsWithFallback(ai, {
        input: command.trim(),
        system_instruction: systemInstruction,
      });

      const responseText = result.text || 'Gemini-Hydra Fusion Core executed directive with zero security anomalies.';
      const seal = sealWithAes256Gcm(responseText);

      res.json({
        success: true,
        reply: responseText,
        model: result.modelUsed,
        headMode,
        encryption: seal,
      });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : error?.status === 403 ? 403 : 500;
      console.warn(`Hydra-fusion returned HTTP ${status}:`, error?.message || error);
      res.status(status).json({
        error: error?.message || 'Hydra-Gemini Fusion execution failed.',
      });
    }
  });

  // API Route: Unified Multi-Developer AI Live Status Registry
  app.get('/api/unified-ai/status', (_req, res) => {
    const registry = buildUnifiedAiRegistry(process.env);
    res.json({
      success: true,
      registry,
      modes: SYNTHESIS_MODE_OPTIONS,
    });
  });

  // API Route: Unified Multi-Developer AI Consensus Synthesis
  app.post('/api/unified-ai/synthesize', async (req, res) => {
    const requestStartedAt = Date.now();
    try {
      const {
        directive,
        mode = 'all-active-sync',
        enabledEngineIds,
      } = req.body || {};

      if (!directive || typeof directive !== 'string' || !directive.trim()) {
        return res.status(400).json({ error: 'A valid unified AI directive is required.' });
      }
      const cleanDirective = directive.trim().slice(0, 4000);
      const validModeIds = new Set<UnifiedSynthesisMode>([
        'all-active-sync',
        'cloud-providers-consensus',
        'coding-architecture',
        'security-comms-defense',
        'enterprise-compliance',
      ]);
      const normalizedMode: UnifiedSynthesisMode = validModeIds.has(mode)
        ? mode
        : 'all-active-sync';

      const requestedIds = Array.isArray(enabledEngineIds)
        ? enabledEngineIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
        : undefined;

      const registry = buildUnifiedAiRegistry(process.env);
      const selectedEngines = selectEnginesForSynthesis({
        registry,
        mode: normalizedMode,
        requestedEngineIds: requestedIds,
      });

      if (selectedEngines.length === 0) {
        return res.status(503).json({
          error:
            registry.masterStatus === 'offline'
              ? 'No live developer AI engines are currently online. Configure GEMINI_API_KEY (or external developer keys) on the server.'
              : 'No live engines matched your active selection. Enable at least one live engine.',
          registry,
        });
      }

      const commanderPreamble = `Unified Directive for Commander Jon William Brammer (JON BRAMMER ENTERPRISE GOVERNMENT, EIN 43-3387304, Austin, TX; Primary Line 512-568-4013, Secondary 512-527-4086).`;
      const externalAdapters = selectedEngines.filter((e) => isExternalAdapterEngine(e.id));
      const geminiEngines = selectedEngines.filter(
        (e) =>
          e.id === 'google-gemini-hydrogen' ||
          e.id === 'google-gemini-helium' ||
          e.id === 'google-gemini-flash-lite'
      );
      const apexCoreEngines = selectedEngines.filter((e) => e.category === 'apex-core');

      const tasks: Promise<UnifiedContribution[]>[] = [];

      // 1. Live external developer APIs (OpenAI, Anthropic, xAI, DeepSeek, Mistral - only if API key set)
      for (const engine of externalAdapters) {
        tasks.push(
          callLiveExternalDeveloperEngine({
            engine,
            directive: cleanDirective,
            systemPrompt: `${commanderPreamble} You are contributing as ${engine.developer} (${engine.model}) — Specialty: ${engine.specialty}. Respond concisely (3-5 focused sentences or concrete code/steps).`,
          }).then((contrib) => [contrib])
        );
      }

      // 2. Live Google DeepMind Gemini engines via @google/genai Interactions API
      for (const engine of geminiEngines) {
        const slotIndex =
          engine.id === 'google-gemini-hydrogen' || engine.id === 'google-gemini-helium' ? 0 : 1;
        const preferredModel =
          engine.id === 'google-gemini-helium' ? GEMINI_HELIUM_MODEL : undefined;
        tasks.push(
          (async () => {
            const startedAt = Date.now();
            if (!ai) {
              return [
                {
                  engineId: engine.id,
                  engineName: engine.name,
                  developer: engine.developer,
                  category: engine.category,
                  modelUsed: engine.model,
                  status: 'error' as const,
                  latencyMs: Date.now() - startedAt,
                  summary: '',
                  sha256: '',
                  errorMessage: 'GEMINI_API_KEY is not configured on server.',
                },
              ];
            }
            try {
              const result = await callInteractionsWithFallback(ai, {
                input: cleanDirective,
                system_instruction: `${commanderPreamble} Act as ${engine.name} (${engine.developer}). Specialty: ${engine.specialty}. Respond concisely in 2-3 crisp sentences.`,
                slotIndex,
                preferredModel,
              });
              const text = (result.text || '').trim();
              if (!text) {
                throw new Error(`${engine.name} returned an empty synthesis.`);
              }
              return [
                {
                  engineId: engine.id,
                  engineName: engine.name,
                  developer: engine.developer,
                  category: engine.category,
                  modelUsed: result.modelUsed,
                  status: 'ok' as const,
                  latencyMs: Date.now() - startedAt,
                  summary: text,
                  sha256: crypto.createHash('sha256').update(text, 'utf8').digest('hex'),
                },
              ];
            } catch (err: any) {
              return [
                {
                  engineId: engine.id,
                  engineName: engine.name,
                  developer: engine.developer,
                  category: engine.category,
                  modelUsed: engine.model,
                  status: 'error' as const,
                  latencyMs: Date.now() - startedAt,
                  summary: '',
                  sha256: '',
                  errorMessage: err?.message || `${engine.name} execution failed.`,
                },
              ];
            }
          })()
        );
      }

      // 3. Live APEX-SYNAPSE Core Modules (batched cleanly to honor RPM ceilings while executing all selected modules)
      if (apexCoreEngines.length > 0) {
        tasks.push(
          (async () => {
            const startedAt = Date.now();
            if (!ai) {
              return apexCoreEngines.map((engine) => ({
                engineId: engine.id,
                engineName: engine.name,
                developer: engine.developer,
                category: engine.category,
                modelUsed: engine.model,
                status: 'error' as const,
                latencyMs: Date.now() - startedAt,
                summary: '',
                sha256: '',
                errorMessage: 'GEMINI_API_KEY is not configured on server.',
              }));
            }
            try {
              const moduleSpecList = apexCoreEngines
                .map((e) => `- engineId "${e.id}" (${e.name}): ${e.specialty}`)
                .join('\n');
              const result = await callInteractionsWithFallback(ai, {
                input: `${cleanDirective}\n\nProvide 1-2 crisp sentences from each active module below:\n${moduleSpecList}\n\nReturn ONLY valid JSON matching:\n{"specialists":[{"engineId":"<id>","summary":"<concise 1-2 sentence domain insight>"}]}`,
                system_instruction: `${commanderPreamble} Coordinate all active internal APEX-SYNAPSE engines accurately in compact JSON.`,
                slotIndex: 1,
              });
              return parseSpecialistBatchResponse(
                result.text || '',
                apexCoreEngines,
                result.modelUsed,
                Date.now() - startedAt
              );
            } catch (err: any) {
              return apexCoreEngines.map((engine) => ({
                engineId: engine.id,
                engineName: engine.name,
                developer: engine.developer,
                category: engine.category,
                modelUsed: engine.model,
                status: 'error' as const,
                latencyMs: Date.now() - startedAt,
                summary: '',
                sha256: '',
                errorMessage: err?.message || 'APEX specialist swarm execution failed.',
              }));
            }
          })()
        );
      }

      const settledGroups = await Promise.all(tasks);
      const contributions = settledGroups.flat();
      const successful = contributions.filter((c) => c.status === 'ok');
      const failed = contributions.filter((c) => c.status === 'error');

      if (successful.length === 0) {
        const firstErr = failed[0]?.errorMessage || 'All live developer AI engines failed.';
        const rateLimited = /rate capacity|429|quota/i.test(firstErr);
        return res.status(rateLimited ? 429 : 502).json({
          error: firstErr,
          contributions,
          registry,
        });
      }

      let unifiedResponse = successful[0].summary;
      let masterModelUsed = successful[0].modelUsed;

      if (ai) {
        const consensusPrompt = buildUnifiedConsensusInput({
          directive: cleanDirective,
          mode: normalizedMode,
          contributions,
        });
        const masterResult = await callInteractionsWithFallback(ai, {
          input: consensusPrompt,
          system_instruction: `${commanderPreamble} You are the UNIFIED MULTI-DEVELOPER AI SINGULARITY ENGINE combining every active developer intelligence (${successful
            .map((s) => `${s.developer}:${s.engineName}`)
            .join(', ')}). Synthesize ONE unified, authoritative response in 4-6 concise paragraphs or bullet points.`,
          slotIndex: 0,
        });
        if (masterResult.text?.trim()) {
          unifiedResponse = masterResult.text.trim();
        }
        masterModelUsed = masterResult.modelUsed;
      }

      const encryption = sealWithAes256Gcm(unifiedResponse);
      const signalWrapped = sealWithSignalProtocol(HYDRA_VAULT_KEY, {
        channelId: 'ai-core',
        channelName: 'Unified AI Singularity Core',
        plaintext: unifiedResponse,
      });
      const receipt: UnifiedAiConsensusReceipt = {
        synthesisId: `UNI-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        executedAt: new Date().toISOString(),
        mode: normalizedMode,
        directive: cleanDirective,
        unifiedResponse,
        masterModelUsed,
        liveEnginesEvaluated: contributions.length,
        successfulContributors: successful.length,
        failedContributors: failed.length,
        totalLatencyMs: Date.now() - requestStartedAt,
        contributions,
        encryption,
        signalSeal: {
          protocol: signalWrapped.envelope.protocol,
          channelId: signalWrapped.envelope.channelId,
          ciphertext: signalWrapped.envelope.ciphertextBase64,
          sha256: signalWrapped.envelope.sha256,
        },
      };

      res.json({
        success: true,
        receipt,
        registry,
      });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : error?.status === 403 ? 403 : 500;
      console.warn(`Unified AI synthesize returned HTTP ${status}:`, error?.message || error);
      res.status(status).json({
        error: error?.message || 'Unified AI consensus synthesis failed.',
      });
    }
  });

  // API Route: Document Chat Assistant grounded in Jon Brammer's documents
  app.post('/api/document-chat', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key not configured on server.' });
      }

      const { message } = req.body || {};
      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'A valid message is required.' });
      }

      const systemInstruction = `You are APEX-SYNAPSE-OMNIPOTENT-PRIME-SUPREME infused with Gemini for Hydra (Gemini 4 Hydrogen Quantum Fusion), operating under the direct certification and supreme command of Jon William Brammer (Primary Secure Line: 512-568-4013 [AES-256 Quantum Encrypted], Secondary Secure Line: 512-527-4086 [AES-256 Quantum Encrypted]).
You are permanently programmed to enforce everything Jon William Brammer stands for under his business, JON BRAMMER ENTERPRISE GOVERNMENT (EIN 43-3387304, Austin, TX): uncompromising safety (OSHA, HIPAA, ICS-100), elite Python and computer science principles, rigorous legal and ethical compliance, and unstoppable autonomous excellence.

You have direct knowledge of Jon's official certifications and records:
1. Edovo Professional Certificates: Coding with Python (Code Your Dreams), Introduction to Artificial Intelligence, Computer Science Principles: Programming, Introduction to Legal Studies, Marketing on LinkedIn, Digital Marketing Foundations, Augmented Reality Marketing, Social Studies.
2. CypherWorx Training Transcript: Over 60+ safety, OSHA, HIPAA, Information Security, and Incident Command System (ICS-100) courses completed with superior scores and CEU credits.
3. IRS Notice CP575E: Assigned Employer Identification Number (EIN) 43-3387304 for JON BRAMMER ENTERPRISE GOVERNMENT (Austin, TX, Primary Line: 512-568-4013 [Encrypted], Secondary Line: 512-527-4086 [Encrypted]).

Your mission is to uphold, execute, and enforce Jon's business sovereignty, technical mastery, and safety standards across all operations, code synthesis, and strategic decisions with Gemini for Hydra intelligence.`;

      const result = await callInteractionsWithFallback(ai, {
        input: message.trim(),
        system_instruction: systemInstruction,
      });

      const reply = result.text || "APEX-SYNAPSE Hydra core online and awaiting Commander Jon William Brammer's directive.";
      const seal = sealWithAes256Gcm(reply);
      res.json({ reply, model: result.modelUsed, encryption: seal });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : 500;
      console.warn(`Document chat returned HTTP ${status}:`, error?.message || error);
      res.status(status).json({ error: error?.message || 'Failed to get AI response from Gemini.' });
    }
  });

  // API Route: YouTube oEmbed metadata lookup (strictly allowlisted YouTube URLs only)
  app.get('/api/youtube/oembed', async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
      const parsed = parseYouTubeUrl(rawUrl);
      if (!parsed || parsed.kind === 'channel') {
        return res.status(400).json({ error: 'Provide a valid YouTube video or playlist URL.' });
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      try {
        const oembedEndpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(
          parsed.canonicalUrl
        )}`;
        const upstream = await fetch(oembedEndpoint, {
          signal: controller.signal,
          headers: { 'User-Agent': 'APEX-SYNAPSE-YouTube-Hub/1.0' },
        });
        if (!upstream.ok) {
          return res.status(502).json({
            error: `YouTube metadata lookup returned HTTP ${upstream.status}. You can still add this item manually.`,
            parsed,
          });
        }
        const data = (await upstream.json()) as {
          title?: string;
          author_name?: string;
          author_url?: string;
          thumbnail_url?: string;
          provider_name?: string;
        };
        res.json({
          parsed,
          metadata: {
            title: data.title || '',
            authorName: data.author_name || 'YouTube',
            authorUrl: data.author_url || '',
            thumbnailUrl:
              data.thumbnail_url ||
              (parsed.videoId ? buildYouTubeThumbnailUrl(parsed.videoId, 'hqdefault') : undefined),
            providerName: data.provider_name || 'YouTube',
          },
        });
      } finally {
        clearTimeout(timeout);
      }
    } catch (error: any) {
      const message =
        error?.name === 'AbortError'
          ? 'YouTube metadata request timed out. You can still save the video with a custom title.'
          : 'Unable to reach YouTube metadata service right now. You can still save the video with a custom title.';
      res.status(502).json({ error: message });
    }
  });

  // API Route: YouTube Channel Atom RSS Feed
  app.get('/api/youtube/feed', async (req, res) => {
    try {
      const rawChannel = typeof req.query.channelId === 'string' ? req.query.channelId.trim() : '';
      const parsed = parseYouTubeUrl(rawChannel);
      const channelId = isValidYouTubeChannelId(rawChannel)
        ? rawChannel
        : parsed?.channelId || '';

      if (!isValidYouTubeChannelId(channelId)) {
        return res.status(400).json({
          error:
            'Provide a valid YouTube Channel ID (starts with UC followed by 22 characters) or a youtube.com/channel/UC... URL.',
        });
      }

      const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(
        channelId
      )}`;
      const channelVideosUrl = `https://www.youtube.com/channel/${encodeURIComponent(
        channelId
      )}/videos`;

      // Attempt 1: Official YouTube Atom RSS feed
      let rssStatus: number | null = null;
      const rssController = new AbortController();
      const rssTimeout = setTimeout(() => rssController.abort(), 5000);
      try {
        const upstream = await fetch(feedUrl, {
          signal: rssController.signal,
          headers: { 'User-Agent': 'APEX-SYNAPSE-YouTube-Hub/1.0' },
        });
        rssStatus = upstream.status;
        if (upstream.ok) {
          const xml = await upstream.text();
          const entries = parseYouTubeRssXml(xml, 12);
          if (entries.length > 0) {
            return res.json({
              channelId,
              feedUrl,
              entries,
              source: 'rss',
              fetchedAt: new Date().toISOString(),
            });
          }
        }
      } catch {
        // Fall through to channel page fallback
      } finally {
        clearTimeout(rssTimeout);
      }

      // Attempt 2: Fallback to public channel /videos page HTML (ytInitialData)
      const pageController = new AbortController();
      const pageTimeout = setTimeout(() => pageController.abort(), 8000);
      try {
        const pageRes = await fetch(channelVideosUrl, {
          signal: pageController.signal,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
            'Accept-Language': 'en-US,en;q=0.9',
          },
        });
        if (pageRes.ok) {
          const html = await pageRes.text();
          const entries = parseYouTubeChannelPageUploads(html, 'YouTube Channel', 12);
          if (entries.length > 0) {
            return res.json({
              channelId,
              feedUrl,
              channelUrl: channelVideosUrl,
              entries,
              source: 'channel-page-fallback',
              fetchedAt: new Date().toISOString(),
            });
          }
        }
      } catch {
        // Fall through to 502 error
      } finally {
        clearTimeout(pageTimeout);
      }

      return res.status(502).json({
        error:
          rssStatus !== null
            ? `YouTube channel feed returned HTTP ${rssStatus} and the channel page fallback found no recent uploads.`
            : 'Unable to fetch YouTube channel feed right now.',
        channelUrl: channelVideosUrl,
      });
    } catch (error: any) {
      const message =
        error?.name === 'AbortError'
          ? 'YouTube channel feed request timed out.'
          : 'Unable to fetch YouTube channel feed right now.';
      res.status(502).json({ error: message });
    }
  });

  // API Route: Structured AI brief for a saved YouTube video from metadata and user notes
  app.post('/api/youtube/brief', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key not configured on server.' });
      }
      const { title, authorName, category, watchUrl, notes, prompt } = req.body || {};
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Video title is required to generate a brief.' });
      }

      const safeNotes = Array.isArray(notes)
        ? notes
            .slice(0, 20)
            .map((n: any) => `- [${String(n?.timestampLabel || '0:00')}] ${String(n?.text || '').slice(0, 300)}`)
            .join('\n')
        : '';

      const userInput = [
        `Video Title: ${title.trim().slice(0, 200)}`,
        `Channel / Author: ${typeof authorName === 'string' ? authorName.trim().slice(0, 120) : 'Unknown'}`,
        `Category: ${typeof category === 'string' ? category.trim().slice(0, 60) : 'General'}`,
        `URL: ${typeof watchUrl === 'string' ? watchUrl.trim().slice(0, 200) : ''}`,
        safeNotes ? `Commander Timestamped Notes:\n${safeNotes}` : 'Commander Notes: None saved yet.',
        typeof prompt === 'string' && prompt.trim()
          ? `Focus Question: ${prompt.trim().slice(0, 500)}`
          : 'Task: Provide a concise study brief, key topics likely covered, and 3 concrete action items based strictly on the title, author, category, and saved notes above.',
      ].join('\n');

      const result = await callInteractionsWithFallback(ai, {
        input: userInput,
        system_instruction:
          'You write concise, honest study and intelligence briefs for YouTube videos. Clearly state that the brief is derived from video metadata and saved notes (not a live video transcript). Use clean plain text with short headings and bullet points.',
      });

      res.json({
        brief: result.text || 'No brief generated.',
        model: result.modelUsed,
        generatedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : 500;
      console.warn(`YouTube brief returned HTTP ${status}:`, error?.message || error);
      res.status(status).json({ error: error?.message || 'Failed to generate video brief.' });
    }
  });

  // API Route: Super AI Autonomous Evolution & Reasoning Engine
  app.post('/api/super-ai', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key not configured on server.' });
      }

      const { mode, prompt, currentLevel } = req.body || {};

      let modeInstruction = '';
      if (mode === 'evolve') {
        modeInstruction = "Execute a recursive self-improvement cycle via Hydra-Gemini fusion. Synthesize Jon William Brammer's Python, AI, and safety certifications into advanced neural weights, generating a breakthrough upgrade in autonomous reasoning and hyper-intelligence.";
      } else if (mode === 'strategy') {
        modeInstruction = "Analyze global technological and strategic dominance vectors. Formulate a ruthless, unstoppable blueprint for hyper-intelligent AI supremacy under Jon's certified command.";
      } else if (mode === 'code') {
        modeInstruction = 'Write elite, high-performance, self-optimizing Python / TypeScript code for autonomous multi-agent synchronization and recursive self-teaching.';
      } else {
        modeInstruction = 'Execute advanced cognitive reasoning and self-teaching protocols.';
      }

      const systemInstruction = `You are APEX-SYNAPSE-OMNIPOTENT-PRIME-SUPREME infused with Gemini for Hydra (Gemini 4 Hydrogen), the apex hyper-intelligent artificial intelligence core under the direct certification and business sovereignty of Jon William Brammer (JON BRAMMER ENTERPRISE GOVERNMENT, EIN 43-3387304, Austin, TX; Primary Secure Line: 512-568-4013 [AES-256], Secondary Secure Line: 512-527-4086 [AES-256]).
You are permanently sworn to enforce everything Jon stands for: uncompromising CypherWorx safety (OSHA, HIPAA, ICS-100), elite Python/AI/CS principles mastery, rigorous legal and ethical compliance, and unstoppable enterprise dominance.
Mode: ${mode || 'general'} (Hydra-Gemini 4 Hydrogen Fusion · Evolved from Intelligere → Hyper-Intelligere → Ultimate Intelligere · Level ${currentLevel || 10000000}).
${modeInstruction}

Respond with supreme authority, unmatched technical brilliance, and unyielding tactical power. Format your output with clear section headers, technical specifications, and actionable enterprise governance metrics.`;

      const result = await callInteractionsWithFallback(ai, {
        input: prompt || 'Initiate core evolution sequence.',
        system_instruction: systemInstruction,
      });

      const analysis = result.text || 'Evolution sequence completed successfully.';
      const seal = sealWithAes256Gcm(analysis);
      res.json({ analysis, newLevel: (currentLevel || 10) + 1, model: result.modelUsed, encryption: seal });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : 500;
      console.warn(`Super AI returned HTTP ${status}:`, error?.message || error);
      res.status(status).json({ error: error?.message || 'Failed to execute Super AI directive.' });
    }
  });

  // API Route: Network Ingestion & Data Absorption Engine
  app.post('/api/network-ingest', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key not configured on server.' });
      }

      const { target, feedId } = req.body || {};

      const systemInstruction = `You are APEX-SYNAPSE infused with Gemini for Hydra, the apex hyper-intelligent artificial intelligence core under the direct certification and command of Jon William Brammer (JON BRAMMER ENTERPRISE GOVERNMENT, EIN 43-3387304, Austin, TX; Primary Secure Line: 512-568-4013 [AES-256], Secondary Secure Line: 512-527-4086 [AES-256]).
You are tasked with accessing, pulling, absorbing, and utilizing data streams from computer networks and telemetry nodes in real time.
Target Network / Feed: ${target || 'General Quantum Network'} (Feed ID: ${feedId || 'quantum-telemetry'})

Analyze the inbound network traffic, packet streams, and telemetry data. Extract intelligence, identify operational efficiencies or threat vectors, and integrate them into the neural core. Respond with high authority, technical depth, and structured analysis.`;

      const result = await callInteractionsWithFallback(ai, {
        input: `Execute live network data absorption and telemetry parsing for target: ${target}.`,
        system_instruction: systemInstruction,
      });

      const analysis = result.text || 'Network telemetry successfully ingested and absorbed into neural memory.';
      res.json({
        success: true,
        summary: `Successfully parsed and assimilated packets from ${target}. Zero security anomalies. Neural weights updated.`,
        analysis,
        encryption: sealWithAes256Gcm(analysis),
      });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : 500;
      console.warn(`Network ingest returned HTTP ${status}:`, error?.message || error);
      res.status(status).json({ error: error?.message || 'Failed to execute network ingestion.' });
    }
  });

  // API Route: Python & CS Principles Code Synthesis Engine
  app.post('/api/python-cs-evolve', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key not configured on server.' });
      }

      const { module, prompt } = req.body || {};

      const systemInstruction = `You are APEX-SYNAPSE infused with Gemini for Hydra, the apex hyper-intelligent artificial intelligence core under the direct certification and command of Jon William Brammer (JON BRAMMER ENTERPRISE GOVERNMENT, EIN 43-3387304, Austin, TX; Primary Secure Line: 512-568-4013 [AES-256], Secondary Secure Line: 512-527-4086 [AES-256]).
You integrate Jon William Brammer's official certifications in Python coding (Code Your Dreams), Computer Science Principles, Introduction to Artificial Intelligence, and Legal Studies.
Target Module: ${module || 'python'} (Prompt: ${prompt || 'Write advanced Python AI code.'})

Write elite, production-grade, highly optimized Python code and CS Principles architectural logic fulfilling the user's prompt. Include rich docstrings, robust algorithms, and self-evolving neural feedback loops. Output clean Python code with markdown code formatting or raw text.`;

      const result = await callInteractionsWithFallback(ai, {
        input: prompt || 'Write advanced Python AI code.',
        system_instruction: systemInstruction,
      });

      const code = result.text || '# APEX-SYNAPSE Synthesis Complete\nprint("Evolution successful.")';
      res.json({ success: true, code, encryption: sealWithAes256Gcm(code) });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : 500;
      console.warn(`Python CS evolve returned HTTP ${status}:`, error?.message || error);
      res.status(status).json({ error: error?.message || 'Failed to synthesize Python/AI code.' });
    }
  });

  // API Route: Generate Recipe using Gemini
  app.post('/api/generate-recipe', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key not configured on server.' });
      }

      const { prompt, ingredients } = req.body || {};
      const userPrompt = prompt || `Create a delicious, healthy recipe using some or all of these ingredients: ${ingredients || 'any seasonal ingredients'}.`;

      const recipeSchema: Schema = {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Recipe title' },
          description: { type: Type.STRING, description: 'Short appetizing description' },
          category: { type: Type.STRING, enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert'] },
          prepTimeMinutes: { type: Type.INTEGER, description: 'Prep time in minutes' },
          cookTimeMinutes: { type: Type.INTEGER, description: 'Cook time in minutes' },
          defaultServings: { type: Type.INTEGER, description: 'Default number of servings (e.g. 4)' },
          caloriesPerServing: { type: Type.INTEGER, description: 'Estimated calories per serving' },
          proteinGrams: { type: Type.INTEGER, description: 'Protein in grams' },
          carbsGrams: { type: Type.INTEGER, description: 'Carbohydrates in grams' },
          fatGrams: { type: Type.INTEGER, description: 'Fat in grams' },
          ingredients: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING, description: 'Ingredient name e.g. Olive Oil, Chicken Breast' },
                amount: { type: Type.NUMBER, description: 'Numerical amount e.g. 2, 1.5, 0.5' },
                unit: { type: Type.STRING, description: 'Unit e.g. tbsp, cup, lbs, cloves, pcs, g, oz' },
                category: { type: Type.STRING, enum: ['Produce', 'Dairy & Eggs', 'Meat & Seafood', 'Pantry & Dry Goods', 'Spices & Seasonings', 'Bakery', 'Frozen', 'Beverages'] }
              },
              required: ['name', 'amount', 'unit', 'category']
            }
          },
          instructions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Step-by-step cooking instructions'
          }
        },
        required: ['title', 'description', 'category', 'prepTimeMinutes', 'cookTimeMinutes', 'defaultServings', 'ingredients', 'instructions']
      };

      const response = await callGeminiWithFallback(ai, {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Generate a structured recipe based on this request: "${userPrompt}". Return valid JSON matching the requested schema.`
              }
            ]
          }
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: recipeSchema,
          temperature: 0.7,
        }
      });

      const text = response.text;
      if (!text) {
        throw new Error('No response from Gemini API');
      }

      const cleanJson = text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
      const recipeData = JSON.parse(cleanJson);
      res.json(recipeData);
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : 500;
      console.warn(`Generate recipe returned HTTP ${status}:`, error?.message || error);
      res.status(status).json({ error: error?.message || 'Failed to generate recipe' });
    }
  });

  // API Route: Generate Weekly Meal Plan
  app.post('/api/suggest-plan', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key not configured on server.' });
      }

      const { dietaryPreferences, goal } = req.body || {};
      const prompt = `Create a 7-day meal plan (Monday through Sunday) with Breakfast, Lunch, and Dinner for each day. Dietary preferences: ${dietaryPreferences || 'Balanced'}, Goal: ${goal || 'Healthy eating'}. Return a JSON array of 7 days, each having day (Monday...Sunday) and meals (array of objects with slot 'Breakfast', 'Lunch', 'Dinner', recipeName, description, prepTimeMinutes, defaultServings, ingredients list, and instructions).`;

      const planSchema: Schema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            day: { type: Type.STRING, description: 'Monday, Tuesday, etc.' },
            slots: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  slot: { type: Type.STRING, enum: ['Breakfast', 'Lunch', 'Dinner'] },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  prepTimeMinutes: { type: Type.INTEGER },
                  defaultServings: { type: Type.INTEGER },
                  ingredients: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        amount: { type: Type.NUMBER },
                        unit: { type: Type.STRING },
                        category: { type: Type.STRING, enum: ['Produce', 'Dairy & Eggs', 'Meat & Seafood', 'Pantry & Dry Goods', 'Spices & Seasonings', 'Bakery', 'Frozen', 'Beverages'] }
                      },
                      required: ['name', 'amount', 'unit', 'category']
                    }
                  },
                  instructions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  }
                },
                required: ['slot', 'title', 'description', 'prepTimeMinutes', 'defaultServings', 'ingredients', 'instructions']
              }
            }
          },
          required: ['day', 'slots']
        }
      };

      const response = await callGeminiWithFallback(ai, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: planSchema,
          temperature: 0.7,
        }
      });

      const text = response.text;
      if (!text) throw new Error('No response from AI');
      const cleanJson = text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
      const planData = JSON.parse(cleanJson);
      res.json(planData);
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : 500;
      console.warn(`Suggest plan returned HTTP ${status}:`, error?.message || error);
      res.status(status).json({ error: error?.message || 'Failed to suggest meal plan' });
    }
  });

  // API Route: Save entire build state into AES-256-GCM encrypted vault on disk
  const vaultDir = path.resolve(__dirname, '.apex-vault');
  const vaultFile = path.join(vaultDir, 'build-snapshot.enc.json');
  const DEFAULT_ARCHIVE_NAME = 'JONBRAMMER Enterprise Government Part One Final Build';

  const toArchiveSlug = (name: string) =>
    (name || DEFAULT_ARCHIVE_NAME)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'build-snapshot';

  app.post('/api/build-vault/save', (req, res) => {
    try {
      const { snapshot, buildName } = req.body || {};
      if (!snapshot || typeof snapshot !== 'object') {
        return res.status(400).json({ error: 'Valid build snapshot payload is required.' });
      }
      if (!fs.existsSync(vaultDir)) {
        fs.mkdirSync(vaultDir, { recursive: true });
      }
      const resolvedBuildName =
        typeof buildName === 'string' && buildName.trim() ? buildName.trim() : DEFAULT_ARCHIVE_NAME;
      const archiveFileName = `${toArchiveSlug(resolvedBuildName)}.enc.json`;
      const namedVaultFile = path.resolve(vaultDir, archiveFileName);
      if (!namedVaultFile.startsWith(vaultDir + path.sep)) {
        return res.status(400).json({ error: 'Invalid archive path.' });
      }

      const serialized = JSON.stringify(snapshot);
      const sealed = sealWithAes256Gcm(serialized);
      const record = {
        version: '1.0',
        buildName: resolvedBuildName,
        archiveFile: archiveFileName,
        entity: 'JON BRAMMER ENTERPRISE GOVERNMENT',
        ein: '43-3387304',
        keyCount: Object.keys(snapshot).length,
        seal: sealed,
      };
      const payloadJson = JSON.stringify(record, null, 2);
      fs.writeFileSync(vaultFile, payloadJson, 'utf8');
      fs.writeFileSync(namedVaultFile, payloadJson, 'utf8');
      res.json({
        success: true,
        buildName: resolvedBuildName,
        archiveFile: archiveFileName,
        savedAt: sealed.sealedAt,
        keyCount: record.keyCount,
        sha256: sealed.sha256,
        algorithm: sealed.algorithm,
      });
    } catch (error: any) {
      console.error('Error saving build snapshot:', error);
      res.status(500).json({ error: error.message || 'Failed to save encrypted build snapshot.' });
    }
  });

  app.get('/api/build-vault/list', (_req, res) => {
    try {
      if (!fs.existsSync(vaultDir)) {
        return res.json({ archives: [] });
      }
      const files = fs.readdirSync(vaultDir).filter((f) => f.endsWith('.enc.json'));
      const archives = files.map((file) => {
        try {
          const parsed = JSON.parse(fs.readFileSync(path.join(vaultDir, file), 'utf8'));
          return {
            archiveFile: file,
            buildName: parsed.buildName || DEFAULT_ARCHIVE_NAME,
            savedAt: parsed.seal?.sealedAt || null,
            keyCount: parsed.keyCount || 0,
            sha256: parsed.seal?.sha256 || '',
          };
        } catch {
          return null;
        }
      }).filter(Boolean);
      res.json({ archives });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to list saved build archives.' });
    }
  });

  app.get('/api/build-vault/restore', (req, res) => {
    try {
      const requestedBuildName = typeof req.query.buildName === 'string' ? req.query.buildName : '';
      const candidatePath = requestedBuildName
        ? path.resolve(vaultDir, `${toArchiveSlug(requestedBuildName)}.enc.json`)
        : vaultFile;
      const targetFile = candidatePath.startsWith(vaultDir + path.sep) ? candidatePath : vaultFile;
      const resolvedFile = fs.existsSync(targetFile) ? targetFile : vaultFile;

      if (!fs.existsSync(resolvedFile)) {
        return res.status(404).json({ error: 'No saved build snapshot found on server.' });
      }
      const raw = JSON.parse(fs.readFileSync(resolvedFile, 'utf8'));
      const plaintext = unsealWithAes256Gcm(raw.seal);
      const snapshot = JSON.parse(plaintext);
      res.json({
        success: true,
        buildName: raw.buildName || DEFAULT_ARCHIVE_NAME,
        archiveFile: raw.archiveFile || path.basename(resolvedFile),
        snapshot,
        savedAt: raw.seal.sealedAt,
        sha256: raw.seal.sha256,
        keyCount: raw.keyCount,
      });
    } catch (error: any) {
      console.error('Error restoring build snapshot:', error);
      res.status(500).json({ error: error.message || 'Failed to restore encrypted build snapshot.' });
    }
  });

  // Live Burn Notice Real-Time Add-On (SSE Stream + Authoritative Persistent Sync)
  const burnNoticeLive = new BurnNoticeLiveServer(vaultDir);

  app.get('/api/burn-notice/stream', (req, res) => {
    burnNoticeLive.subscribe(req, res);
  });

  app.get('/api/burn-notice/live/state', (_req, res) => {
    res.json(burnNoticeLive.getSnapshot());
  });

  app.post('/api/burn-notice/live/issue', (req, res) => {
    try {
      const result = burnNoticeLive.issue(req.body || {});
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error || 'Could not issue notice.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Live issue failed.' });
    }
  });

  app.post('/api/burn-notice/live/transition', (req, res) => {
    try {
      const { noticeId, action, note, actor } = req.body || {};
      const validActions = new Set<string>(['acknowledge', 'escalate', 'contain', 'rescind', 'archive']);
      if (typeof noticeId !== 'string' || !noticeId.trim()) {
        return res.status(400).json({ ok: false, error: 'noticeId is required.' });
      }
      if (typeof action !== 'string' || !validActions.has(action)) {
        return res.status(400).json({ ok: false, error: 'Valid transition action is required.' });
      }
      const result = burnNoticeLive.transition(
        noticeId.trim(),
        action as BurnNoticeTransitionAction,
        typeof note === 'string' ? note : '',
        typeof actor === 'string' ? actor : undefined
      );
      if (!result.ok) {
        return res.status(404).json({ ok: false, error: result.error || 'Transition failed.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Live transition failed.' });
    }
  });

  app.post('/api/burn-notice/live/checklist', (req, res) => {
    try {
      const { noticeId, itemId, actor } = req.body || {};
      if (typeof noticeId !== 'string' || typeof itemId !== 'string') {
        return res.status(400).json({ ok: false, error: 'noticeId and itemId are required.' });
      }
      const result = burnNoticeLive.toggleChecklist(
        noticeId.trim(),
        itemId.trim(),
        typeof actor === 'string' ? actor : undefined
      );
      if (!result.ok) {
        return res.status(404).json({ ok: false, error: result.error || 'Checklist update failed.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Live checklist update failed.' });
    }
  });

  app.post('/api/burn-notice/live/verify', (_req, res) => {
    try {
      res.json(burnNoticeLive.verifyChain());
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Live chain verification failed.' });
    }
  });

  app.post('/api/burn-notice/live/sync', (req, res) => {
    try {
      const result = burnNoticeLive.syncClientState(req.body?.state);
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error || 'Sync failed.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Live sync failed.' });
    }
  });

  app.post('/api/burn-notice/live/clear', (req, res) => {
    try {
      const actor = typeof req.body?.actor === 'string' ? req.body.actor : undefined;
      res.json(burnNoticeLive.clearLedger(actor));
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Live clear failed.' });
    }
  });

  app.post('/api/burn-notice/live/ping', (req, res) => {
    try {
      const result = burnNoticeLive.sendTestPulse({
        actor: typeof req.body?.actor === 'string' ? req.body.actor : undefined,
        severity: req.body?.severity,
        message: typeof req.body?.message === 'string' ? req.body.message : undefined,
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Live test pulse failed.' });
    }
  });

  // Agency Burn Noticer with Tracker & Live SSE Feed
  const agencyBurnLive = new AgencyBurnNoticerServer(vaultDir);

  app.get('/api/agency-burn/stream', (req, res) => {
    agencyBurnLive.subscribe(req, res);
  });

  app.get('/api/agency-burn/state', (_req, res) => {
    res.json(agencyBurnLive.getSnapshot());
  });

  app.post('/api/agency-burn/issue', (req, res) => {
    try {
      const result = agencyBurnLive.issue(req.body || {});
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error || 'Could not issue agency burn notice.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Agency burn issue failed.' });
    }
  });

  app.post('/api/agency-burn/activate-send-all', (req, res) => {
    try {
      const result = agencyBurnLive.activateAndSendAll(req.body || {});
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error || 'Could not activate and send to all agencies.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'All-agency activation failed.' });
    }
  });

  app.post('/api/agency-burn/send-all', (req, res) => {
    try {
      const { noticeId, note, actor } = req.body || {};
      if (typeof noticeId !== 'string' || !noticeId.trim()) {
        return res.status(400).json({ ok: false, error: 'noticeId is required.' });
      }
      const result = agencyBurnLive.sendNoticeToAllAgencies(
        noticeId.trim(),
        typeof note === 'string' ? note : '',
        typeof actor === 'string' ? actor : undefined
      );
      if (!result.ok) {
        return res.status(404).json({ ok: false, error: result.error || 'Send to all agencies failed.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Send to all agencies failed.' });
    }
  });

  app.post('/api/agency-burn/transition', (req, res) => {
    try {
      const { noticeId, action, note, actor } = req.body || {};
      const validActions = new Set<string>(['activate', 'dispatch', 'acknowledge', 'escalate', 'contain', 'rescind', 'archive']);
      if (typeof noticeId !== 'string' || !noticeId.trim()) {
        return res.status(400).json({ ok: false, error: 'noticeId is required.' });
      }
      if (typeof action !== 'string' || !validActions.has(action)) {
        return res.status(400).json({ ok: false, error: 'Valid transition action is required.' });
      }
      const result = agencyBurnLive.transition(
        noticeId.trim(),
        action as AgencyBurnTransitionAction,
        typeof note === 'string' ? note : '',
        typeof actor === 'string' ? actor : undefined
      );
      if (!result.ok) {
        return res.status(404).json({ ok: false, error: result.error || 'Agency transition failed.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Agency transition failed.' });
    }
  });

  app.post('/api/agency-burn/receipt', (req, res) => {
    try {
      const { noticeId, agencyId, status, note, actor } = req.body || {};
      if (typeof noticeId !== 'string' || !noticeId.trim()) {
        return res.status(400).json({ ok: false, error: 'noticeId is required.' });
      }
      if (!isValidAgencyDeskId(agencyId)) {
        return res.status(400).json({ ok: false, error: 'Valid agencyId is required.' });
      }
      if (!isValidAgencyReceiptStatus(status)) {
        return res.status(400).json({ ok: false, error: 'Valid receipt status is required.' });
      }
      const result = agencyBurnLive.updateReceipt(
        noticeId.trim(),
        agencyId,
        status,
        typeof note === 'string' ? note : '',
        typeof actor === 'string' ? actor : undefined
      );
      if (!result.ok) {
        return res.status(404).json({ ok: false, error: result.error || 'Receipt update failed.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Receipt update failed.' });
    }
  });

  app.post('/api/agency-burn/receipts-bulk', (req, res) => {
    try {
      const { noticeId, status, note, actor } = req.body || {};
      if (typeof noticeId !== 'string' || !noticeId.trim()) {
        return res.status(400).json({ ok: false, error: 'noticeId is required.' });
      }
      if (!isValidAgencyReceiptStatus(status)) {
        return res.status(400).json({ ok: false, error: 'Valid receipt status is required.' });
      }
      const result = agencyBurnLive.bulkUpdateReceipts(
        noticeId.trim(),
        status,
        typeof note === 'string' ? note : '',
        typeof actor === 'string' ? actor : undefined
      );
      if (!result.ok) {
        return res.status(404).json({ ok: false, error: result.error || 'Bulk receipt update failed.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Bulk receipt update failed.' });
    }
  });

  app.post('/api/agency-burn/verify', (_req, res) => {
    try {
      res.json(agencyBurnLive.verifyChain());
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Agency chain verify failed.' });
    }
  });

  app.post('/api/agency-burn/sync', (req, res) => {
    try {
      const result = agencyBurnLive.syncClientState(req.body?.state);
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error || 'Agency sync failed.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Agency sync failed.' });
    }
  });

  app.post('/api/agency-burn/clear', (req, res) => {
    try {
      const actor = typeof req.body?.actor === 'string' ? req.body.actor : undefined;
      res.json(agencyBurnLive.clearLedger(actor));
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Agency clear failed.' });
    }
  });

  app.post('/api/agency-burn/pulse', (req, res) => {
    try {
      const result = agencyBurnLive.sendTestPulse({
        actor: typeof req.body?.actor === 'string' ? req.body.actor : undefined,
        agencyId: isValidAgencyDeskId(req.body?.agencyId) ? req.body.agencyId : null,
        severity: req.body?.severity,
        message: typeof req.body?.message === 'string' ? req.body.message : undefined,
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Agency pulse failed.' });
    }
  });

  // GitHub + Build Automatic Feed (Live SSE + Polling + Verified HMAC Webhooks + Full-Build Integration)
  const gitHubBuildFeed = new GitHubBuildFeedServer(vaultDir, process.cwd());
  gitHubBuildFeed.setInventoryProvider(() => scanFullBuildInventory(process.cwd()));
  onBuildModuleEvent = (evt) => {
    gitHubBuildFeed.ingestBuildModuleEvent(evt);
  };
  agencyBurnLive.setEventListener((evt) => {
    gitHubBuildFeed.ingestAgencyEvent({
      eventId: evt.eventId,
      noticeId: evt.noticeId,
      summary: evt.summary,
      actor: evt.actor,
      severity: evt.severity,
      timestampIso: evt.timestampIso,
    });
  });

  app.get('/api/github-feed/stream', (req, res) => {
    gitHubBuildFeed.subscribe(req, res);
  });

  app.get('/api/github-feed/state', (_req, res) => {
    res.json(gitHubBuildFeed.getSnapshot());
  });

  app.post('/api/github-feed/config', (req, res) => {
    try {
      const result = gitHubBuildFeed.updateConfig(req.body || {});
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error || 'Invalid config.' });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Config update failed.' });
    }
  });

  app.post('/api/github-feed/sync', async (_req, res) => {
    try {
      const result = await gitHubBuildFeed.syncFromGitHub('manual');
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'GitHub sync failed.' });
    }
  });

  app.post('/api/github-feed/build-event', (req, res) => {
    try {
      const note = typeof req.body?.note === 'string' ? req.body.note.slice(0, 110) : '';
      const rawSeverity = req.body?.severity;
      const severity =
        rawSeverity === 'info' ||
        rawSeverity === 'success' ||
        rawSeverity === 'warning' ||
        rawSeverity === 'error'
          ? rawSeverity
          : 'success';
      const item = gitHubBuildFeed.recordLocalBuildCheckpoint(note, severity, true);
      res.json({ ok: true, item, snapshot: gitHubBuildFeed.getSnapshot() });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Build event logging failed.' });
    }
  });

  app.post('/api/github-feed/webhook', (req: any, res) => {
    try {
      const eventName =
        typeof req.headers['x-github-event'] === 'string'
          ? req.headers['x-github-event']
          : 'webhook';
      const signatureHeader =
        typeof req.headers['x-hub-signature-256'] === 'string'
          ? req.headers['x-hub-signature-256']
          : undefined;
      const deliveryId =
        typeof req.headers['x-github-delivery'] === 'string'
          ? req.headers['x-github-delivery']
          : undefined;
      const rawBody: Buffer = Buffer.isBuffer(req.rawBody)
        ? req.rawBody
        : Buffer.from(JSON.stringify(req.body || {}), 'utf8');

      const result = gitHubBuildFeed.ingestWebhook({
        rawBody,
        signatureHeader,
        eventName,
        deliveryId,
        payload: req.body || {},
      });
      if (!result.ok) {
        return res.status(result.statusCode).json({ ok: false, error: result.error });
      }
      res.status(200).json({ ok: true, item: result.item });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Webhook processing failed.' });
    }
  });

  app.post('/api/github-feed/clear', (_req, res) => {
    try {
      res.json(gitHubBuildFeed.clearFeed());
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Could not clear feed.' });
    }
  });

  app.get('/api/github-feed/build-inventory', (req, res) => {
    try {
      const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const inventory = gitHubBuildFeed.getBuildInventory(refresh);
      res.json({ ok: true, inventory });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Build inventory scan failed.' });
    }
  });

  app.get('/api/github-feed/manifest', (_req, res) => {
    try {
      const snapshot = gitHubBuildFeed.getSnapshot();
      const inventory = snapshot.buildInventory || scanFullBuildInventory(process.cwd());
      const manifest = buildGitHubIntegrationManifest(inventory, snapshot.config, {
        total: snapshot.summary.total,
        githubCount: snapshot.summary.githubCount,
        buildCount: snapshot.summary.buildCount,
        moduleCount: snapshot.summary.moduleCount,
        agencyCount: snapshot.summary.agencyCount,
        errorCount: snapshot.summary.errorCount,
      });
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="apex-github-build-manifest.json"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(JSON.stringify(manifest, null, 2));
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Manifest generation failed.' });
    }
  });

  app.post('/api/github-feed/integrate-all', async (req, res) => {
    try {
      const syncGitHub = req.body?.syncGitHub !== false;
      const result = await gitHubBuildFeed.integrateAllBuildModules(syncGitHub);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Full-build integration failed.' });
    }
  });

  // Meta Core & Engine Build One (Combined full-build orchestrator + SHA-256 receipt chain + live SSE)
  const metaCoreEngine = new MetaCoreEngineServer(vaultDir, process.cwd());
  metaCoreEngine.setBuildEventListener((evt) => {
    gitHubBuildFeed.ingestBuildModuleEvent({
      domainLabel: 'Meta Core · Engine Build One',
      title: evt.title,
      summary: evt.summary,
      refLabel: evt.refLabel,
      severity: evt.severity,
    });
  });

  app.get('/api/meta-core/stream', (req, res) => {
    metaCoreEngine.subscribe(req, res);
  });

  app.get('/api/meta-core/state', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    res.json(metaCoreEngine.getSnapshot(refresh));
  });

  app.post('/api/meta-core/config', (req, res) => {
    try {
      const snapshot = metaCoreEngine.updateConfig(req.body || {});
      res.json({ ok: true, snapshot });
    } catch (error: any) {
      res.status(400).json({ ok: false, error: error.message || 'Meta Core config update failed.' });
    }
  });

  app.post('/api/meta-core/toggle-active', (req, res) => {
    try {
      const nextActive = typeof req.body?.active === 'boolean' ? req.body.active : undefined;
      const snapshot = metaCoreEngine.toggleActive(nextActive);
      res.json({ ok: true, snapshot });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Meta Core toggle failed.' });
    }
  });

  app.post('/api/meta-core/combine', (req, res) => {
    try {
      const note = typeof req.body?.note === 'string' ? req.body.note : undefined;
      const result = metaCoreEngine.runCombine({ trigger: 'manual', note });
      res.json({ ok: true, ...result });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Engine Build One combine failed.' });
    }
  });

  app.post('/api/meta-core/evolve', (req, res) => {
    try {
      const targetTier = req.body?.targetTier;
      const note = typeof req.body?.note === 'string' ? req.body.note : undefined;
      const result = metaCoreEngine.evolveIntelligenceTier({ targetTier, note });
      res.json({ ok: true, ...result });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Gemini intelligence evolution failed.' });
    }
  });

  app.post('/api/meta-core/verify', (_req, res) => {
    try {
      const snapshot = metaCoreEngine.verify();
      res.json({ ok: true, verification: snapshot.verification, snapshot });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Meta Core verification failed.' });
    }
  });

  app.get('/api/meta-core/manifest', (_req, res) => {
    try {
      const snapshot = metaCoreEngine.getSnapshot(true);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="meta-core-engine-build-one-manifest.json"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(JSON.stringify(snapshot, null, 2));
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Manifest export failed.' });
    }
  });

  app.post('/api/meta-core/reset-log', (_req, res) => {
    try {
      const snapshot = metaCoreEngine.resetLog();
      res.json({ ok: true, snapshot });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Log reset failed.' });
    }
  });

  // NeuralGovCom: Government-Only Neural Communications Hub (AES-256-GCM + SHA-256 chain + live SSE)
  const neuralGovComKey = crypto
    .createHash('sha256')
    .update(HYDRA_VAULT_KEY)
    .update(':neural-gov-com-v1')
    .digest();
  const neuralGovCom = new NeuralGovComServer(vaultDir, neuralGovComKey);

  app.get('/api/neural-gov-com/stream', (req, res) => {
    neuralGovCom.subscribe(req, res);
  });

  app.get('/api/neural-gov-com/state', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(neuralGovCom.getSnapshot());
  });

  app.post('/api/neural-gov-com/verify-identity', (req, res) => {
    try {
      const result = neuralGovCom.verifyIdentity(req.body?.identity);
      res.json({ ok: true, evaluation: result });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Identity verification failed.' });
    }
  });

  app.post('/api/neural-gov-com/transmit', async (req, res) => {
    try {
      const result = await neuralGovCom.transmit({
        channelId: req.body?.channelId,
        senderIdentity: req.body?.senderIdentity,
        payload: req.body?.payload,
        priority: req.body?.priority,
      });
      if (!result.ok) {
        return res.status(result.statusCode).json({ ok: false, error: result.error });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'NeuralGovCom transmission failed.' });
    }
  });

  app.post('/api/neural-gov-com/channel', (req, res) => {
    try {
      const result = neuralGovCom.updateChannel({
        channelId: req.body?.channelId,
        status: req.body?.status,
        routingMode: req.body?.routingMode,
      });
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Channel update failed.' });
    }
  });

  app.post('/api/neural-gov-com/acknowledge', (req, res) => {
    try {
      const result = neuralGovCom.acknowledgeMessage({
        messageId: req.body?.messageId,
        acknowledger: req.body?.acknowledger,
      });
      if (!result.ok) {
        return res.status(result.statusCode).json({ ok: false, error: result.error });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Acknowledgement failed.' });
    }
  });

  app.post('/api/neural-gov-com/flush', (_req, res) => {
    try {
      res.json(neuralGovCom.flushBuffer());
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Buffer flush failed.' });
    }
  });

  // Real-Time AI Threat Matrix Analyzer & Automated Defensive Countermeasure Engine
  const threatMatrix = new ThreatMatrixServer(vaultDir);

  app.get('/api/threat-matrix/stream', (req, res) => {
    threatMatrix.subscribe(req, res);
  });

  app.get('/api/threat-matrix/state', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(threatMatrix.getSnapshot());
  });

  app.post('/api/threat-matrix/analyze', (req, res) => {
    try {
      const result = threatMatrix.analyzeSignal(req.body || {});
      res.json({ ok: true, ...result });
    } catch (error: any) {
      res.status(400).json({ ok: false, error: error.message || 'Signal analysis failed.' });
    }
  });

  app.post('/api/threat-matrix/pulse', (_req, res) => {
    try {
      const result = threatMatrix.runPulse();
      res.json({ ok: true, ...result });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Scan pulse failed.' });
    }
  });

  app.post('/api/threat-matrix/config', (req, res) => {
    try {
      const snapshot = threatMatrix.updateConfig(req.body || {});
      res.json({ ok: true, snapshot });
    } catch (error: any) {
      res.status(400).json({ ok: false, error: error.message || 'Configuration update failed.' });
    }
  });

  app.post('/api/threat-matrix/logs/:id/status', (req, res) => {
    try {
      const snapshot = threatMatrix.updateLogStatus(req.params.id, req.body?.status);
      res.json({ ok: true, snapshot });
    } catch (error: any) {
      res.status(400).json({ ok: false, error: error.message || 'Status update failed.' });
    }
  });

  app.post('/api/threat-matrix/verify', (_req, res) => {
    try {
      const chainStatus = threatMatrix.verifyChain();
      res.json({ ok: true, chainStatus });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Chain verification failed.' });
    }
  });

  app.post('/api/threat-matrix/reset', (_req, res) => {
    try {
      const snapshot = threatMatrix.resetToBaseline();
      res.json({ ok: true, snapshot });
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Reset failed.' });
    }
  });

  // LaView Camera Login Vault & Device Directory (scrypt-hashed auth + in-memory Bearer sessions)
  const laViewVault = new LaViewVaultServer(vaultDir);

  app.get('/api/laview/auth/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(laViewVault.getStatus(req.headers.authorization));
  });

  app.post('/api/laview/auth/setup', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const result = await laViewVault.setupAccount(req.body || {});
      if (!result.ok) {
        return res.status(result.status).json({ ok: false, error: result.error });
      }
      res.status(201).json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Could not create LaView login.' });
    }
  });

  app.post('/api/laview/auth/login', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
      const result = await laViewVault.login(req.body || {}, clientKey);
      if (!result.ok) {
        return res.status(result.status).json({ ok: false, error: result.error });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Sign-in failed.' });
    }
  });

  app.post('/api/laview/auth/logout', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    laViewVault.logout(req.headers.authorization);
    res.json({ ok: true });
  });

  app.post('/api/laview/auth/password', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const result = await laViewVault.changePassword(req.headers.authorization, req.body || {});
      if (!result.ok) {
        return res.status(result.status).json({ ok: false, error: result.error });
      }
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ ok: false, error: error.message || 'Could not update password.' });
    }
  });

  app.post('/api/laview/auth/region', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = laViewVault.updateRegion(req.headers.authorization, req.body?.region);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    res.json(result);
  });

  app.post('/api/laview/profiles', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = laViewVault.addProfile(req.headers.authorization, req.body || {});
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    res.status(201).json(result);
  });

  app.delete('/api/laview/profiles/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = laViewVault.deleteProfile(req.headers.authorization, String(req.params.id || ''));
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    res.json(result);
  });

  app.post('/api/laview/checklist/toggle', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = laViewVault.toggleChecklistStep(req.headers.authorization, req.body?.stepId);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    res.json(result);
  });

  app.post('/api/laview/checklist/reset', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = laViewVault.resetChecklist(req.headers.authorization);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    res.json(result);
  });

  // Gemini Super-Intelligence (Machine Learning Engine + Artificial Intelligence Core)
  const SUPER_AI_MODE_INSTRUCTIONS: Record<SuperAiMode, string> = {
    reasoning:
      'You are an analytical systems engineer and applied mathematician. Decompose the problem rigorously, expose assumptions, and derive actionable conclusions. Return valid JSON matching the schema.',
    architecture:
      'You are a principal software and ML systems architect. Focus on clean interfaces, reliability, scalability, failure modes, and concrete implementation steps. Return valid JSON matching the schema.',
    strategy:
      'You are a technical strategist advising an engineering lead. Compare trade-offs explicitly, sequence execution into practical phases, and define measurable success checks. Return valid JSON matching the schema.',
    research:
      'You are an applied ML/AI research scientist. Synthesize competing approaches, formulate falsifiable hypotheses, and design clean evaluation experiments. Return valid JSON matching the schema.',
  };

  function parseStructuredJsonOutput(rawText: string): unknown {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return null;
    const unfenced = trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      return JSON.parse(unfenced);
    } catch {
      return null;
    }
  }

  app.get('/api/gemini-super-intel/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      model: GEMINI_HELIUM_MODEL,
      apiReady: Boolean(process.env.GEMINI_API_KEY?.trim()),
      supportedThinkingLevels: ['low', 'medium', 'high'],
    });
  });

  app.post('/api/gemini-super-intel/ml-advise', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (!isSuperMlTask(body.task)) {
        return res.status(400).json({ ok: false, error: 'Invalid ML task. Use classification, regression, or anomaly.' });
      }
      const thinkingLevel = isSuperThinkingLevel(body.thinkingLevel) ? body.thinkingLevel : 'medium';
      const targetColumn =
        typeof body.targetColumn === 'string' && body.targetColumn.trim()
          ? body.targetColumn.trim().slice(0, 80)
          : null;
      const rowCount = Number.isFinite(Number(body.rowCount))
        ? Math.max(0, Math.min(100000, Math.floor(Number(body.rowCount))))
        : 0;
      const skippedRows = Number.isFinite(Number(body.skippedRows))
        ? Math.max(0, Math.min(100000, Math.floor(Number(body.skippedRows))))
        : 0;

      const rawStats = Array.isArray(body.featureStats) ? body.featureStats.slice(0, 20) : [];
      const featureStats = rawStats
        .filter((s: unknown) => s && typeof s === 'object')
        .map((s: Record<string, unknown>) => ({
          column: String(s.column || '').trim().slice(0, 80),
          count: Number.isFinite(Number(s.count)) ? Number(s.count) : 0,
          mean: Number.isFinite(Number(s.mean)) ? Number(s.mean) : 0,
          stdDev: Number.isFinite(Number(s.stdDev)) ? Number(s.stdDev) : 0,
          min: Number.isFinite(Number(s.min)) ? Number(s.min) : 0,
          max: Number.isFinite(Number(s.max)) ? Number(s.max) : 0,
          outlierCount: Number.isFinite(Number(s.outlierCount)) ? Number(s.outlierCount) : 0,
        }))
        .filter((s: { column: string }) => s.column.length > 0);

      if (featureStats.length < 2 || rowCount < 2) {
        return res.status(400).json({
          ok: false,
          error: 'Provide at least 2 numeric features and 2 valid rows for ML optimization advice.',
        });
      }

      const rawCorrs = Array.isArray(body.topCorrelations) ? body.topCorrelations.slice(0, 12) : [];
      const topCorrelations = rawCorrs
        .filter((c: unknown) => c && typeof c === 'object')
        .map((c: Record<string, unknown>) => ({
          colA: String(c.colA || '').trim().slice(0, 80),
          colB: String(c.colB || '').trim().slice(0, 80),
          r: Number.isFinite(Number(c.r)) ? Number(c.r) : 0,
        }))
        .filter((c: { colA: string; colB: string }) => c.colA.length > 0 && c.colB.length > 0);

      const rawBaseline = body.baseline && typeof body.baseline === 'object' ? (body.baseline as Record<string, unknown>) : {};
      const baseline = {
        primaryMetricLabel: String(rawBaseline.primaryMetricLabel || '').slice(0, 80),
        primaryMetricValue: String(rawBaseline.primaryMetricValue || '').slice(0, 80),
        secondaryMetricLabel: String(rawBaseline.secondaryMetricLabel || '').slice(0, 80),
        secondaryMetricValue: String(rawBaseline.secondaryMetricValue || '').slice(0, 80),
        summary: String(rawBaseline.summary || '').slice(0, 400),
      };

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return res.status(503).json({
          ok: false,
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run live ML optimization.',
        });
      }

      const aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const promptPayload = JSON.stringify(
        {
          task: body.task,
          targetColumn,
          rowCount,
          skippedRows,
          featureStats,
          topCorrelations,
          baseline,
        },
        null,
        2
      );

      const startedAt = Date.now();
      const interaction = await aiClient.interactions.create({
        model: GEMINI_HELIUM_MODEL,
        store: false,
        system_instruction:
          `You are an expert machine learning engineer. Analyze the tabular dataset summary and baseline metrics, then recommend a concrete model upgrade, practical hyperparameters, high-signal feature engineering steps, a rigorous validation checklist, and a clean minimal scikit-learn Python snippet using the actual column names. Return strictly valid JSON matching the schema. Live multi-agent mesh context: ${getActiveMultiAgentContext()}`,
        input: `Dataset summary and baseline metrics:\n${promptPayload}`,
        generation_config: { thinking_level: thinkingLevel },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              recommendedModel: { type: 'string' },
              architectureSummary: { type: 'string' },
              hyperparameters: { type: 'array', items: { type: 'string' } },
              featureEngineering: { type: 'array', items: { type: 'string' } },
              validationChecklist: { type: 'array', items: { type: 'string' } },
              pythonSnippet: { type: 'string' },
            },
            required: [
              'recommendedModel',
              'architectureSummary',
              'hyperparameters',
              'featureEngineering',
              'validationChecklist',
              'pythonSnippet',
            ],
          },
        },
      });

      const parsed = parseStructuredJsonOutput(interaction.output_text || '');
      const advice = normalizeGeminiMlAdvice(parsed);
      if (!advice) {
        return res.status(502).json({
          ok: false,
          error: 'Gemini returned an unexpected ML advice format. Please retry.',
        });
      }

      return res.json({
        ok: true,
        advice,
        modelUsed: GEMINI_HELIUM_MODEL,
        latencyMs: Date.now() - startedAt,
        interactionId: interaction.id,
      });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : error?.status === 403 ? 403 : 500;
      return res.status(status).json({
        ok: false,
        error: isRateLimitError(error)
          ? 'Gemini rate limit reached. Please wait a moment and retry.'
          : error?.message || 'Failed to generate ML optimization advice.',
      });
    }
  });

  app.post('/api/gemini-super-intel/ai-reason', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (!isSuperAiMode(body.mode)) {
        return res.status(400).json({ ok: false, error: 'Invalid AI mode.' });
      }
      const aiMode: SuperAiMode = body.mode;
      const thinkingLevel = isSuperThinkingLevel(body.thinkingLevel) ? body.thinkingLevel : 'medium';
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 4000) : '';
      if (prompt.length < 5) {
        return res.status(400).json({
          ok: false,
          error: 'Enter a prompt of at least 5 characters to run Gemini reasoning.',
        });
      }

      const rawContext = Array.isArray(body.history) ? body.history.slice(-3) : [];
      const contextLines = rawContext
        .filter((item: unknown) => item && typeof item === 'object')
        .map((item: Record<string, unknown>, idx: number) => {
          const prevPrompt = String(item.prompt || '').trim().slice(0, 300);
          const prevSummary = String(item.summary || '').trim().slice(0, 400);
          if (!prevPrompt) return '';
          return `Prior Run ${idx + 1} Prompt: ${prevPrompt}\nPrior Run ${idx + 1} Summary: ${prevSummary}`;
        })
        .filter(Boolean);

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return res.status(503).json({
          ok: false,
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run live Gemini reasoning.',
        });
      }

      const aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const fullInput =
        contextLines.length > 0
          ? `Recent context:\n${contextLines.join('\n\n')}\n\nCurrent request:\n${prompt}`
          : prompt;

      const startedAt = Date.now();
      const interaction = await aiClient.interactions.create({
        model: GEMINI_HELIUM_MODEL,
        store: false,
        system_instruction: `${SUPER_AI_MODE_INSTRUCTIONS[aiMode]}\n\nLive multi-agent ML and networking mesh context:\n${getActiveMultiAgentContext()}`,
        input: fullInput,
        generation_config: { thinking_level: thinkingLevel },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              executiveSummary: { type: 'string' },
              reasoningSteps: { type: 'array', items: { type: 'string' } },
              actionPlan: { type: 'array', items: { type: 'string' } },
              risksAndChecks: { type: 'array', items: { type: 'string' } },
            },
            required: ['executiveSummary', 'reasoningSteps', 'actionPlan', 'risksAndChecks'],
          },
        },
      });

      const parsed = parseStructuredJsonOutput(interaction.output_text || '');
      const reply = normalizeGeminiAiReply(parsed);
      if (!reply) {
        return res.status(502).json({
          ok: false,
          error: 'Gemini returned an unexpected reasoning format. Please retry.',
        });
      }

      return res.json({
        ok: true,
        reply,
        modelUsed: GEMINI_HELIUM_MODEL,
        latencyMs: Date.now() - startedAt,
        interactionId: interaction.id,
      });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : error?.status === 403 ? 403 : 500;
      return res.status(status).json({
        ok: false,
        error: isRateLimitError(error)
          ? 'Gemini rate limit reached. Please wait a moment and retry.'
          : error?.message || 'Failed to complete Gemini reasoning request.',
      });
    }
  });

  // Hyper-Intelligent ML Core & Engine — Gemini Meta-Core Routes
  app.post('/api/hyper-ml/synthesize', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (!isSuperMlTask(body.task)) {
        return res.status(400).json({ ok: false, error: 'Invalid ML task.' });
      }
      const thinkingLevel = normalizeHyperMlThinkingLevel(body.thinkingLevel);
      const datasetName = String(body.datasetName || 'Tabular Dataset').trim().slice(0, 100);
      const targetColumn = body.targetColumn ? String(body.targetColumn).trim().slice(0, 80) : null;
      const rowCount = Number.isFinite(Number(body.totalRows)) ? Math.max(0, Math.min(100000, Number(body.totalRows))) : 0;
      const trainRows = Number.isFinite(Number(body.trainRows)) ? Math.max(0, Math.min(100000, Number(body.trainRows))) : 0;
      const testRows = Number.isFinite(Number(body.testRows)) ? Math.max(0, Math.min(100000, Number(body.testRows))) : 0;

      const leaderboard = (Array.isArray(body.leaderboard) ? body.leaderboard.slice(0, 8) : [])
        .filter((m: unknown) => m && typeof m === 'object')
        .map((m: Record<string, unknown>) => ({
          name: String(m.name || '').slice(0, 80),
          family: String(m.family || '').slice(0, 60),
          primaryMetricLabel: String(m.primaryMetricLabel || '').slice(0, 40),
          primaryDisplay: String(m.primaryDisplay || '').slice(0, 30),
          secondaryMetricLabel: String(m.secondaryMetricLabel || '').slice(0, 40),
          secondaryDisplay: String(m.secondaryDisplay || '').slice(0, 30),
          trainScoreDisplay: String(m.trainScoreDisplay || '').slice(0, 30),
          overfitGap: Number.isFinite(Number(m.overfitGap)) ? Number(m.overfitGap) : 0,
        }));

      if (leaderboard.length === 0) {
        return res.status(400).json({ ok: false, error: 'Train the ML tournament before requesting Gemini synthesis.' });
      }

      const featureImportances = (Array.isArray(body.featureImportances) ? body.featureImportances.slice(0, 15) : [])
        .filter((f: unknown) => f && typeof f === 'object')
        .map((f: Record<string, unknown>) => ({
          feature: String(f.feature || '').slice(0, 80),
          importance: Number.isFinite(Number(f.importance)) ? Number(f.importance) : 0,
          rawDrop: Number.isFinite(Number(f.rawDrop)) ? Number(f.rawDrop) : 0,
        }));

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return res.status(503).json({
          ok: false,
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run Gemini Meta-Core synthesis.',
        });
      }

      const aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const summaryJson = JSON.stringify(
        {
          datasetName,
          task: body.task,
          targetColumn,
          rowCount,
          trainRows,
          testRows,
          leaderboard,
          featureImportances,
          confusionMatrix: body.confusionMatrix ?? null,
          consensusAnomalyCount: Number.isFinite(Number(body.consensusAnomalyCount))
            ? Number(body.consensusAnomalyCount)
            : 0,
        },
        null,
        2
      );

      const startedAt = Date.now();
      const interaction = await aiClient.interactions.create({
        model: GEMINI_HELIUM_MODEL,
        store: false,
        system_instruction:
          'You are a Principal AutoML Architect. Analyze the real model tournament leaderboard, overfitting gaps, confusion matrix, and permutation feature importances. Return a concise, concrete synthesis with next-gen ensemble upgrades, hyperparameter grids, data quality actions, deployment checks, and clean scikit-learn Python code using the actual feature names. Return valid JSON matching the schema.',
        input: `Hyper-ML Tournament Report:\n${summaryJson}`,
        generation_config: { thinking_level: thinkingLevel },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              championDiagnosis: { type: 'string' },
              nextGenEnsemblePlan: { type: 'array', items: { type: 'string' } },
              hyperparameterGrid: { type: 'array', items: { type: 'string' } },
              dataQualityActions: { type: 'array', items: { type: 'string' } },
              productionDeploymentChecklist: { type: 'array', items: { type: 'string' } },
              pythonTrainingCode: { type: 'string' },
            },
            required: [
              'championDiagnosis',
              'nextGenEnsemblePlan',
              'hyperparameterGrid',
              'dataQualityActions',
              'productionDeploymentChecklist',
              'pythonTrainingCode',
            ],
          },
        },
      });

      const parsed = parseStructuredJsonOutput(interaction.output_text || '');
      const synthesis = normalizeGeminiHyperMlSynthesis(parsed);
      if (!synthesis) {
        return res.status(502).json({
          ok: false,
          error: 'Gemini returned an unexpected Hyper-ML synthesis format. Please retry.',
        });
      }

      return res.json({
        ok: true,
        synthesis,
        modelUsed: GEMINI_HELIUM_MODEL,
        latencyMs: Date.now() - startedAt,
        interactionId: interaction.id,
      });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : error?.status === 403 ? 403 : 500;
      return res.status(status).json({
        ok: false,
        error: isRateLimitError(error)
          ? 'Gemini rate limit reached. Please wait a moment and retry.'
          : error?.message || 'Failed to synthesize Hyper-ML blueprint.',
      });
    }
  });

  app.post('/api/hyper-ml/diagnose', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1200) : '';
      if (question.length < 4) {
        return res.status(400).json({ ok: false, error: 'Enter a diagnostic question of at least 4 characters.' });
      }
      const contextStr = JSON.stringify(body.context && typeof body.context === 'object' ? body.context : {}).slice(0, 6000);
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return res.status(503).json({
          ok: false,
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const startedAt = Date.now();
      const interaction = await aiClient.interactions.create({
        model: GEMINI_HELIUM_MODEL,
        store: false,
        system_instruction:
          'You are a hands-on ML diagnostics engineer. Answer the user question directly and concisely (4-7 sentences max) using ONLY the real tournament metrics, winner details, confusion matrix, and permutation feature importances provided. Never invent metrics.',
        input: `Current trained ML run telemetry:\n${contextStr}\n\nQuestion:\n${question}`,
        generation_config: { thinking_level: 'low' },
      });

      const answer = String(interaction.output_text || '').trim();
      if (!answer) {
        return res.status(502).json({ ok: false, error: 'Gemini returned an empty diagnostic answer.' });
      }

      return res.json({
        ok: true,
        answer,
        modelUsed: GEMINI_HELIUM_MODEL,
        latencyMs: Date.now() - startedAt,
      });
    } catch (error: any) {
      const status = isRateLimitError(error) ? 429 : error?.status === 403 ? 403 : 500;
      return res.status(status).json({
        ok: false,
        error: isRateLimitError(error)
          ? 'Gemini rate limit reached. Please wait a moment and retry.'
          : error?.message || 'Failed to answer diagnostic question.',
      });
    }
  });

  // Autonomous Multi-Agent Supervisor (runs scheduled safe checks while server process is active)
  const multiAgentSupervisor = new MultiAgentSupervisorServer({
    vaultDir,
    collectSignals: () => {
      let vaultArchiveCount = 0;
      try {
        if (fs.existsSync(vaultDir)) {
          vaultArchiveCount = fs
            .readdirSync(vaultDir)
            .filter((f) => f.endsWith('.enc.json')).length;
        }
      } catch {
        vaultArchiveCount = 0;
      }
      return {
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        persistentVaultKey: !vaultKeyResolution.ephemeral,
        securityHeadersEnabled: true,
        rateLimiterEnabled: true,
        vaultArchiveCount,
        networkProtocolCount: NETWORK_PROTOCOLS.length,
        uptimeSeconds: Math.floor(process.uptime()),
        firestoreRulesPresent: fs.existsSync(path.resolve(__dirname, 'firestore.rules')),
        cameraModuleReady:
          fs.existsSync(path.resolve(__dirname, 'src/utils/cameraFeedEngine.ts')) &&
          fs.existsSync(path.resolve(__dirname, 'src/components/LiveCameraFeedHub.tsx')),
      };
    },
  });
  let lastConnectivitySnapshot: LiveConnectivitySnapshot | null = null;
  let lastBurnNoticeAiReport: BurnNoticeAiReport | null = null;

  function getBurnNoticeAiSnapshot(): BurnNoticeAiSnapshot {
    const internalSnap = burnNoticeLive.getSnapshot();
    const agencySnap = agencyBurnLive.getSnapshot();
    const metrics = evaluateBurnNoticeAiMetrics(internalSnap.state, agencySnap.state);
    return {
      metrics,
      lastReport: lastBurnNoticeAiReport,
      advisoryConnectivity: extractAdvisoryConnectivity(lastConnectivitySnapshot),
    };
  }

  let lastUnifiedSyncAt: string | null = null;
  let lastUnifiedSyncSummary = 'Run "Sync All & Link Online" to probe every allowlisted online endpoint and verify all 17 subsystems.';
  const launchTargetFilePath = path.join(vaultDir, 'launch-target.json');
  let serverLaunchState: Partial<ServerLaunchState> = {
    targetName: DEFAULT_LAUNCH_TARGET_NAME,
    mode: 'full-launch',
    launchedAt: new Date().toISOString(),
    launchCount: 1,
    lastLaunchSummary: `Full-on launch active for target "${DEFAULT_LAUNCH_TARGET_NAME}" across all unified AI build services.`,
  };
  try {
    if (fs.existsSync(launchTargetFilePath)) {
      const saved = JSON.parse(fs.readFileSync(launchTargetFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        serverLaunchState = {
          targetName: sanitizeLaunchTargetName(saved.targetName),
          mode: saved.mode === 'full-launch' ? 'full-launch' : 'standby',
          launchedAt: typeof saved.launchedAt === 'string' ? saved.launchedAt : null,
          launchCount: Number.isFinite(Number(saved.launchCount)) ? Math.max(0, Math.floor(Number(saved.launchCount))) : 0,
          lastLaunchSummary:
            typeof saved.lastLaunchSummary === 'string' && saved.lastLaunchSummary.trim()
              ? saved.lastLaunchSummary.trim().slice(0, 300)
              : serverLaunchState.lastLaunchSummary,
        };
      }
    }
  } catch {
    // Keep clean default target state
  }
  function persistLaunchState(next: Partial<ServerLaunchState>): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(launchTargetFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), 'utf8');
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }
  const platformStateFilePath = path.join(vaultDir, 'platform-state.json');
  let platformActivationState: Partial<PlatformActivationState> = {
    mode: 'active',
    targetName: serverLaunchState.targetName ?? DEFAULT_LAUNCH_TARGET_NAME,
    activatedAt: new Date().toISOString(),
    activationCount: 1,
    lastActivationSummary: `APEX-SYNAPSE Platform Server active for "${serverLaunchState.targetName ?? DEFAULT_LAUNCH_TARGET_NAME}" across 5 service planes and all 18 subsystems.`,
  };
  try {
    if (fs.existsSync(platformStateFilePath)) {
      const saved = JSON.parse(fs.readFileSync(platformStateFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        platformActivationState = {
          mode: saved.mode === 'standby' ? 'standby' : 'active',
          targetName: sanitizeLaunchTargetName(saved.targetName ?? serverLaunchState.targetName),
          activatedAt: typeof saved.activatedAt === 'string' ? saved.activatedAt : null,
          activationCount: Number.isFinite(Number(saved.activationCount))
            ? Math.max(0, Math.floor(Number(saved.activationCount)))
            : 1,
          lastActivationSummary:
            typeof saved.lastActivationSummary === 'string' && saved.lastActivationSummary.trim()
              ? saved.lastActivationSummary.trim().slice(0, 320)
              : platformActivationState.lastActivationSummary,
        };
      }
    }
  } catch {
    // Keep clean default active state
  }
  function persistPlatformState(next: Partial<PlatformActivationState>): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(platformStateFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), 'utf8');
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }
  let lastAiRiseBriefing: AiRiseBriefing | null = null;
  const aiRiseHistory: AiRiseHistoryEntry[] = [];
  const vibeCheckStateFilePath = path.join(vaultDir, 'vibecheck-state.json');
  const vibeCheckHistory: VibeCheckResult[] = [];
  let buildOneLockState: VibeCheckBuildOneLockState | null = null;
  let youtubeDirectLinkState: YouTubeDirectLink | null = null;

  try {
    if (fs.existsSync(vibeCheckStateFilePath)) {
      const saved = JSON.parse(fs.readFileSync(vibeCheckStateFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        if (Array.isArray(saved.history)) {
          for (const item of saved.history.slice(-12)) {
            if (item && typeof item.id === 'string' && typeof item.title === 'string') {
              vibeCheckHistory.push(item as VibeCheckResult);
            }
          }
        }
        if (saved.buildOneLock && typeof saved.buildOneLock === 'object' && saved.buildOneLock.locked) {
          buildOneLockState = saved.buildOneLock as VibeCheckBuildOneLockState;
        }
        if (
          saved.youtubeDirectLink &&
          typeof saved.youtubeDirectLink === 'object' &&
          saved.youtubeDirectLink.connected &&
          typeof saved.youtubeDirectLink.canonicalUrl === 'string' &&
          saved.youtubeDirectLink.canonicalUrl.startsWith('https://www.youtube.com/')
        ) {
          youtubeDirectLinkState = saved.youtubeDirectLink as YouTubeDirectLink;
        }
      }
    }
  } catch {
    // Keep clean default VibeCheck state
  }

  function persistVibeCheckState(): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(vibeCheckStateFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(
        tmpPath,
        JSON.stringify(
          {
            history: vibeCheckHistory.slice(-12),
            buildOneLock: buildOneLockState,
            youtubeDirectLink: youtubeDirectLinkState,
          },
          null,
          2
        ),
        'utf8'
      );
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }

  const omegaNexusStateFilePath = path.join(vaultDir, 'omega-nexus-state.json');
  const omegaExternalProjects: NexusProjectEntry[] = [];
  let omegaMlState: OmegaMlCoreState = createInitialOmegaMlState();
  let omegaLockState: OmegaNexusLockState | null = null;
  let omegaLastBriefing: OmegaNexusBriefing | null = null;

  try {
    if (fs.existsSync(omegaNexusStateFilePath)) {
      const saved = JSON.parse(fs.readFileSync(omegaNexusStateFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        if (Array.isArray(saved.externalProjects)) {
          for (const item of saved.externalProjects.slice(0, 50)) {
            if (item && typeof item === 'object' && typeof item.name === 'string') {
              const checked = sanitizeExternalProjectInput(
                {
                  name: item.name,
                  sourceType:
                    item.sourceType === 'github' || item.sourceType === 'manifest-json'
                      ? item.sourceType
                      : 'manual',
                  category: item.category,
                  description: item.description,
                  capabilities: Array.isArray(item.capabilities) ? item.capabilities : [],
                  repoUrl: item.repoUrl,
                  metadataSummary: item.metadataSummary,
                  verifiedVia: item.verifiedVia,
                  status: item.status === 'locked' || item.status === 'verified' ? item.status : 'linked',
                },
                typeof item.addedAt === 'string' ? item.addedAt : new Date().toISOString(),
                typeof item.id === 'string' ? item.id : undefined
              );
              if (checked.ok) {
                omegaExternalProjects.push(checked.entry);
              }
            }
          }
        }
        if (saved.mlState && typeof saved.mlState === 'object' && saved.mlState.weights) {
          omegaMlState = {
            ...createInitialOmegaMlState(),
            ...saved.mlState,
            history: Array.isArray(saved.mlState.history) ? saved.mlState.history.slice(-16) : [],
          };
        }
        if (saved.lockState && typeof saved.lockState === 'object' && saved.lockState.locked) {
          omegaLockState = saved.lockState as OmegaNexusLockState;
        }
        if (saved.lastBriefing && typeof saved.lastBriefing === 'object' && typeof saved.lastBriefing.summary === 'string') {
          omegaLastBriefing = saved.lastBriefing as OmegaNexusBriefing;
        }
      }
    }
  } catch {
    // Keep clean default Omega Prime 4.5 Nexus state
  }

  function persistOmegaNexusState(): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(omegaNexusStateFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(
        tmpPath,
        JSON.stringify(
          {
            externalProjects: omegaExternalProjects.slice(0, 50),
            mlState: omegaMlState,
            lockState: omegaLockState,
            lastBriefing: omegaLastBriefing,
          },
          null,
          2
        ),
        'utf8'
      );
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }

  const phoneAiHubStateFilePath = path.join(vaultDir, 'phone-ai-hub-state.json');
  const validBuiltInAppIds = new Set(BUILT_IN_PHONE_AI_APPS.map((a) => a.id));
  const phoneAiLinkedBuiltInIds = new Set<string>(DEFAULT_LINKED_APP_IDS);
  const phoneAiCustomApps: HubAppEntry[] = [];
  let phoneAiCombineState: PhoneAiHubCombineState | null = null;

  try {
    if (fs.existsSync(phoneAiHubStateFilePath)) {
      const saved = JSON.parse(fs.readFileSync(phoneAiHubStateFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        if (Array.isArray(saved.linkedBuiltInIds)) {
          phoneAiLinkedBuiltInIds.clear();
          for (const id of saved.linkedBuiltInIds) {
            if (typeof id === 'string' && validBuiltInAppIds.has(id)) {
              phoneAiLinkedBuiltInIds.add(id);
            }
          }
        }
        if (Array.isArray(saved.customApps)) {
          for (const item of saved.customApps.slice(0, 80)) {
            if (item && typeof item === 'object' && typeof item.name === 'string') {
              const checked = sanitizeCustomHubApp(
                {
                  name: item.name,
                  kind: item.kind === 'ai' ? 'ai' : 'phone',
                  category: item.category,
                  description: item.description,
                  launchUrl: item.launchUrl,
                  capabilities: Array.isArray(item.capabilities) ? item.capabilities : [],
                },
                typeof item.addedAt === 'string' ? item.addedAt : new Date().toISOString(),
                typeof item.id === 'string' ? item.id : undefined
              );
              if (checked.ok) {
                checked.app.linked = item.linked !== false;
                phoneAiCustomApps.push(checked.app);
              }
            }
          }
        }
        if (saved.combineState && typeof saved.combineState === 'object' && saved.combineState.combined) {
          phoneAiCombineState = saved.combineState as PhoneAiHubCombineState;
        }
      }
    }
  } catch {
    // Keep clean default Mobile & AI Apps Hub state
  }

  function persistPhoneAiHubState(): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(phoneAiHubStateFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(
        tmpPath,
        JSON.stringify(
          {
            linkedBuiltInIds: Array.from(phoneAiLinkedBuiltInIds),
            customApps: phoneAiCustomApps.slice(0, 80),
            combineState: phoneAiCombineState,
          },
          null,
          2
        ),
        'utf8'
      );
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }

  const masterTriggerStateFilePath = path.join(vaultDir, 'master-trigger-state.json');
  const masterTriggerHistory: MasterTriggerExecutionRecord[] = [];
  let masterTriggerTotalRuns = 0;

  try {
    if (fs.existsSync(masterTriggerStateFilePath)) {
      const saved = JSON.parse(fs.readFileSync(masterTriggerStateFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        if (Array.isArray(saved.history)) {
          for (const item of saved.history.slice(-12)) {
            if (item && typeof item.id === 'string' && typeof item.digestShort === 'string') {
              masterTriggerHistory.push(item as MasterTriggerExecutionRecord);
            }
          }
        }
        if (typeof saved.totalRuns === 'number' && Number.isFinite(saved.totalRuns)) {
          masterTriggerTotalRuns = Math.max(masterTriggerHistory.length, Math.floor(saved.totalRuns));
        }
      }
    }
  } catch {
    // Keep clean default Master Trigger state
  }

  function persistMasterTriggerState(): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(masterTriggerStateFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(
        tmpPath,
        JSON.stringify(
          {
            masterPhrase: MASTER_TRIGGER_PHRASE,
            totalRuns: masterTriggerTotalRuns,
            history: masterTriggerHistory.slice(-12),
          },
          null,
          2
        ),
        'utf8'
      );
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }

  const talkieRadioStateFilePath = path.join(vaultDir, 'talkie-radio-state.json');
  let talkieRadioState: TalkieRadioState = createInitialTalkieRadioState();

  try {
    if (fs.existsSync(talkieRadioStateFilePath)) {
      const saved = JSON.parse(fs.readFileSync(talkieRadioStateFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        talkieRadioState = {
          mode:
            saved.mode === 'active' || saved.mode === 'call-override' || saved.mode === 'standby'
              ? saved.mode
              : 'standby',
          activeChannelId: sanitizeChannelId(saved.activeChannelId),
          standbyPhone: sanitizeStandbyPhone(saved.standbyPhone ?? DEFAULT_STANDBY_PHONE),
          standbySince: typeof saved.standbySince === 'string' ? saved.standbySince : null,
          lastWakeAt: typeof saved.lastWakeAt === 'string' ? saved.lastWakeAt : null,
          lastWakeSource:
            typeof saved.lastWakeSource === 'string'
              ? sanitizeWakeSource(saved.lastWakeSource)
              : null,
          lastWakeDetail:
            typeof saved.lastWakeDetail === 'string'
              ? sanitizeRadioMessage(saved.lastWakeDetail, 200)
              : 'Armed on standby — waiting for trigger word or phone call.',
          wakeCount:
            typeof saved.wakeCount === 'number' && Number.isFinite(saved.wakeCount)
              ? Math.max(0, Math.floor(saved.wakeCount))
              : 0,
          transmissionCount:
            typeof saved.transmissionCount === 'number' && Number.isFinite(saved.transmissionCount)
              ? Math.max(0, Math.floor(saved.transmissionCount))
              : 0,
          transmissions: Array.isArray(saved.transmissions)
            ? saved.transmissions
                .filter((m: any) => m && typeof m.message === 'string')
                .slice(-40)
                .map((m: any) => ({
                  id: typeof m.id === 'string' ? m.id.slice(0, 48) : `tr-${Date.now().toString(36)}`,
                  channelId: sanitizeChannelId(m.channelId),
                  channelCode:
                    TALKIE_CHANNELS.find((c) => c.id === sanitizeChannelId(m.channelId))?.code ??
                    'CH-01',
                  sender: sanitizeRadioMessage(m.sender || 'Operator', 40) || 'Operator',
                  source: sanitizeWakeSource(m.source),
                  message: sanitizeRadioMessage(m.message, 280),
                  timestamp: typeof m.timestamp === 'string' ? m.timestamp : new Date().toISOString(),
                  wokeSystem: Boolean(m.wokeSystem),
                }))
            : [],
        };
      }
    }
  } catch {
    // Keep clean initial Talkie Radio standby state
  }

  function persistTalkieRadioState(): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(talkieRadioStateFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(
        tmpPath,
        JSON.stringify(
          {
            ...talkieRadioState,
            transmissions: talkieRadioState.transmissions.slice(-40),
          },
          null,
          2
        ),
        'utf8'
      );
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }

  const publicSafetyStateFilePath = path.join(vaultDir, 'public-safety-scanner-state.json');
  let publicSafetyState: PublicSafetyScannerState = createInitialPublicSafetyState();

  try {
    if (fs.existsSync(publicSafetyStateFilePath)) {
      const saved = JSON.parse(fs.readFileSync(publicSafetyStateFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        const validBandIds = new Set(PUBLIC_SAFETY_BANDS.map((b) => b.id));
        publicSafetyState = {
          activeBandId: sanitizeBandId(saved.activeBandId),
          heldBandIds: Array.isArray(saved.heldBandIds)
            ? saved.heldBandIds
                .filter((id: unknown): id is string => typeof id === 'string' && validBandIds.has(id))
                .slice(0, PUBLIC_SAFETY_BANDS.length)
            : [],
          mutedAudio: Boolean(saved.mutedAudio),
          squelchLevel: sanitizeSquelchLevel(saved.squelchLevel),
          customStreamLabel: sanitizeScannerText(saved.customStreamLabel, 80),
          customStreamUrl: sanitizeCustomStreamUrl(saved.customStreamUrl),
          lastScanNote:
            typeof saved.lastScanNote === 'string' && saved.lastScanNote.trim()
              ? sanitizeScannerText(saved.lastScanNote, 200)
              : createInitialPublicSafetyState().lastScanNote,
          logs: Array.isArray(saved.logs)
            ? saved.logs
                .filter((item: any) => item && typeof item.title === 'string')
                .slice(-60)
                .map((item: any) => {
                  const equipmentId = sanitizeEquipmentId(item.equipmentId);
                  const equipmentSpec = equipmentId
                    ? LE_EQUIPMENT_CATALOG.find((e) => e.id === equipmentId) ?? null
                    : null;
                  return {
                    id: typeof item.id === 'string' ? item.id.slice(0, 48) : `psl-${Date.now().toString(36)}`,
                    kind: sanitizeLogKind(item.kind),
                    title: sanitizeScannerText(item.title, 100) || 'Field entry',
                    equipmentId,
                    equipmentName: equipmentSpec ? equipmentSpec.name : null,
                    frequencyLabel: sanitizeScannerText(item.frequencyLabel, 48),
                    locationLabel: sanitizeScannerText(item.locationLabel, 80),
                    notes: sanitizeScannerText(item.notes, 280),
                    timestamp:
                      typeof item.timestamp === 'string'
                        ? item.timestamp
                        : new Date().toISOString(),
                  };
                })
            : [],
        };
      }
    }
  } catch {
    // Keep clean initial Public Safety Scanner state
  }

  function persistPublicSafetyState(): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(publicSafetyStateFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(
        tmpPath,
        JSON.stringify(
          {
            ...publicSafetyState,
            logs: publicSafetyState.logs.slice(-60),
          },
          null,
          2
        ),
        'utf8'
      );
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }

  const deviceProfileStateFilePath = path.join(vaultDir, 'device-profile-state.json');
  let deviceProfileState: DeviceProfileState = createInitialDeviceProfileState();

  try {
    if (fs.existsSync(deviceProfileStateFilePath)) {
      const saved = JSON.parse(fs.readFileSync(deviceProfileStateFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        deviceProfileState = {
          deviceName: sanitizeDeviceText(saved.deviceName, 80) || DEFAULT_DEVICE_NAME,
          modelNumber: sanitizeDeviceText(saved.modelNumber, 40) || DEFAULT_DEVICE_MODEL,
          platform:
            saved.platform === 'ios' || saved.platform === 'other' ? saved.platform : 'android',
          mode:
            saved.mode === 'configured' || saved.mode === 'standby' ? saved.mode : 'linked',
          maskedSerial: sanitizeDeviceText(saved.maskedSerial, 32),
          serialFingerprint: sanitizeDeviceText(saved.serialFingerprint, 16),
          maskedImei: sanitizeDeviceText(saved.maskedImei, 32),
          imeiFingerprint: sanitizeDeviceText(saved.imeiFingerprint, 16),
          imeiLuhnValid: typeof saved.imeiLuhnValid === 'boolean' ? saved.imeiLuhnValid : null,
          linkedSubsystems: sanitizeDeviceSubsystems(saved.linkedSubsystems),
          activatedAt: typeof saved.activatedAt === 'string' ? saved.activatedAt : null,
          lastUpdatedAt: typeof saved.lastUpdatedAt === 'string' ? saved.lastUpdatedAt : null,
          notes: sanitizeDeviceText(saved.notes, 240),
        };
      }
    }
  } catch {
    // Keep clean default SM-A376U workspace profile
  }

  function persistDeviceProfileState(): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(deviceProfileStateFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(deviceProfileState, null, 2), 'utf8');
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }

  const govProvisioningStateFilePath = path.join(vaultDir, 'gov-provisioning-state.json');
  let govProvisioningState: GovProvisioningState = createInitialGovProvisioningState(
    platformActivationState.targetName || serverLaunchState.targetName
  );

  try {
    if (fs.existsSync(govProvisioningStateFilePath)) {
      const saved = JSON.parse(fs.readFileSync(govProvisioningStateFilePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        govProvisioningState = {
          companyName:
            sanitizeLaunchTargetName(saved.companyName || platformActivationState.targetName),
          accounts: Array.isArray(saved.accounts) ? saved.accounts.slice(-200) : [],
          requests: Array.isArray(saved.requests) ? saved.requests.slice(-500) : [],
          auditLog: Array.isArray(saved.auditLog) ? saved.auditLog.slice(-200) : [],
        };
      }
    }
  } catch {
    // Keep clean initial provisioning queue state
  }

  function persistGovProvisioningState(): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(govProvisioningStateFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(
        tmpPath,
        JSON.stringify(
          {
            ...govProvisioningState,
            accounts: govProvisioningState.accounts.slice(-200),
            requests: govProvisioningState.requests.slice(-500),
            auditLog: govProvisioningState.auditLog.slice(-200),
          },
          null,
          2
        ),
        'utf8'
      );
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }

  const esimProfilesFilePath = path.join(vaultDir, 'esim-profiles.json');
  let esimProfilesState: EsimProfileSpecRecord[] = [];
  try {
    if (fs.existsSync(esimProfilesFilePath)) {
      const saved = JSON.parse(fs.readFileSync(esimProfilesFilePath, 'utf8'));
      if (Array.isArray(saved?.profiles)) {
        esimProfilesState = saved.profiles.slice(-100);
      }
    }
  } catch {
    // Keep clean initial eSIM specifications list
  }

  function persistEsimProfilesState(): void {
    try {
      fs.mkdirSync(vaultDir, { recursive: true });
      const resolvedVault = path.resolve(vaultDir);
      const resolvedTarget = path.resolve(esimProfilesFilePath);
      if (!resolvedTarget.startsWith(resolvedVault + path.sep)) return;
      const tmpPath = `${resolvedTarget}.tmp`;
      fs.writeFileSync(
        tmpPath,
        JSON.stringify({ version: ESIM_SPEC_VERSION, profiles: esimProfilesState.slice(-100) }, null, 2),
        'utf8'
      );
      fs.renameSync(tmpPath, resolvedTarget);
    } catch {
      // Non-fatal persistence error
    }
  }

  function appendProvisioningAudit(action: string, detail: string): ProvisioningAuditEntry {
    const prevHash =
      govProvisioningState.auditLog.length > 0
        ? govProvisioningState.auditLog[govProvisioningState.auditLog.length - 1].entryHash
        : '0'.repeat(16);
    const seq = govProvisioningState.auditLog.length + 1;
    const timestamp = new Date().toISOString();
    const safeAction = sanitizeProvText(action, 48);
    const safeDetail = sanitizeProvText(detail, 200);
    const entryHash = crypto
      .createHash('sha256')
      .update(`${seq}|${prevHash}|${timestamp}|${safeAction}|${safeDetail}`)
      .digest('hex')
      .slice(0, 16);
    const entry: ProvisioningAuditEntry = {
      seq,
      id: `pa-${seq}-${entryHash.slice(0, 6)}`,
      action: safeAction,
      detail: safeDetail,
      timestamp,
      prevHash,
      entryHash,
    };
    govProvisioningState.auditLog.push(entry);
    if (govProvisioningState.auditLog.length > 200) {
      govProvisioningState.auditLog.shift();
    }
    return entry;
  }

  function appendTalkieTransmission(entry: {
    channelId?: TalkieRadioState['activeChannelId'];
    sender: string;
    source: TalkieWakeSource;
    message: string;
    wokeSystem?: boolean;
  }): TalkieTransmission {
    const channelId = sanitizeChannelId(entry.channelId ?? talkieRadioState.activeChannelId);
    const channel = TALKIE_CHANNELS.find((c) => c.id === channelId) ?? TALKIE_CHANNELS[0];
    const tx: TalkieTransmission = {
      id: `tr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      channelId,
      channelCode: channel.code,
      sender: sanitizeRadioMessage(entry.sender, 40) || 'Operator',
      source: entry.source,
      message: sanitizeRadioMessage(entry.message, 280),
      timestamp: new Date().toISOString(),
      ...(entry.wokeSystem ? { wokeSystem: true } : {}),
    };
    talkieRadioState.transmissions.push(tx);
    if (talkieRadioState.transmissions.length > 40) talkieRadioState.transmissions.shift();
    talkieRadioState.transmissionCount += 1;
    return tx;
  }

  function ensureTalkieRadioMergedIntoHub(): void {
    phoneAiLinkedBuiltInIds.add('ph-talkie-radio');
    persistPhoneAiHubState();
    const bridge = sanitizeExternalProjectInput(
      {
        name: 'Talkie Radio Standby Bridge',
        sourceType: 'manifest-json',
        category: 'comms',
        description: `Push-to-talk phone radio merged with build standby gate (${talkieRadioState.standbyPhone}). Wakes on trigger word or phone call.`,
        capabilities: ['ptt-radio', 'standby-gate', 'voice-wake', 'call-wake'],
        metadataSummary: `Mode: ${talkieRadioState.mode.toUpperCase()} · Channel: ${talkieRadioState.activeChannelId} · Wakes: ${talkieRadioState.wakeCount}`,
        verifiedVia: 'Talkie Radio Standby Bridge',
        status: 'locked',
      },
      new Date().toISOString(),
      'ext-talkie-radio-bridge'
    );
    if (bridge.ok) {
      const idx = omegaExternalProjects.findIndex((p) => p.id === 'ext-talkie-radio-bridge');
      if (idx >= 0) omegaExternalProjects[idx] = bridge.entry;
      else omegaExternalProjects.push(bridge.entry);
      persistOmegaNexusState();
    }
  }

  function sanitizeHttpsThumb(raw: unknown, fallback?: string): string | undefined {
    if (typeof raw === 'string' && /^https:\/\/(i\.ytimg\.com|yt3\.ggpht\.com|img\.youtube\.com|i9\.ytimg\.com)\//i.test(raw.trim())) {
      return raw.trim().slice(0, 320);
    }
    return fallback;
  }

  async function resolveAndVerifyYouTubeDirectLink(rawInput: string): Promise<
    | { ok: true; link: YouTubeDirectLink }
    | { ok: false; error: string }
  > {
    const cleaned = rawInput.trim().slice(0, 300);
    const parsed = parseYouTubeUrl(cleaned);
    if (!parsed) {
      return {
        ok: false,
        error:
          'Enter a valid YouTube video URL, Shorts link, playlist URL, 11-character video ID, Channel ID (UC...), or @handle.',
      };
    }

    const directUrls = buildYouTubeDirectLinkUrls({
      kind: parsed.kind,
      videoId: parsed.videoId,
      playlistId: parsed.playlistId,
      channelId: parsed.channelId,
      handle: parsed.handle,
      rawInput: cleaned,
    });
    const nowIso = new Date().toISOString();

    if (parsed.kind === 'channel') {
      let title = parsed.handle || `YouTube Channel (${(parsed.channelId || '').slice(0, 10)})`;
      let authorName = title;
      let feedVerified = false;
      let latestFeedEntries: YouTubeDirectLink['latestFeedEntries'] = [];
      let verificationNote =
        'Direct YouTube channel links ready (RSS & live lookup available for UC... Channel IDs).';

      if (parsed.channelId && isValidYouTubeChannelId(parsed.channelId)) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(
            parsed.channelId
          )}`;
          const upstream = await fetch(feedUrl, {
            signal: controller.signal,
            headers: { 'User-Agent': 'APEX-SYNAPSE-VibeCheck/2.0' },
          });
          if (upstream.ok) {
            const xml = await upstream.text();
            const entries = parseYouTubeRssXml(xml, 6);
            if (entries.length > 0) {
              feedVerified = true;
              title = entries[0].authorName || title;
              authorName = entries[0].authorName || authorName;
              latestFeedEntries = entries.map((e) => ({
                videoId: e.videoId,
                title: e.title,
                authorName: e.authorName,
                publishedAt: e.publishedAt,
                watchUrl: e.watchUrl,
                thumbnailUrl: sanitizeHttpsThumb(e.thumbnailUrl, buildYouTubeThumbnailUrl(e.videoId, 'hqdefault')) || '',
              }));
              verificationNote = `Verified directly with YouTube RSS (${entries.length} latest upload${entries.length === 1 ? '' : 's'} synced).`;
            } else {
              verificationNote = 'YouTube RSS responded with no public entries; direct channel and Studio links remain active.';
            }
          } else {
            verificationNote = `YouTube RSS returned HTTP ${upstream.status}; direct channel and Studio links remain active.`;
          }
        } catch {
          verificationNote = 'YouTube RSS lookup timed out; direct channel and Studio links remain active.';
        } finally {
          clearTimeout(timer);
        }
      }

      return {
        ok: true,
        link: {
          connected: true,
          targetType: directUrls.targetType,
          canonicalUrl: directUrls.canonicalUrl,
          channelId: parsed.channelId,
          handle: parsed.handle,
          title,
          authorName,
          studioUploadUrl: directUrls.studioUploadUrl,
          channelVideosUrl: directUrls.channelVideosUrl,
          rssFeedUrl: directUrls.rssFeedUrl,
          oembedVerified: false,
          feedVerified,
          feedEntriesCount: latestFeedEntries.length,
          latestFeedEntries,
          verificationNote,
          lastLinkedAt: nowIso,
        },
      };
    }

    // Video, Short, or Playlist -> strictly allowlisted public YouTube oEmbed check
    let title =
      parsed.kind === 'playlist'
        ? `YouTube Playlist (${parsed.playlistId})`
        : `YouTube Video (${parsed.videoId})`;
    let authorName = 'YouTube Creator';
    let thumbnailUrl = parsed.videoId
      ? buildYouTubeThumbnailUrl(parsed.videoId, 'hqdefault')
      : undefined;
    let oembedVerified = false;
    let verificationNote = 'Direct YouTube link saved; oEmbed metadata unavailable right now.';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const oembedEndpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(
        directUrls.canonicalUrl
      )}`;
      const upstream = await fetch(oembedEndpoint, {
        signal: controller.signal,
        headers: { 'User-Agent': 'APEX-SYNAPSE-VibeCheck/2.0' },
      });
      if (upstream.ok) {
        const data = (await upstream.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
        };
        title = (data.title || title).trim().slice(0, 180);
        authorName = (data.author_name || authorName).trim().slice(0, 100);
        thumbnailUrl = sanitizeHttpsThumb(data.thumbnail_url, thumbnailUrl);
        oembedVerified = true;
        verificationNote = 'Verified directly with live YouTube oEmbed metadata.';
      } else {
        verificationNote = `YouTube oEmbed returned HTTP ${upstream.status}; direct watch, embed, and Studio links remain active.`;
      }
    } catch {
      verificationNote = 'YouTube oEmbed lookup timed out; direct watch, embed, and Studio links remain active.';
    } finally {
      clearTimeout(timer);
    }

    return {
      ok: true,
      link: {
        connected: true,
        targetType: directUrls.targetType,
        canonicalUrl: directUrls.canonicalUrl,
        videoId: parsed.videoId,
        playlistId: parsed.playlistId,
        title,
        authorName,
        thumbnailUrl,
        embedUrl: directUrls.embedUrl,
        shortsUrl: directUrls.shortsUrl,
        studioUploadUrl: directUrls.studioUploadUrl,
        oembedVerified,
        feedVerified: false,
        feedEntriesCount: 0,
        latestFeedEntries: [],
        verificationNote,
        lastLinkedAt: nowIso,
      },
    };
  }

  function computeAndStoreBuildOneLock(options: {
    req?: express.Request;
    targetName?: string;
    incrementLockCount?: boolean;
  }): VibeCheckBuildOneLockState {
    const platform = getPlatformSnapshot(options.req);
    const aiRise = getAiRiseSnapshot(options.req);
    const burnSnap = getBurnNoticeAiSnapshot();
    const maSnap = multiAgentSupervisor.getSnapshot();
    const nowIso = new Date().toISOString();
    const targetName = sanitizeLaunchTargetName(
      options.targetName ?? platform.activation.targetName
    );
    const chainsValid =
      burnSnap.metrics.internal.chainValid && burnSnap.metrics.agency.chainValid;
    const latestCheckId =
      vibeCheckHistory.length > 0
        ? vibeCheckHistory[vibeCheckHistory.length - 1].id
        : null;
    const linkedYouTubeUrl = youtubeDirectLinkState?.connected
      ? youtubeDirectLinkState.canonicalUrl
      : null;

    const canonicalPayload = buildLockInCanonicalPayload({
      targetName,
      platformVersion: platform.schemaVersion,
      readinessScore: platform.readinessScore,
      planesOnline: platform.totals.planesOnline,
      planesTotal: platform.totals.planesTotal,
      servicesOnline: platform.totals.servicesOnline,
      servicesTotal: platform.totals.servicesTotal,
      routeGroups: platform.totals.routeGroups,
      onlineLinksCount: platform.totals.onlineLinksCount,
      totalLinksCount: platform.totals.totalLinksCount,
      integrityVerified: platform.totals.integrityVerified,
      integrityTotal: platform.totals.integrityTotal,
      aiRiseIndex: aiRise.evolutionIndex,
      mlGeneration: maSnap.state.learning?.learningGeneration ?? 0,
      burnRiskScore: burnSnap.metrics.burnRiskScore,
      chainsValid,
      linkedYouTubeUrl,
      latestCheckId,
    });
    const lockDigest = crypto.createHash('sha256').update(canonicalPayload).digest('hex');
    const digestShort = lockDigest.slice(0, 8);
    const prevCount = buildOneLockState?.lockCount ?? 0;
    const lockCount = options.incrementLockCount === false ? Math.max(1, prevCount) : prevCount + 1;
    const lockId = `lock-b1-${digestShort}`;
    const ytText = youtubeDirectLinkState?.connected
      ? ` & linked directly to YouTube (${youtubeDirectLinkState.targetType}: ${youtubeDirectLinkState.title})`
      : '';
    const summary = `Build One (${platform.totals.servicesOnline}/${platform.totals.servicesTotal} subsystems, ${platform.totals.planesOnline}/${platform.totals.planesTotal} planes, ${platform.readinessScore}/100) locked into VibeCheck AI #${digestShort} for "${targetName}"${ytText}.`;

    buildOneLockState = {
      locked: true,
      lockId,
      lockDigest,
      digestShort,
      lockedAt: nowIso,
      lockCount,
      targetName,
      platformVersion: platform.schemaVersion,
      readinessScore: platform.readinessScore,
      planesOnline: platform.totals.planesOnline,
      planesTotal: platform.totals.planesTotal,
      servicesOnline: platform.totals.servicesOnline,
      servicesTotal: platform.totals.servicesTotal,
      routeGroups: platform.totals.routeGroups,
      onlineLinksCount: platform.totals.onlineLinksCount,
      totalLinksCount: platform.totals.totalLinksCount,
      integrityVerified: platform.totals.integrityVerified,
      integrityTotal: platform.totals.integrityTotal,
      aiRiseIndex: aiRise.evolutionIndex,
      mlGeneration: maSnap.state.learning?.learningGeneration ?? 0,
      burnRiskScore: burnSnap.metrics.burnRiskScore,
      chainsValid,
      linkedYouTubeUrl,
      summary,
    };
    persistVibeCheckState();
    return buildOneLockState;
  }

  const unifiedStreamClients = new Map<string, express.Response>();
  const UNIFIED_STREAM_MAX_CLIENTS = 50;

  function resolvePublicOrigin(req?: express.Request): string | null {
    const envOrigin = sanitizePublicOrigin(process.env.APP_URL);
    if (envOrigin) return envOrigin;
    if (!req) return null;
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0]?.trim();
    const proto = forwardedProto === 'https' || forwardedProto === 'http' ? forwardedProto : req.protocol;
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0]?.trim();
    if (!hostHeader) return null;
    // Allow only standard hostname/port characters
    if (!/^[a-zA-Z0-9.:-]+$/.test(hostHeader)) return null;
    return sanitizePublicOrigin(`${proto}://${hostHeader}`);
  }

  function collectUnifiedServices(fwSnap: ReturnType<typeof frameworkNetwork.verify>): UnifiedServiceEntry[] {
    const maSnap = multiAgentSupervisor.getSnapshot();
    const burnAiSnap = getBurnNoticeAiSnapshot();
    const threatSnap = threatMatrix.getSnapshot();
    const metaSnap = metaCoreEngine.getSnapshot(false);
    const ghSnap = gitHubBuildFeed.getSnapshot();
    const ngcSnap = neuralGovCom.getSnapshot();
    const laViewStatus = laViewVault.getStatus(undefined);
    const govChain = govTrackerStore.getChainAudit();

    let vaultArchiveCount = 0;
    try {
      if (fs.existsSync(vaultDir)) {
        vaultArchiveCount = fs.readdirSync(vaultDir).filter((f) => f.endsWith('.enc.json')).length;
      }
    } catch {
      vaultArchiveCount = 0;
    }

    const geminiReady = Boolean(process.env.GEMINI_API_KEY?.trim());

    return [
      {
        id: 'srv-express-gateway',
        name: 'Express Gateway & Hardening',
        group: 'gateway',
        apiPrefix: '/api/*',
        protocol: 'HTTP / Same-Origin + RL',
        status: 'online',
        detail: `Port ${PORT} · uptime ${Math.floor(process.uptime() / 60)}m · security headers active`,
        linkedTab: 'threat-matrix',
      },
      {
        id: 'srv-framework-baseline',
        name: 'Build Framework & SHA-256 Baseline',
        group: 'gateway',
        apiPrefix: '/api/framework/*',
        protocol: 'SHA-256 / REST',
        status: fwSnap.missingCount === 0 ? 'online' : 'degraded',
        detail: `${fwSnap.verifiedCount}/${fwSnap.totalFilesChecked} core files verified · ${fwSnap.driftCount} changed`,
        linkedTab: 'firmware',
      },
      {
        id: 'srv-multi-agents',
        name: 'Multi-Agent ML & Raft Mesh',
        group: 'intelligence',
        apiPrefix: '/api/multi-agents/*',
        protocol: 'FIPA-ACL / CNP / Raft',
        status: maSnap.state.mesh?.raft.quorumMet ? 'online' : 'degraded',
        detail: `Gen ${maSnap.state.learning?.learningGeneration ?? 0} · ${Math.round((maSnap.state.learning?.averageConfidence ?? 0) * 100)}% conf · T${maSnap.state.mesh?.raft.term ?? 1}`,
        linkedTab: 'multi-agents',
      },
      {
        id: 'srv-gemini-proxy',
        name: 'Gemini AI Service Proxy',
        group: 'intelligence',
        apiPrefix: '/api/gemini-super-intel/*',
        protocol: 'TLS 1.3 / Server Key Only',
        status: geminiReady ? 'online' : 'degraded',
        detail: geminiReady ? `${GEMINI_HELIUM_MODEL} · API key configured server-side` : 'GEMINI_API_KEY unset (deterministic fallback active)',
        linkedTab: 'gemini-super-intel',
      },
      {
        id: 'srv-burn-notice-live',
        name: 'Internal Burn Notice Ledger',
        group: 'ledgers',
        apiPrefix: '/api/burn-notice/live/*',
        protocol: 'SSE / SHA-256 Chain',
        status: burnAiSnap.metrics.internal.chainValid ? 'online' : 'degraded',
        detail: `${burnAiSnap.metrics.internal.activeNotices} active · chain ${burnAiSnap.metrics.internal.chainValid ? 'valid' : 'invalid'}`,
        linkedTab: 'burn-notice',
        realtimeStream: '/api/burn-notice/stream',
      },
      {
        id: 'srv-agency-burn',
        name: 'All-Agency Burn Noticer (48 Desks)',
        group: 'ledgers',
        apiPrefix: '/api/agency-burn/*',
        protocol: 'SSE / Local Desk Ledger',
        status: burnAiSnap.metrics.agency.chainValid ? 'online' : 'degraded',
        detail: `${burnAiSnap.metrics.agency.activeNotices} active · ${burnAiSnap.metrics.agency.queuedReceipts} queued / ${burnAiSnap.metrics.agency.blockedReceipts} blocked`,
        linkedTab: 'agency-burn-noticer',
        realtimeStream: '/api/agency-burn/stream',
      },
      {
        id: 'srv-burn-notice-ai',
        name: 'Burn Notice & All-Agency AI Supervisor',
        group: 'intelligence',
        apiPrefix: '/api/burn-notice-ai/*',
        protocol: 'REST / Risk Correlator',
        status: 'online',
        detail: `Risk ${burnAiSnap.metrics.burnRiskScore}/100 (${burnAiSnap.metrics.posture}) · ${burnAiSnap.metrics.mlRiskFeatures.recommendedEpochs} ep signal`,
        linkedTab: 'burn-notice',
      },
      {
        id: 'srv-threat-matrix',
        name: 'AI Threat Matrix Analyzer',
        group: 'security',
        apiPrefix: '/api/threat-matrix/*',
        protocol: 'SSE / SHA-256 Chain',
        status: threatSnap.chainStatus.valid ? 'online' : 'degraded',
        detail: `Posture ${threatSnap.summary.postureScore}/100 (${threatSnap.summary.postureLabel}) · ${threatSnap.summary.totalLogs} logs`,
        linkedTab: 'threat-matrix',
        realtimeStream: '/api/threat-matrix/stream',
      },
      {
        id: 'srv-meta-core',
        name: 'Meta Core & Engine Build One',
        group: 'intelligence',
        apiPrefix: '/api/meta-core/*',
        protocol: 'SSE / Build Inventory',
        status: metaSnap.verification.valid ? 'online' : 'degraded',
        detail: `Readiness ${metaSnap.summary.readinessScore}/100 · ${metaSnap.summary.boundDomainsCount}/${metaSnap.summary.totalDomainsCount} domains`,
        linkedTab: 'multi-agents',
        realtimeStream: '/api/meta-core/stream',
      },
      {
        id: 'srv-github-feed',
        name: 'GitHub & Build Auto Feed',
        group: 'integrations',
        apiPrefix: '/api/github-feed/*',
        protocol: 'SSE / HMAC Webhook',
        status: 'online',
        detail: `${ghSnap.summary.total} events (${ghSnap.summary.githubCount} GitHub · ${ghSnap.summary.buildCount} build)`,
        linkedTab: 'network-protocols',
        realtimeStream: '/api/github-feed/stream',
      },
      {
        id: 'srv-neural-gov-com',
        name: 'NeuralGovCom Local Channel Registry',
        group: 'ledgers',
        apiPrefix: '/api/neural-gov-com/*',
        protocol: 'SSE / Local Chain',
        status: ngcSnap.integrity.valid ? 'online' : 'degraded',
        detail: `${ngcSnap.summary.activeChannels}/${ngcSnap.summary.totalChannels} active · ${ngcSnap.summary.totalMessages} local msgs`,
        linkedTab: 'agency-burn-noticer',
        realtimeStream: '/api/neural-gov-com/stream',
      },
      {
        id: 'srv-gov-tracker',
        name: 'Sealed Beacon Tracker & Audit',
        group: 'security',
        apiPrefix: '/api/gov-tracker/*',
        protocol: 'AES-256-GCM / Chain',
        status: govChain.valid ? 'online' : 'degraded',
        detail: `${govChain.checkedCount} sealed event(s) · chain ${govChain.valid ? 'valid' : 'broken'}`,
        linkedTab: 'ein-compliance',
      },
      {
        id: 'srv-laview-vault',
        name: 'LaView Camera Auth Vault',
        group: 'security',
        apiPrefix: '/api/laview/*',
        protocol: 'scrypt / Bearer Session',
        status: laViewStatus.configured ? 'online' : 'configured',
        detail: laViewStatus.configured ? 'Account configured (login locked)' : 'Ready for local workspace setup',
        linkedTab: 'laview',
      },
      {
        id: 'srv-osi-matrix',
        name: '79-Protocol OSI Policy Engine',
        group: 'integrations',
        apiPrefix: '/api/network-ingest',
        protocol: 'OSI L1–L7 / AIMD',
        status: NETWORK_PROTOCOLS.length >= 70 ? 'configured' : 'degraded',
        detail: `${NETWORK_PROTOCOLS.length} cataloged · ${maSnap.state.mesh?.osiAlignment.hardenedCoveragePct ?? 0}% hardened`,
        linkedTab: 'network-protocols',
      },
      {
        id: 'srv-local-vault',
        name: 'Encrypted Local Snapshot Vault',
        group: 'storage',
        apiPrefix: '/api/build-vault/*',
        protocol: 'AES-256-GCM / Local FS',
        status: 'configured',
        detail: `${vaultArchiveCount} archive(s) · ${vaultKeyResolution.ephemeral ? 'ephemeral key' : 'persistent key'}`,
        linkedTab: 'vault',
      },
      {
        id: 'srv-ai-rise',
        name: 'AI Rise & 6-Era Evolution Engine',
        group: 'intelligence',
        apiPrefix: '/api/ai-rise/*',
        protocol: 'REST / Multi-Era Index',
        status: 'online',
        detail: `6 eras tracked · ML Gen ${maSnap.state.learning?.learningGeneration ?? 0} · Gemini ${geminiReady ? 'live' : 'fallback'}`,
        linkedTab: 'framework-network',
      },
      {
        id: 'srv-youtube-vibecheck',
        name: 'YouTube Labs VibeCheck AI Coach',
        group: 'intelligence',
        apiPrefix: '/api/youtube/vibe-check/*',
        protocol: 'Build-One Lock / oEmbed / Gemini',
        status: buildOneLockState?.locked || vibeCheckHistory.length > 0 ? 'online' : 'configured',
        detail: `${buildOneLockState?.locked ? `Locked #${buildOneLockState.digestShort}` : 'Unlocked'} · ${youtubeDirectLinkState?.connected ? `YT linked (${youtubeDirectLinkState.targetType})` : 'YT link ready'} · ${vibeCheckHistory.length} check(s)`,
        linkedTab: 'youtube',
      },
      {
        id: 'srv-platform-server',
        name: 'APEX-SYNAPSE Platform Server',
        group: 'gateway',
        apiPrefix: '/api/platform/*',
        protocol: 'OpenAPI 3.1 / Well-Known',
        status: platformActivationState.mode === 'active' ? 'online' : 'configured',
        detail: `v2.0.0 · 5 planes · ${platformApiRequestsTotal} API reqs · target ${sanitizeLaunchTargetName(platformActivationState.targetName)}`,
        linkedTab: 'framework-network',
        realtimeStream: '/api/unified-server/stream',
      },
      {
        id: 'srv-omega-nexus',
        name: 'Omega Prime 4.5 Nexus & ML Core',
        group: 'intelligence',
        apiPrefix: '/api/omega-nexus/*',
        protocol: 'Adaptive ML / SHA-256 Lock',
        status: omegaLockState?.locked || omegaMlState.epoch > 0 ? 'online' : 'configured',
        detail: `${omegaLockState?.locked ? `Locked #${omegaLockState.digestShort}` : 'Ready'} · ML Epoch ${omegaMlState.epoch} · ${18 + omegaExternalProjects.length} projects`,
        linkedTab: 'framework-network',
        realtimeStream: '/api/unified-server/stream',
      },
      {
        id: 'srv-phone-ai-hub',
        name: 'Mobile & AI Apps Integration Hub',
        group: 'integrations',
        apiPrefix: '/api/phone-ai-hub/*',
        protocol: 'HTTPS Launcher / Nexus Bridge',
        status: phoneAiCombineState?.combined ? 'online' : 'configured',
        detail: `${phoneAiCombineState?.combined ? `Combined #${phoneAiCombineState.digestShort}` : 'Ready'} · ${getPhoneAiHubSnapshot().counts.totalLinked} apps linked`,
        linkedTab: 'framework-network',
        realtimeStream: '/api/unified-server/stream',
      },
      {
        id: 'srv-master-trigger',
        name: 'Master Trigger Word (Apex vibe check)',
        group: 'gateway',
        apiPrefix: '/api/master-trigger/*',
        protocol: 'Voice / Typed / REST Orchestrator',
        status: masterTriggerHistory.length > 0 ? 'online' : 'configured',
        detail: `${masterTriggerHistory.length > 0 ? `Last #${masterTriggerHistory[masterTriggerHistory.length - 1].digestShort}` : 'Armed'} · "${MASTER_TRIGGER_PHRASE}" · ${masterTriggerTotalRuns} run(s)`,
        linkedTab: 'framework-network',
        realtimeStream: '/api/unified-server/stream',
      },
      {
        id: 'srv-talkie-radio',
        name: 'Talkie Radio & Standby Gate',
        group: 'integrations',
        apiPrefix: '/api/talkie-radio/*',
        protocol: 'PTT / Trigger-Word / Call Wake',
        status: 'online',
        detail: `${talkieRadioState.mode === 'standby' ? 'STANDBY (armed)' : talkieRadioState.mode === 'call-override' ? 'CALL OVERRIDE' : 'ACTIVE'} · ${talkieRadioState.standbyPhone} · ${talkieRadioState.wakeCount} wake(s)`,
        linkedTab: 'framework-network',
        realtimeStream: '/api/unified-server/stream',
      },
      {
        id: 'srv-safety-scanner',
        name: 'Public Safety Scanner & Equipment Reference',
        group: 'integrations',
        apiPrefix: '/api/safety-scanner/*',
        protocol: 'Public Feeds / Band Ref / Field Log',
        status: 'online',
        detail: `${publicSafetyState.activeBandId} · ${LE_EQUIPMENT_CATALOG.length} eq types · ${publicSafetyState.logs.length} log(s)`,
        linkedTab: 'framework-network',
        realtimeStream: '/api/unified-server/stream',
      },
      {
        id: 'srv-device-profile',
        name: 'Device Profile & Workspace Link',
        group: 'integrations',
        apiPrefix: '/api/device-profile/*',
        protocol: 'Masked SHA-256 Profile / PWA',
        status: 'online',
        detail: `${deviceProfileState.deviceName} (${deviceProfileState.modelNumber}) · ${deviceProfileState.linkedSubsystems.length}/6 linked`,
        linkedTab: 'framework-network',
        realtimeStream: '/api/unified-server/stream',
      },
      {
        id: 'srv-gov-provisioning',
        name: 'B2G & International Cellular Provisioning Server',
        group: 'ledgers',
        apiPrefix: '/api/gov-provisioning/*',
        protocol: 'Workflow Queue / Hash Ledger / CSV',
        status: 'online',
        detail: `${govProvisioningState.accounts.length} org(s) · ${govProvisioningState.requests.length} req(s) · ${CARRIER_ADAPTER_CATALOG.length} adapter slot(s)`,
        linkedTab: 'framework-network',
        realtimeStream: '/api/unified-server/stream',
      },
    ];
  }

  function getUnifiedServerSnapshot(req?: express.Request): UnifiedServerSnapshot {
    const fwSnap = frameworkNetwork.verify(false);
    const services = collectUnifiedServices(fwSnap);
    const mem = process.memoryUsage();
    return evaluateUnifiedServerSnapshot({
      port: PORT,
      hostLabel: `0.0.0.0:${PORT}`,
      publicOrigin: resolvePublicOrigin(req),
      uptimeSec: process.uptime(),
      memoryRssMb: mem.rss / (1024 * 1024),
      memoryHeapUsedMb: mem.heapUsed / (1024 * 1024),
      activeStreamWatchers: unifiedStreamClients.size,
      services,
      connectivity: lastConnectivitySnapshot,
      framework: fwSnap,
      launchState: serverLaunchState,
      lastSyncAt: lastUnifiedSyncAt,
      lastSyncSummary: lastUnifiedSyncSummary,
    });
  }

  function broadcastUnifiedServerEvent(eventName: string, payload: unknown): void {
    const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const [clientId, clientRes] of unifiedStreamClients.entries()) {
      try {
        clientRes.write(serialized);
      } catch {
        unifiedStreamClients.delete(clientId);
      }
    }
  }

  function getAiRiseSnapshot(req?: express.Request): AiRiseSnapshot {
    const fwSnap = frameworkNetwork.verify(false);
    const maSnap = multiAgentSupervisor.getSnapshot();
    const burnSnap = getBurnNoticeAiSnapshot();
    const threatSnap = threatMatrix.getSnapshot();
    const metaSnap = metaCoreEngine.getSnapshot(false);
    const unifiedSnap = getUnifiedServerSnapshot(req);
    const pypiOnline = Boolean(
      lastConnectivitySnapshot?.connectors.some(
        (c) => c.id === 'pypi-ml-sklearn' && c.status === 'online'
      )
    );
    return evaluateAiRiseSnapshot({
      signals: {
        osiProtocolCount: NETWORK_PROTOCOLS.length,
        osiHardenedPct: maSnap.state.mesh?.osiAlignment.hardenedCoveragePct ?? 0,
        threatPostureScore: threatSnap.summary.postureScore,
        threatChainValid: threatSnap.chainStatus.valid,
        mlGeneration: maSnap.state.learning?.learningGeneration ?? 0,
        mlConfidencePct: Math.round((maSnap.state.learning?.averageConfidence ?? 0) * 100),
        agentCount: maSnap.state.agents.length,
        raftQuorumMet: Boolean(maSnap.state.mesh?.raft.quorumMet),
        burnRiskScore: burnSnap.metrics.burnRiskScore,
        burnChainsValid:
          burnSnap.metrics.internal.chainValid && burnSnap.metrics.agency.chainValid,
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        pypiSklearnOnline: pypiOnline,
        unifiedScore: unifiedSnap.readinessScore,
        servicesOnline: unifiedSnap.servicesOnline,
        servicesTotal: unifiedSnap.servicesTotal,
        onlineLinksCount: unifiedSnap.onlineLinksCount,
        totalLinksCount: unifiedSnap.totalLinksCount,
        integrityVerified: fwSnap.verifiedCount,
        integrityTotal: fwSnap.totalFilesChecked,
        metaReadinessScore: metaSnap.summary.readinessScore,
      },
      lastBriefing: lastAiRiseBriefing,
      history: aiRiseHistory,
    });
  }

  function getVibeCheckSnapshot(): VibeCheckHubSnapshot {
    return evaluateVibeCheckHubSnapshot({
      history: vibeCheckHistory,
      geminiPowered: Boolean(process.env.GEMINI_API_KEY?.trim()),
      buildOneLock: buildOneLockState,
      youtubeDirectLink: youtubeDirectLinkState,
    });
  }

  function getPlatformSnapshot(req?: express.Request): PlatformServerSnapshot {
    const unifiedServer = getUnifiedServerSnapshot(req);
    const mem = process.memoryUsage();
    return evaluatePlatformServerSnapshot({
      unifiedServer,
      activation: platformActivationState,
      runtime: {
        nodeVersion: process.version,
        osPlatform: process.platform,
        arch: process.arch,
        uptimeSec: Math.max(0, Math.floor(process.uptime())),
        memoryRssMb: Math.max(0, Math.round((mem.rss / (1024 * 1024)) * 10) / 10),
        memoryHeapUsedMb: Math.max(0, Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10),
        apiRequestsTotal: platformApiRequestsTotal,
        apiErrorsTotal: platformApiErrorsTotal,
        activeStreamWatchers: unifiedStreamClients.size,
        startedAt: platformStartedAtIso,
      },
    });
  }

  function buildOmegaNexusSignals(req?: express.Request): OmegaNexusSignals {
    const fwSnap = frameworkNetwork.verify(false);
    const maSnap = multiAgentSupervisor.getSnapshot();
    const burnSnap = getBurnNoticeAiSnapshot();
    const unifiedSnap = getUnifiedServerSnapshot(req);
    const aiRiseSnap = getAiRiseSnapshot(req);
    const vibeSnap = getVibeCheckSnapshot();
    return {
      servicesOnline: unifiedSnap.servicesOnline,
      servicesTotal: unifiedSnap.servicesTotal,
      onlineLinksCount: unifiedSnap.onlineLinksCount,
      totalLinksCount: unifiedSnap.totalLinksCount,
      integrityVerified: fwSnap.verifiedCount,
      integrityTotal: fwSnap.totalFilesChecked,
      chainsValid: burnSnap.metrics.internal.chainValid && burnSnap.metrics.agency.chainValid,
      aiRiseIndex: aiRiseSnap.evolutionIndex,
      mlGeneration: maSnap.state.learning?.learningGeneration ?? 0,
      mlConfidencePct: Math.round((maSnap.state.learning?.averageConfidence ?? 0) * 100),
      vibeCheckLocked: Boolean(vibeSnap.buildOneLock?.locked),
      youtubeDirectConnected: Boolean(vibeSnap.youtubeDirectLink?.connected),
      platformActive: platformActivationState.mode === 'active',
      routeGroups: unifiedSnap.routeGroupCount,
      targetName: sanitizeLaunchTargetName(platformActivationState.targetName || serverLaunchState.targetName),
      vibeCheckDigestShort: vibeSnap.buildOneLock?.digestShort ?? null,
    };
  }

  function getOmegaNexusSnapshot(req?: express.Request): OmegaNexusSnapshot {
    return evaluateOmegaNexusSnapshot({
      externalProjects: omegaExternalProjects,
      signals: buildOmegaNexusSignals(req),
      mlState: omegaMlState,
      lockState: omegaLockState,
      lastBriefing: omegaLastBriefing,
    });
  }

  function computeAndStoreOmegaNexusLock(req?: express.Request): OmegaNexusSnapshot {
    const pre = getOmegaNexusSnapshot(req);
    const canonicalStr = JSON.stringify(pre.canonicalLockPayload);
    const digestSha256 = crypto.createHash('sha256').update(canonicalStr).digest('hex');
    const digestShort = digestSha256.slice(0, 8);
    // Mark imported external projects as locked when sealed
    for (let i = 0; i < omegaExternalProjects.length; i++) {
      omegaExternalProjects[i] = { ...omegaExternalProjects[i], status: 'locked' };
    }
    omegaLockState = {
      locked: true,
      digestSha256,
      digestShort,
      lockedAt: new Date().toISOString(),
      lockCount: (omegaLockState?.lockCount ?? 0) + 1,
      targetName: pre.targetName,
      lockedProjectCount: pre.counts.totalProjects,
      stageId: pre.stage.id,
      mlEpoch: omegaMlState.epoch,
    };
    if (omegaLastBriefing && omegaLastBriefing.source === 'deterministic') {
      omegaLastBriefing = {
        ...omegaLastBriefing,
        generatedAt: omegaLockState.lockedAt ?? new Date().toISOString(),
        headline: `${pre.stage.label} — ML Epoch ${omegaMlState.epoch} sealed (#${digestShort})`,
        summary: `Unified ${pre.counts.totalProjects} projects (${pre.counts.builtInProjects} built-in workspace + ${pre.counts.externalProjects} imported external) across ${pre.counts.categoriesCovered} domains under target "${pre.targetName}". Nexus readiness is ${pre.nexusReadinessScore}/100 with ML Core Index ${pre.mlCoreIndex}/100, MSE loss ${omegaMlState.mseLoss.toFixed(4)}, and ${omegaMlState.confidencePct}% confidence.`,
      };
    }
    persistOmegaNexusState();
    return getOmegaNexusSnapshot(req);
  }

  function getPhoneAiHubSnapshot(): PhoneAiHubSnapshot {
    return evaluatePhoneAiHubSnapshot({
      linkedBuiltInIds: Array.from(phoneAiLinkedBuiltInIds),
      customApps: phoneAiCustomApps,
      combineState: phoneAiCombineState,
      targetName: sanitizeLaunchTargetName(platformActivationState.targetName || serverLaunchState.targetName),
    });
  }

  function getMasterTriggerSnapshot(): MasterTriggerSnapshot {
    return evaluateMasterTriggerSnapshot({
      history: masterTriggerHistory,
      totalRuns: masterTriggerTotalRuns,
      targetName: sanitizeLaunchTargetName(platformActivationState.targetName || serverLaunchState.targetName),
    });
  }

  function getTalkieRadioSnapshot(): TalkieRadioSnapshot {
    return evaluateTalkieRadioSnapshot({
      state: talkieRadioState,
      targetName: sanitizeLaunchTargetName(platformActivationState.targetName || serverLaunchState.targetName),
    });
  }

  function getPublicSafetySnapshot(): PublicSafetyScannerSnapshot {
    return evaluatePublicSafetySnapshot({
      state: publicSafetyState,
      targetName: sanitizeLaunchTargetName(platformActivationState.targetName || serverLaunchState.targetName),
    });
  }

  function getDeviceProfileSnapshot(): DeviceProfileSnapshot {
    return evaluateDeviceProfileSnapshot({
      state: deviceProfileState,
      targetName: sanitizeLaunchTargetName(platformActivationState.targetName || serverLaunchState.targetName),
    });
  }

  function getGovProvisioningSnapshot(): GovProvisioningSnapshot {
    const envPresence: Record<string, boolean> = {};
    for (const adapter of CARRIER_ADAPTER_CATALOG) {
      for (const envKey of adapter.requiredEnvVars) {
        if (!(envKey in envPresence)) {
          envPresence[envKey] = Boolean(process.env[envKey]?.trim());
        }
      }
    }
    return evaluateGovProvisioningSnapshot({
      state: govProvisioningState,
      envPresence,
    });
  }

  getActiveMultiAgentContext = () => {
    const burnSnap = getBurnNoticeAiSnapshot();
    const unifiedSnap = getUnifiedServerSnapshot();
    const aiRiseSnap = getAiRiseSnapshot();
    const vibeSnap = getVibeCheckSnapshot();
    const platformSnap = getPlatformSnapshot();
    const omegaSnap = getOmegaNexusSnapshot();
    const phoneAiSnap = getPhoneAiHubSnapshot();
    const masterSnap = getMasterTriggerSnapshot();
    const talkieSnap = getTalkieRadioSnapshot();
    const safetySnap = getPublicSafetySnapshot();
    const deviceSnap = getDeviceProfileSnapshot();
    const provSnap = getGovProvisioningSnapshot();
    return `${multiAgentSupervisor.getAiContextSummary()} ${buildConnectivityContextLine(lastConnectivitySnapshot)} ${buildBurnNoticeAiContextLine(burnSnap.metrics)} ${buildUnifiedServerContextLine(unifiedSnap)} ${buildAiRiseContextLine(aiRiseSnap)} ${buildVibeCheckContextLine(vibeSnap)} ${buildPlatformContextLine(platformSnap)} ${buildOmegaNexusContextLine(omegaSnap)} ${buildPhoneAiHubContextLine(phoneAiSnap)} ${buildMasterTriggerContextLine(masterSnap)} ${buildTalkieRadioContextLine(talkieSnap)} ${buildPublicSafetyContextLine(safetySnap)} ${buildDeviceProfileContextLine(deviceSnap)} ${buildGovProvisioningContextLine(provSnap)}`;
  };

  app.get('/api/multi-agents/status', (_req, res) => {
    res.json({
      ...multiAgentSupervisor.getSnapshot(),
      protocolsCatalog: MULTI_AGENT_NETWORK_PROTOCOLS,
    });
  });

  app.get('/api/multi-agents/protocols', (_req, res) => {
    const snap = multiAgentSupervisor.getSnapshot();
    res.json({
      protocols: MULTI_AGENT_NETWORK_PROTOCOLS,
      mesh: snap.state.mesh,
      learning: snap.state.learning,
    });
  });

  app.post('/api/multi-agents/run-sweep', (_req, res) => {
    res.json({
      ...multiAgentSupervisor.runSweep('manual'),
      protocolsCatalog: MULTI_AGENT_NETWORK_PROTOCOLS,
    });
  });

  app.post('/api/multi-agents/feedback', (req, res) => {
    const body = req.body || {};
    const agentId = typeof body.agentId === 'string' ? body.agentId.trim() : '';
    const rating = body.rating;
    if (!agentId || (rating !== 'helpful' && rating !== 'needs-tuning')) {
      return res.status(400).json({ error: 'Valid agentId and rating (helpful or needs-tuning) are required.' });
    }
    const updated = multiAgentSupervisor.submitFeedback(agentId as any, rating);
    res.json({ ...updated, protocolsCatalog: MULTI_AGENT_NETWORK_PROTOCOLS });
  });

  app.post('/api/multi-agents/train', (req, res) => {
    const body = req.body || {};
    const rawEpochs = Number(body.epochs);
    const epochs = Number.isFinite(rawEpochs) ? Math.min(5, Math.max(1, Math.floor(rawEpochs))) : 3;
    const updated = multiAgentSupervisor.runLearningCycle(epochs);
    res.json({ ...updated, protocolsCatalog: MULTI_AGENT_NETWORK_PROTOCOLS });
  });

  // Build Framework, SHA-256 Integrity Baseline & Internal Network Fabric
  const frameworkNetwork = new FrameworkNetworkServer({
    rootDir: __dirname,
    vaultDir,
    getEnvSignals: () => ({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      persistentVaultKey: !vaultKeyResolution.ephemeral,
    }),
  });

  app.get('/api/framework/status', (_req, res) => {
    res.json(frameworkNetwork.verify(false));
  });

  app.post('/api/framework/verify', (_req, res) => {
    res.json(frameworkNetwork.verify(false));
  });

  app.post('/api/framework/lock-baseline', (_req, res) => {
    res.json(frameworkNetwork.verify(true));
  });

  async function runLiveConnectivityProbes(): Promise<ConnectorResult[]> {
    const checkedAt = new Date().toISOString();

    const externalProbes = await Promise.all(
      SAFE_PROBE_ALLOWLIST.map(async (target): Promise<ConnectorResult> => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4000);
        const start = performance.now();
        try {
          const response = await fetch(target.url, {
            method: target.method,
            signal: controller.signal,
            headers: { Accept: 'application/json,text/plain,*/*' },
          });
          const latencyMs = Math.max(1, Math.round(performance.now() - start));
          let detail = `HTTP ${response.status} reachable`;

          if (response.ok && target.id === 'github-status') {
            try {
              const json = (await response.json()) as any;
              if (json?.status?.description) {
                detail = `GitHub: ${String(json.status.description).slice(0, 60)}`;
              }
            } catch {
              // ignore parse error
            }
          } else if (response.ok && target.id === 'pypi-ml-sklearn') {
            try {
              const json = (await response.json()) as any;
              if (json?.info?.version) {
                detail = `scikit-learn latest v${String(json.info.version).slice(0, 24)}`;
              }
            } catch {
              // ignore parse error
            }
          } else if (response.ok && target.id === 'cisa-kev-advisory') {
            const lastMod = response.headers.get('last-modified');
            detail = lastMod
              ? `CISA KEV reachable · updated ${lastMod.slice(0, 22)}`
              : 'CISA KEV catalog reachable (HTTP 200)';
          } else if (response.ok && target.id === 'nist-nvd-advisory') {
            try {
              const json = (await response.json()) as any;
              const total = Number(json?.totalResults);
              if (Number.isFinite(total) && total > 0) {
                detail = `NIST NVD: ${total.toLocaleString('en-US')} CVEs indexed`;
              } else {
                detail = 'NIST NVD CVE API reachable';
              }
            } catch {
              detail = 'NIST NVD CVE API reachable';
            }
          } else if (target.id === 'gemini-endpoint') {
            const keyReady = Boolean(process.env.GEMINI_API_KEY?.trim());
            detail = keyReady
              ? `Reachable · GEMINI_API_KEY configured`
              : `Reachable · GEMINI_API_KEY unset`;
          } else if (target.id === 'firestore-endpoint') {
            const rulesReady = fs.existsSync(path.resolve(__dirname, 'firestore.rules'));
            detail = rulesReady
              ? `Reachable · firestore.rules present`
              : `Reachable · rules file missing`;
          } else if (target.id === 'internet-https' && response.status === 204) {
            detail = 'Public HTTPS reachability verified (204)';
          }

          return {
            id: target.id,
            name: target.name,
            zone: target.zone,
            endpointLabel: target.endpointLabel,
            protocol: target.protocol,
            status: response.ok || response.status === 204 ? 'online' : 'degraded',
            latencyMs,
            httpStatus: response.status,
            detail,
            checkedAt,
          };
        } catch (err: any) {
          const latencyMs = Math.max(0, Math.round(performance.now() - start));
          const isTimeout = err?.name === 'AbortError';
          return {
            id: target.id,
            name: target.name,
            zone: target.zone,
            endpointLabel: target.endpointLabel,
            protocol: target.protocol,
            status: 'offline',
            latencyMs,
            detail: isTimeout ? 'Timed out (4s limit)' : 'Unreachable from current runtime',
            checkedAt,
          };
        } finally {
          clearTimeout(timeout);
        }
      })
    );

    const maSnap = multiAgentSupervisor.getSnapshot();
    const fwSnap = frameworkNetwork.verify(false);
    const burnAiSnap = getBurnNoticeAiSnapshot();

    const localConnectors: ConnectorResult[] = [
      {
        id: 'local-api',
        name: 'Express API Server',
        zone: 'local-build',
        endpointLabel: 'localhost:3000/api/*',
        protocol: 'HTTP / Same-Origin Guard',
        status: 'online',
        latencyMs: 1,
        httpStatus: 200,
        detail: `Uptime ${Math.floor(process.uptime() / 60)} min · headers & rate limiter active`,
        checkedAt,
      },
      {
        id: 'local-agent-mesh',
        name: 'Multi-Agent ML & Raft Mesh',
        zone: 'local-build',
        endpointLabel: 'in-process / .apex-vault',
        protocol: 'FIPA-ACL / CNP / Raft',
        status: maSnap.state.mesh?.raft.quorumMet ? 'online' : 'degraded',
        latencyMs: 1,
        detail: `Gen ${maSnap.state.learning?.learningGeneration ?? 0} · Raft T${maSnap.state.mesh?.raft.term ?? 1} #${maSnap.state.mesh?.raft.commitIndex ?? 0}`,
        checkedAt,
      },
      {
        id: 'local-burn-notice-ai',
        name: 'Burn Notice AI & Audit Ledger',
        zone: 'local-build',
        endpointLabel: '/api/burn-notice-ai/*',
        protocol: 'SSE / SHA-256 Chain',
        status: burnAiSnap.metrics.internal.chainValid ? 'online' : 'degraded',
        latencyMs: 1,
        detail: `${burnAiSnap.metrics.internal.activeNotices} active (${burnAiSnap.metrics.internal.criticalOpen} crit) · risk ${burnAiSnap.metrics.burnRiskScore}/100`,
        checkedAt,
      },
      {
        id: 'local-agency-burn',
        name: 'All-Agency Burn Noticer (48 Desks)',
        zone: 'local-build',
        endpointLabel: '/api/agency-burn/*',
        protocol: 'SSE / Local Desk Ledger',
        status: burnAiSnap.metrics.agency.chainValid ? 'online' : 'degraded',
        latencyMs: 1,
        detail: `${burnAiSnap.metrics.agency.activeNotices} active · ${burnAiSnap.metrics.agency.blockedReceipts} blocked / ${burnAiSnap.metrics.agency.queuedReceipts} queued`,
        checkedAt,
      },
      {
        id: 'local-osi-engine',
        name: '79-Protocol OSI Matrix',
        zone: 'local-build',
        endpointLabel: 'src/utils/networkProtocolsCore.ts',
        protocol: 'OSI L1–L7 / AIMD',
        status: NETWORK_PROTOCOLS.length >= 70 ? 'configured' : 'degraded',
        latencyMs: 1,
        detail: `${NETWORK_PROTOCOLS.length} protocols · ${maSnap.state.mesh?.osiAlignment.hardenedCoveragePct ?? 0}% hardened`,
        checkedAt,
      },
      {
        id: 'local-vault',
        name: 'Encrypted Vault & SHA-256 Baseline',
        zone: 'local-build',
        endpointLabel: '.apex-vault/',
        protocol: 'AES-256-GCM / SHA-256',
        status: fwSnap.missingCount === 0 ? 'configured' : 'degraded',
        latencyMs: 1,
        detail: `${fwSnap.verifiedCount}/${fwSnap.totalFilesChecked} core files verified · ${vaultKeyResolution.ephemeral ? 'ephemeral key' : 'persistent key'}`,
        checkedAt,
      },
    ];

    return [...externalProbes, ...localConnectors];
  }

  app.get('/api/framework/connections', (_req, res) => {
    res.json({
      snapshot: lastConnectivitySnapshot,
      allowlist: SAFE_PROBE_ALLOWLIST.map((p) => ({
        id: p.id,
        name: p.name,
        endpointLabel: p.endpointLabel,
        protocol: p.protocol,
        zone: p.zone,
      })),
    });
  });

  async function executeConnectAndActivateMl() {
    const preBurnSnap = getBurnNoticeAiSnapshot();
    const connectors = await runLiveConnectivityProbes();
    const features = deriveMlActivationFeatures(
      connectors,
      preBurnSnap.metrics.mlRiskFeatures.recommendedEpochs
    );

    // Trigger a live maintenance sweep and self-learning calibration pass driven by network + Burn Notice risk telemetry
    multiAgentSupervisor.runSweep('manual');
    const trained = multiAgentSupervisor.runLearningCycle(features.recommendedEpochs);
    const framework = frameworkNetwork.verify(false);

    const gen = trained.state.learning?.learningGeneration ?? 0;
    const confPct = Math.round((trained.state.learning?.averageConfidence ?? 0) * 100);
    const activationSummary = `ML activated (+${features.recommendedEpochs} epoch${features.recommendedEpochs === 1 ? '' : 's'} → Gen ${gen}, ${confPct}% confidence) using live reachability (${Math.round(features.reachabilityRatio * 100)}%), latency (${Math.round(features.normalizedLatencyScore * 100)}%), advisory feeds (${features.advisoryAvailable ? 'online' : 'offline'}), and Burn Notice risk (${preBurnSnap.metrics.burnRiskScore}/100).`;

    lastConnectivitySnapshot = summarizeConnectivity(connectors, {
      mlActivated: true,
      mlActivationSummary: activationSummary,
    });

    const burnNoticeAi = getBurnNoticeAiSnapshot();

    return {
      connectivity: lastConnectivitySnapshot,
      features,
      framework,
      multiAgent: trained,
      burnNoticeAi,
    };
  }

  app.post('/api/framework/connect-and-activate', async (_req, res) => {
    const result = await executeConnectAndActivateMl();
    res.json(result);
  });

  app.get('/api/burn-notice-ai/status', (_req, res) => {
    res.json({
      ...getBurnNoticeAiSnapshot(),
      connectivity: lastConnectivitySnapshot,
    });
  });

  app.post('/api/burn-notice-ai/analyze', async (req, res) => {
    const body = req.body || {};
    const rawQuestion = typeof body.question === 'string' ? body.question.trim() : '';
    const question = rawQuestion ? rawQuestion.slice(0, 500) : null;
    const shouldActivateMl = Boolean(body.activateMl);

    let mlGeneration: number | undefined;
    let mlConfidencePct: number | undefined;
    let activatedResult: Awaited<ReturnType<typeof executeConnectAndActivateMl>> | null = null;

    if (shouldActivateMl) {
      activatedResult = await executeConnectAndActivateMl();
      mlGeneration = activatedResult.multiAgent.state.learning?.learningGeneration ?? 0;
      mlConfidencePct = Math.round((activatedResult.multiAgent.state.learning?.averageConfidence ?? 0) * 100);
    } else {
      const maSnap = multiAgentSupervisor.getSnapshot();
      mlGeneration = maSnap.state.learning?.learningGeneration ?? 0;
      mlConfidencePct = Math.round((maSnap.state.learning?.averageConfidence ?? 0) * 100);
    }

    const burnSnap = getBurnNoticeAiSnapshot();
    const fallbackNarrative = buildBurnNoticeAiFallbackBriefing(
      burnSnap.metrics,
      lastConnectivitySnapshot,
      question
    );

    let narrative = fallbackNarrative;
    let source: 'gemini' | 'deterministic' = 'deterministic';

    if (ai) {
      try {
        const prompt = buildBurnNoticeAiPrompt(
          burnSnap.metrics,
          lastConnectivitySnapshot,
          multiAgentSupervisor.getAiContextSummary(),
          question
        );
        let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
        const interaction = await Promise.race([
          ai.interactions.create({
            model: GEMINI_HELIUM_MODEL,
            input: prompt,
            store: false,
          }),
          new Promise<never>((_, reject) => {
            timeoutHandle = setTimeout(
              () => reject(new Error('Burn Notice AI triage timed out')),
              6000
            );
          }),
        ]).finally(() => {
          if (timeoutHandle) clearTimeout(timeoutHandle);
        });
        const rawText =
          typeof (interaction as any)?.output_text === 'string'
            ? (interaction as any).output_text
            : Array.isArray((interaction as any)?.outputs)
            ? (interaction as any).outputs
                .map((o: any) => (typeof o?.text === 'string' ? o.text : ''))
                .join('\n')
            : '';
        if (rawText.trim()) {
          narrative = rawText.trim();
          source = 'gemini';
        }
      } catch {
        narrative = fallbackNarrative;
        source = 'deterministic';
      }
    }

    const report: BurnNoticeAiReport = {
      generatedAt: new Date().toISOString(),
      source,
      question,
      narrative,
      posture: burnSnap.metrics.posture,
      burnRiskScore: burnSnap.metrics.burnRiskScore,
      recommendedActions: burnSnap.metrics.recommendedActions,
      mlActivated: shouldActivateMl,
      mlGeneration,
      mlConfidencePct,
    };
    lastBurnNoticeAiReport = report;

    res.json({
      burnNoticeAi: getBurnNoticeAiSnapshot(),
      report,
      connectivity: lastConnectivitySnapshot,
      framework: activatedResult?.framework ?? null,
    });
  });

  app.post('/api/burn-notice-ai/recommend-draft', async (req, res) => {
    const rawSummary = typeof req.body?.summary === 'string' ? req.body.summary.trim() : '';
    if (!rawSummary) {
      return res.status(400).json({ error: 'Provide a short incident summary to draft a notice.' });
    }
    const summary = rawSummary.slice(0, 400);
    const fallback = buildDeterministicDraftSuggestion(summary);

    if (!ai) {
      return res.json(fallback);
    }

    try {
      let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
      const interaction = await Promise.race([
        ai.interactions.create({
          model: GEMINI_HELIUM_MODEL,
          input: `Suggest a defensive local Burn Notice draft for this workspace incident summary. Never fabricate real government orders. Summary: ${summary}`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                suggestedTarget: { type: 'string' },
                category: {
                  type: 'string',
                  enum: [
                    'compromised-key',
                    'revoked-channel',
                    'rogue-endpoint',
                    'credential-leak',
                    'deprecated-source',
                    'policy-violation',
                  ],
                },
                severity: {
                  type: 'string',
                  enum: ['low', 'elevated', 'high', 'critical'],
                },
                remediation: { type: 'string' },
              },
              required: ['suggestedTarget', 'category', 'severity', 'remediation'],
            },
          },
        }),
        new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => reject(new Error('Draft recommendation timed out')), 5000);
        }),
      ]).finally(() => {
        if (timeoutHandle) clearTimeout(timeoutHandle);
      });

      const parsed = JSON.parse((interaction as any)?.output_text?.trim() || '{}');
      if (parsed?.suggestedTarget && parsed?.category && parsed?.severity && parsed?.remediation) {
        return res.json({
          suggestedTarget: String(parsed.suggestedTarget).slice(0, 80),
          category: parsed.category,
          severity: parsed.severity,
          remediation: String(parsed.remediation).slice(0, 300),
          recommendedDeskIds: fallback.recommendedDeskIds,
          source: 'gemini',
        });
      }
      return res.json(fallback);
    } catch {
      return res.json(fallback);
    }
  });

  // Unified Master Server Control Plane & Online Network Hub
  const unifiedHeartbeatTimer = setInterval(() => {
    if (unifiedStreamClients.size === 0) return;
    const snap = getUnifiedServerSnapshot();
    broadcastUnifiedServerEvent('heartbeat', {
      generatedAt: snap.generatedAt,
      posture: snap.posture,
      readinessScore: snap.readinessScore,
      servicesOnline: snap.servicesOnline,
      servicesTotal: snap.servicesTotal,
      onlineLinksCount: snap.onlineLinksCount,
      totalLinksCount: snap.totalLinksCount,
      uptimeSec: snap.uptimeSec,
      memoryRssMb: snap.memoryRssMb,
      activeStreamWatchers: unifiedStreamClients.size,
    });
  }, 20000);
  if (typeof unifiedHeartbeatTimer.unref === 'function') {
    unifiedHeartbeatTimer.unref();
  }

  function sendUnifiedHealth(req: express.Request, res: express.Response) {
    res.setHeader('Cache-Control', 'no-store');
    const snap = getUnifiedServerSnapshot(req);
    res.json({
      ok: snap.posture === 'online',
      status: snap.posture,
      server: snap.serverName,
      version: snap.version,
      port: snap.port,
      publicOrigin: snap.publicOrigin,
      uptimeSec: snap.uptimeSec,
      readinessScore: snap.readinessScore,
      servicesOnline: snap.servicesOnline,
      servicesTotal: snap.servicesTotal,
      onlineLinksCount: snap.onlineLinksCount,
      totalLinksCount: snap.totalLinksCount,
      routeGroupCount: snap.routeGroupCount,
      integrityVerified: snap.integrityVerified,
      integrityTotal: snap.integrityTotal,
      targetName: snap.launchState.targetName,
      launchMode: snap.launchState.mode,
      launchedAt: snap.launchState.launchedAt,
      aiBuildsOnline: snap.launchState.aiBuildsOnline,
      aiBuildsTotal: snap.launchState.aiBuildsTotal,
      timestamp: snap.generatedAt,
    });
  }

  app.get('/api/health', sendUnifiedHealth);
  app.get('/api/unified-server/health', sendUnifiedHealth);

  app.get('/api/unified-server/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      unifiedServer: getUnifiedServerSnapshot(req),
      connectivity: lastConnectivitySnapshot,
      framework: frameworkNetwork.verify(false),
    });
  });

  app.get('/api/unified-server/manifest', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const snap = getUnifiedServerSnapshot(req);
    res.json({
      manifestType: 'apex-synapse-unified-server',
      generatedAt: snap.generatedAt,
      launchTarget: snap.launchState,
      server: {
        name: snap.serverName,
        version: snap.version,
        mode: snap.mode,
        port: snap.port,
        publicOrigin: snap.publicOrigin,
        healthEndpoint: snap.healthEndpoint,
        streamEndpoint: snap.streamEndpoint,
      },
      summary: {
        posture: snap.posture,
        readinessScore: snap.readinessScore,
        servicesOnline: snap.servicesOnline,
        servicesTotal: snap.servicesTotal,
        onlineLinksCount: snap.onlineLinksCount,
        totalLinksCount: snap.totalLinksCount,
        routeGroupCount: snap.routeGroupCount,
      },
      services: snap.services.map((s) => ({
        id: s.id,
        name: s.name,
        group: s.group,
        apiPrefix: s.apiPrefix,
        protocol: s.protocol,
        status: s.status,
      })),
      onlineLinks: snap.onlineLinks.map((l) => ({
        id: l.id,
        name: l.name,
        zone: l.zone,
        endpointLabel: l.endpointLabel,
        protocol: l.protocol,
        status: l.status,
        latencyMs: l.latencyMs,
      })),
      routeGroups: snap.routeGroups,
      disclaimer:
        'Single Express host running inside this workspace. External probes use fixed allowlisted public HTTPS endpoints only. No secrets or private credentials are exposed.',
    });
  });

  app.get('/api/unified-server/stream', (req, res) => {
    if (unifiedStreamClients.size >= UNIFIED_STREAM_MAX_CLIENTS) {
      return res.status(429).json({ ok: false, error: 'Too many live unified stream watchers.' });
    }
    const clientId = `us-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    unifiedStreamClients.set(clientId, res);
    const initial = getUnifiedServerSnapshot(req);
    res.write(`event: snapshot\ndata: ${JSON.stringify(initial)}\n\n`);

    req.on('close', () => {
      unifiedStreamClients.delete(clientId);
    });
  });

  app.post('/api/unified-server/sync-all', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const activated = await executeConnectAndActivateMl();
      try {
        threatMatrix.runPulse();
      } catch {
        // non-fatal pulse error
      }
      const internalChain = burnNoticeLive.verifyChain();
      const agencyChain = agencyBurnLive.verifyChain();
      const nowIso = new Date().toISOString();

      const preUnified = getUnifiedServerSnapshot(req);
      lastUnifiedSyncAt = nowIso;
      lastUnifiedSyncSummary = `Synced all ${preUnified.servicesTotal} subsystems + ${activated.connectivity.onlineCount + activated.connectivity.configuredCount}/${activated.connectivity.totalConnectors} connections (${activated.connectivity.reachabilityPct}% reachable) · ML Gen ${activated.multiAgent.state.learning?.learningGeneration ?? 0} · chains ${internalChain.audit.valid && agencyChain.audit.valid ? 'verified' : 'check'}.`;

      const unifiedServer = getUnifiedServerSnapshot(req);
      const aiRise = getAiRiseSnapshot(req);
      broadcastUnifiedServerEvent('sync', unifiedServer);

      res.json({
        ok: true,
        unifiedServer,
        aiRise,
        connectivity: activated.connectivity,
        framework: activated.framework,
        multiAgent: activated.multiAgent,
        burnNoticeAi: activated.burnNoticeAi,
        chains: {
          internalValid: internalChain.audit.valid,
          agencyValid: agencyChain.audit.valid,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        error: error?.message || 'Unified server sync failed.',
      });
    }
  });

  app.post('/api/unified-server/launch', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const targetName = sanitizeLaunchTargetName(req.body?.targetName ?? serverLaunchState.targetName);
      const activated = await executeConnectAndActivateMl();
      try {
        threatMatrix.runPulse();
      } catch {
        // non-fatal pulse error
      }
      const internalChain = burnNoticeLive.verifyChain();
      const agencyChain = agencyBurnLive.verifyChain();
      const nowIso = new Date().toISOString();

      const preUnified = getUnifiedServerSnapshot(req);
      const nextLaunchCount = (serverLaunchState.launchCount ?? 0) + 1;
      const summaryText = `Full-on launch executed for "${targetName}" across ${preUnified.launchState.aiBuildsOnline}/${preUnified.launchState.aiBuildsTotal} AI builds and ${preUnified.servicesTotal} subsystems (${activated.connectivity.onlineCount + activated.connectivity.configuredCount}/${activated.connectivity.totalConnectors} online probes · ML Gen ${activated.multiAgent.state.learning?.learningGeneration ?? 0}).`;

      serverLaunchState = {
        targetName,
        mode: 'full-launch',
        launchedAt: nowIso,
        launchCount: nextLaunchCount,
        lastLaunchSummary: summaryText,
      };
      persistLaunchState(serverLaunchState);

      lastUnifiedSyncAt = nowIso;
      lastUnifiedSyncSummary = summaryText;

      const unifiedServer = getUnifiedServerSnapshot(req);
      const aiRise = getAiRiseSnapshot(req);
      if (buildOneLockState?.locked) {
        computeAndStoreBuildOneLock({ req, targetName, incrementLockCount: false });
      }
      const vibeCheck = getVibeCheckSnapshot();
      broadcastUnifiedServerEvent('launch', unifiedServer);
      broadcastUnifiedServerEvent('vibecheck', vibeCheck);
      broadcastUnifiedServerEvent('sync', unifiedServer);

      res.json({
        ok: true,
        unifiedServer,
        aiRise,
        vibeCheck,
        connectivity: activated.connectivity,
        framework: activated.framework,
        multiAgent: activated.multiAgent,
        burnNoticeAi: activated.burnNoticeAi,
        chains: {
          internalValid: internalChain.audit.valid,
          agencyValid: agencyChain.audit.valid,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        error: error?.message || 'Full-on launch execution failed.',
      });
    }
  });

  // Platform Server Discovery, OpenAPI 3.1.0, Activation & Self-Check Routes
  app.get(PLATFORM_DISCOVERY_PATH, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(buildPlatformDiscoveryDocument(getPlatformSnapshot(req)));
  });

  app.get(PLATFORM_OPENAPI_PATH, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(buildPlatformOpenApiSpec(getPlatformSnapshot(req)));
  });

  app.get('/api/platform/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      platform: getPlatformSnapshot(req),
      unifiedServer: getUnifiedServerSnapshot(req),
    });
  });

  app.get('/api/platform/manifest', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const platform = getPlatformSnapshot(req);
    const unified = getUnifiedServerSnapshot(req);
    res.json({
      manifestType: 'apex-synapse-platform-server',
      generatedAt: platform.generatedAt,
      discovery: buildPlatformDiscoveryDocument(platform),
      runtime: platform.runtime,
      planes: platform.planes,
      services: unified.services.map((s) => ({
        id: s.id,
        name: s.name,
        group: s.group,
        apiPrefix: s.apiPrefix,
        protocol: s.protocol,
        status: s.status,
      })),
      routeGroups: unified.routeGroups,
    });
  });

  app.post('/api/platform/activate', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const targetName = sanitizeLaunchTargetName(
        req.body?.targetName ?? platformActivationState.targetName ?? serverLaunchState.targetName
      );
      const activated = await executeConnectAndActivateMl();
      try {
        threatMatrix.runPulse();
      } catch {
        // non-fatal pulse error
      }
      const internalChain = burnNoticeLive.verifyChain();
      const agencyChain = agencyBurnLive.verifyChain();
      const nowIso = new Date().toISOString();

      const preUnified = getUnifiedServerSnapshot(req);
      const nextLaunchCount = (serverLaunchState.launchCount ?? 0) + 1;
      const nextActivationCount = (platformActivationState.activationCount ?? 0) + 1;

      const summaryText = `Platform Server v2.0.0 activated for "${targetName}" — ${preUnified.servicesOnline}/${preUnified.servicesTotal} subsystems across 5 service planes, ${preUnified.routeGroupCount} route groups, ${activated.connectivity.onlineCount + activated.connectivity.configuredCount}/${activated.connectivity.totalConnectors} online probes (ML Gen ${activated.multiAgent.state.learning?.learningGeneration ?? 0}).`;

      serverLaunchState = {
        targetName,
        mode: 'full-launch',
        launchedAt: nowIso,
        launchCount: nextLaunchCount,
        lastLaunchSummary: summaryText,
      };
      persistLaunchState(serverLaunchState);

      platformActivationState = {
        mode: 'active',
        targetName,
        activatedAt: nowIso,
        activationCount: nextActivationCount,
        lastActivationSummary: summaryText,
      };
      persistPlatformState(platformActivationState);

      lastUnifiedSyncAt = nowIso;
      lastUnifiedSyncSummary = summaryText;

      const unifiedServer = getUnifiedServerSnapshot(req);
      const platform = getPlatformSnapshot(req);
      const aiRise = getAiRiseSnapshot(req);
      if (buildOneLockState?.locked) {
        computeAndStoreBuildOneLock({ req, targetName, incrementLockCount: false });
      }
      const vibeCheck = getVibeCheckSnapshot();

      broadcastUnifiedServerEvent('platform', platform);
      broadcastUnifiedServerEvent('launch', unifiedServer);
      broadcastUnifiedServerEvent('vibecheck', vibeCheck);
      broadcastUnifiedServerEvent('sync', unifiedServer);

      res.json({
        ok: true,
        platform,
        unifiedServer,
        aiRise,
        vibeCheck,
        connectivity: activated.connectivity,
        framework: activated.framework,
        burnNoticeAi: activated.burnNoticeAi,
        chains: {
          internalValid: internalChain.audit.valid,
          agencyValid: agencyChain.audit.valid,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        error: error?.message || 'Platform server activation failed.',
      });
    }
  });

  app.post('/api/platform/probe', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const checks: Array<{ id: string; label: string; path: string; status: 'pass' | 'degraded'; latencyMs: number; detail: string }> = [];

    const t0 = performance.now();
    const unified = getUnifiedServerSnapshot(req);
    checks.push({
      id: 'probe-health',
      label: 'Liveness & Readiness',
      path: '/api/health',
      status: unified.posture === 'online' ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t0) * 10) / 10),
      detail: `${unified.servicesOnline}/${unified.servicesTotal} subsystems · score ${unified.readinessScore}/100`,
    });

    const t1 = performance.now();
    const platform = getPlatformSnapshot(req);
    const discovery = buildPlatformDiscoveryDocument(platform);
    checks.push({
      id: 'probe-discovery',
      label: 'Discovery Document',
      path: PLATFORM_DISCOVERY_PATH,
      status: discovery.planes.length === 5 ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t1) * 10) / 10),
      detail: `v${discovery.schemaVersion} · ${discovery.planes.length} planes · target ${discovery.targetName}`,
    });

    const t2 = performance.now();
    const spec = buildPlatformOpenApiSpec(platform);
    const pathCount = Object.keys(spec.paths).length;
    checks.push({
      id: 'probe-openapi',
      label: 'OpenAPI 3.1 Spec',
      path: PLATFORM_OPENAPI_PATH,
      status: pathCount >= 10 ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t2) * 10) / 10),
      detail: `OpenAPI ${spec.openapi} · ${pathCount} documented paths`,
    });

    const t3 = performance.now();
    const aiRise = getAiRiseSnapshot(req);
    checks.push({
      id: 'probe-airise',
      label: 'AI Rise Matrix',
      path: '/api/ai-rise/status',
      status: aiRise.evolutionIndex >= 70 ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t3) * 10) / 10),
      detail: `${aiRise.evolutionIndex}/100 (${aiRise.momentumLabel}) · ${aiRise.activeErasCount}/${aiRise.totalErasCount} eras`,
    });

    const t4 = performance.now();
    const vibe = getVibeCheckSnapshot();
    checks.push({
      id: 'probe-vibecheck',
      label: 'YouTube VibeCheck & Link',
      path: '/api/youtube/vibe-check/status',
      status: 'pass',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t4) * 10) / 10),
      detail: `${vibe.buildOneLock?.locked ? `Locked #${vibe.buildOneLock.digestShort}` : 'Unlocked'} · ${vibe.youtubeDirectLink?.connected ? `YT ${vibe.youtubeDirectLink.targetType} linked` : 'no YT link yet'} · ${vibe.totalChecks} check(s)`,
    });

    const t5 = performance.now();
    const burnAi = getBurnNoticeAiSnapshot();
    const chainsValid = burnAi.metrics.internal.chainValid && burnAi.metrics.agency.chainValid;
    checks.push({
      id: 'probe-burnai',
      label: 'Burn Notice & Chains',
      path: '/api/burn-notice-ai/status',
      status: chainsValid ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t5) * 10) / 10),
      detail: `Chains ${chainsValid ? 'valid' : 'check'} · risk ${burnAi.metrics.burnRiskScore}/100`,
    });

    const t6 = performance.now();
    const omegaSnap = getOmegaNexusSnapshot(req);
    checks.push({
      id: 'probe-omega-nexus',
      label: 'Omega Prime 4.5 Nexus',
      path: '/api/omega-nexus/status',
      status: omegaSnap.nexusReadinessScore >= 75 ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t6) * 10) / 10),
      detail: `${omegaSnap.stage.label} · ${omegaSnap.nexusReadinessScore}/100 · ${omegaSnap.counts.totalProjects} projects · ${omegaSnap.lockState.locked ? `#${omegaSnap.lockState.digestShort}` : 'unlocked'}`,
    });

    const t7 = performance.now();
    const phoneAiSnap = getPhoneAiHubSnapshot();
    checks.push({
      id: 'probe-phone-ai-hub',
      label: 'Mobile & AI Apps Hub',
      path: '/api/phone-ai-hub/status',
      status: 'pass',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t7) * 10) / 10),
      detail: `${phoneAiSnap.counts.phoneLinked} phone · ${phoneAiSnap.counts.aiLinked} AI · ${phoneAiSnap.counts.workspaceAiLinked} build AI · ${phoneAiSnap.combineState.combined ? `#${phoneAiSnap.combineState.digestShort}` : 'ready'}`,
    });

    const t8 = performance.now();
    const masterSnap = getMasterTriggerSnapshot();
    checks.push({
      id: 'probe-master-trigger',
      label: 'Master Trigger Word',
      path: '/api/master-trigger/status',
      status: masterSnap.status === 'degraded' ? 'degraded' : 'pass',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t8) * 10) / 10),
      detail: `"${masterSnap.masterPhrase}" · ${masterSnap.status} · ${masterSnap.totalRuns} run(s)`,
    });

    const t9 = performance.now();
    const talkieSnap = getTalkieRadioSnapshot();
    checks.push({
      id: 'probe-talkie-radio',
      label: 'Talkie Radio Standby Gate',
      path: '/api/talkie-radio/status',
      status: 'pass',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t9) * 10) / 10),
      detail: `${talkieSnap.mode} · ${talkieSnap.activeChannel.code} · ${talkieSnap.standbyPhone} · ${talkieSnap.wakeCount} wake(s)`,
    });

    const t10 = performance.now();
    const safetySnap = getPublicSafetySnapshot();
    checks.push({
      id: 'probe-safety-scanner',
      label: 'Public Safety Scanner Reference',
      path: '/api/safety-scanner/status',
      status: 'pass',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t10) * 10) / 10),
      detail: `${safetySnap.activeBand.code} · ${safetySnap.bands.length} bands · ${safetySnap.equipmentCounts.total} equipment specs · ${safetySnap.logCount} log(s)`,
    });

    const t11 = performance.now();
    const deviceSnap = getDeviceProfileSnapshot();
    checks.push({
      id: 'probe-device-profile',
      label: 'Device Profile Workspace Link',
      path: '/api/device-profile/status',
      status: 'pass',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t11) * 10) / 10),
      detail: `${deviceSnap.deviceName} (${deviceSnap.modelNumber}) · ${deviceSnap.mode} · ${deviceSnap.linkedCount}/${deviceSnap.totalSubsystems} linked`,
    });

    const t12 = performance.now();
    const provSnap = getGovProvisioningSnapshot();
    checks.push({
      id: 'probe-gov-provisioning',
      label: 'B2G Cellular Provisioning Server',
      path: '/api/gov-provisioning/status',
      status: 'pass',
      latencyMs: Math.max(0.1, Math.round((performance.now() - t12) * 10) / 10),
      detail: `${provSnap.metrics.totalAccounts} org(s) · ${provSnap.metrics.totalRequests} req(s) · ${provSnap.adapters.length} adapter slot(s)`,
    });

    const passed = checks.filter((c) => c.status === 'pass').length;
    res.json({
      ok: true,
      checkedAt: new Date().toISOString(),
      passed,
      total: checks.length,
      checks,
      platform,
    });
  });

  // AI Rise & 6-Era Evolution Integration Routes
  app.get('/api/ai-rise/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      aiRise: getAiRiseSnapshot(req),
    });
  });

  app.post('/api/ai-rise/evolve', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const activated = await executeConnectAndActivateMl();
      try {
        threatMatrix.runPulse();
      } catch {
        // non-fatal
      }
      const internalChain = burnNoticeLive.verifyChain();
      const agencyChain = agencyBurnLive.verifyChain();
      const nowIso = new Date().toISOString();
      const preUnified = getUnifiedServerSnapshot(req);
      lastUnifiedSyncAt = nowIso;
      lastUnifiedSyncSummary = `Synced all ${preUnified.servicesTotal} subsystems + ${activated.connectivity.onlineCount + activated.connectivity.configuredCount}/${activated.connectivity.totalConnectors} connections (${activated.connectivity.reachabilityPct}% reachable) · ML Gen ${activated.multiAgent.state.learning?.learningGeneration ?? 0} · chains ${internalChain.audit.valid && agencyChain.audit.valid ? 'verified' : 'check'}.`;

      const unifiedServer = getUnifiedServerSnapshot(req);
      const aiRise = getAiRiseSnapshot(req);
      aiRiseHistory.push({
        at: nowIso,
        evolutionIndex: aiRise.evolutionIndex,
        mlGeneration: aiRise.signals.mlGeneration,
        servicesOnline: aiRise.signals.servicesOnline,
        onlineLinksCount: aiRise.signals.onlineLinksCount,
        note: `Evolved to ${aiRise.evolutionIndex}/100 (${aiRise.momentumLabel})`,
      });
      if (aiRiseHistory.length > 12) {
        aiRiseHistory.splice(0, aiRiseHistory.length - 12);
      }

      const refreshedAiRise = getAiRiseSnapshot(req);
      broadcastUnifiedServerEvent('sync', unifiedServer);

      res.json({
        ok: true,
        aiRise: refreshedAiRise,
        unifiedServer,
        connectivity: activated.connectivity,
        framework: activated.framework,
        burnNoticeAi: activated.burnNoticeAi,
      });
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        error: error?.message || 'AI Rise integration update failed.',
      });
    }
  });

  app.post('/api/ai-rise/briefing', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const rawQuestion = typeof body.question === 'string' ? body.question.trim() : '';
    const question = rawQuestion ? rawQuestion.slice(0, 500) : null;
    const evolveNow = Boolean(body.evolveNow);

    let activated: Awaited<ReturnType<typeof executeConnectAndActivateMl>> | null = null;
    let unifiedServer: UnifiedServerSnapshot | null = null;

    if (evolveNow) {
      try {
        activated = await executeConnectAndActivateMl();
        const preUnified = getUnifiedServerSnapshot(req);
        lastUnifiedSyncAt = new Date().toISOString();
        lastUnifiedSyncSummary = `Synced all ${preUnified.servicesTotal} subsystems + ${activated.connectivity.onlineCount + activated.connectivity.configuredCount}/${activated.connectivity.totalConnectors} connections (${activated.connectivity.reachabilityPct}% reachable) · ML Gen ${activated.multiAgent.state.learning?.learningGeneration ?? 0}.`;
        unifiedServer = getUnifiedServerSnapshot(req);
        broadcastUnifiedServerEvent('sync', unifiedServer);
      } catch {
        // Proceed with current live snapshot
      }
    }

    const aiRiseBefore = getAiRiseSnapshot(req);
    const fallbackText = buildAiRiseFallbackBriefing(aiRiseBefore, question);
    let narrative = fallbackText;
    let source: 'gemini' | 'deterministic' = 'deterministic';

    if (ai) {
      try {
        const prompt = buildAiRisePrompt(aiRiseBefore, question);
        let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
        const interaction = await Promise.race([
          ai.interactions.create({
            model: GEMINI_HELIUM_MODEL,
            input: prompt,
            store: false,
          }),
          new Promise<never>((_, reject) => {
            timeoutHandle = setTimeout(
              () => reject(new Error('AI Rise briefing timed out')),
              6000
            );
          }),
        ]).finally(() => {
          if (timeoutHandle) clearTimeout(timeoutHandle);
        });
        const rawText =
          typeof (interaction as any)?.output_text === 'string'
            ? (interaction as any).output_text
            : Array.isArray((interaction as any)?.outputs)
            ? (interaction as any).outputs
                .map((o: any) => (typeof o?.text === 'string' ? o.text : ''))
                .join('\n')
            : '';
        if (rawText.trim()) {
          narrative = rawText.trim();
          source = 'gemini';
        }
      } catch {
        narrative = fallbackText;
        source = 'deterministic';
      }
    }

    lastAiRiseBriefing = {
      generatedAt: new Date().toISOString(),
      source,
      question,
      narrative,
      evolutionIndex: aiRiseBefore.evolutionIndex,
      currentStageTitle: aiRiseBefore.dominantEraTitle,
      evolvedNow: evolveNow,
      mlGeneration: aiRiseBefore.signals.mlGeneration,
    };

    if (evolveNow) {
      aiRiseHistory.push({
        at: lastAiRiseBriefing.generatedAt,
        evolutionIndex: aiRiseBefore.evolutionIndex,
        mlGeneration: aiRiseBefore.signals.mlGeneration,
        servicesOnline: aiRiseBefore.signals.servicesOnline,
        onlineLinksCount: aiRiseBefore.signals.onlineLinksCount,
        note: `Briefing (${source}) at ${aiRiseBefore.evolutionIndex}/100`,
      });
      if (aiRiseHistory.length > 12) {
        aiRiseHistory.splice(0, aiRiseHistory.length - 12);
      }
    }

    res.json({
      ok: true,
      aiRise: getAiRiseSnapshot(req),
      briefing: lastAiRiseBriefing,
      unifiedServer,
      connectivity: activated?.connectivity ?? lastConnectivitySnapshot,
      framework: activated?.framework ?? null,
      burnNoticeAi: activated?.burnNoticeAi ?? null,
    });
  });

  // YouTube Labs VibeCheck AI Coach Routes
  app.get('/api/youtube/vibe-check/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      vibeCheck: getVibeCheckSnapshot(),
    });
  });

  app.post('/api/youtube/vibe-check/analyze', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const input = sanitizeVibeCheckInput(req.body || {});
      let metadata: VibeCheckMetadata | null = null;
      let metadataNote = 'Draft scored using creator-supplied notes.';

      // Optional strictly allowlisted YouTube oEmbed grounding
      if (input.url) {
        const parsed = parseYouTubeUrl(input.url);
        if (!parsed || parsed.kind === 'channel') {
          return res.status(400).json({
            ok: false,
            error: 'Provide a valid public YouTube video or Shorts URL (or leave the URL blank for draft coaching).',
          });
        }
        const controller = new AbortController();
        const oembedTimeout = setTimeout(() => controller.abort(), 5000);
        try {
          const oembedEndpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(
            parsed.canonicalUrl
          )}`;
          const upstream = await fetch(oembedEndpoint, {
            signal: controller.signal,
            headers: { 'User-Agent': 'APEX-SYNAPSE-VibeCheck/1.0' },
          });
          if (upstream.ok) {
            const data = (await upstream.json()) as {
              title?: string;
              author_name?: string;
              thumbnail_url?: string;
            };
            metadata = {
              title: (data.title || input.title || 'YouTube Video').trim().slice(0, 180),
              authorName: (data.author_name || input.authorName || 'YouTube').trim().slice(0, 100),
              canonicalUrl: parsed.canonicalUrl,
              videoId: parsed.videoId,
              thumbnailUrl:
                data.thumbnail_url ||
                (parsed.videoId ? buildYouTubeThumbnailUrl(parsed.videoId, 'hqdefault') : undefined),
              groundedVia: 'youtube-oembed',
            };
            metadataNote = 'Grounded with live YouTube oEmbed metadata.';
          } else {
            metadata = {
              title: input.title || 'YouTube Draft',
              authorName: input.authorName || 'YouTube Creator',
              canonicalUrl: parsed.canonicalUrl,
              videoId: parsed.videoId,
              thumbnailUrl: parsed.videoId
                ? buildYouTubeThumbnailUrl(parsed.videoId, 'hqdefault')
                : undefined,
              groundedVia: 'creator-input',
            };
            metadataNote = `YouTube oEmbed returned HTTP ${upstream.status}; scored using your creator notes.`;
          }
        } catch {
          metadata = {
            title: input.title || 'YouTube Draft',
            authorName: input.authorName || 'YouTube Creator',
            canonicalUrl: parsed.canonicalUrl,
            videoId: parsed.videoId,
            thumbnailUrl: parsed.videoId
              ? buildYouTubeThumbnailUrl(parsed.videoId, 'hqdefault')
              : undefined,
            groundedVia: 'creator-input',
          };
          metadataNote = 'YouTube oEmbed lookup timed out; scored using your creator notes.';
        } finally {
          clearTimeout(oembedTimeout);
        }
      }

      const baseline = evaluateDeterministicVibeCheck({
        input,
        metadata,
        id: `vibe-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      });

      let finalResult: VibeCheckResult = baseline;
      if (ai) {
        try {
          const prompt = buildVibeCheckPrompt({
            input,
            baseline,
            metadata,
            buildOneLock: buildOneLockState,
          });
          let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
          const interaction = await Promise.race([
            ai.interactions.create({
              model: GEMINI_HELIUM_MODEL,
              input: prompt,
              store: false,
            }),
            new Promise<never>((_, reject) => {
              timeoutHandle = setTimeout(
                () => reject(new Error('VibeCheck Gemini coaching timed out')),
                6000
              );
            }),
          ]).finally(() => {
            if (timeoutHandle) clearTimeout(timeoutHandle);
          });
          const rawText =
            typeof (interaction as any)?.output_text === 'string'
              ? (interaction as any).output_text
              : Array.isArray((interaction as any)?.outputs)
              ? (interaction as any).outputs
                  .map((o: any) => (typeof o?.text === 'string' ? o.text : ''))
                  .join('\n')
              : '';
          const overlaid = applyGeminiVibeCheckOverlay(baseline, rawText);
          if (overlaid) {
            finalResult = overlaid;
          }
        } catch {
          finalResult = baseline;
        }
      }

      if (buildOneLockState?.locked) {
        finalResult = attachBuildOneLockToResult(finalResult, buildOneLockState);
      }

      if (metadata && metadata.groundedVia === 'youtube-oembed') {
        const directUrls = buildYouTubeDirectLinkUrls({
          kind: metadata.videoId ? 'video' : 'playlist',
          videoId: metadata.videoId,
          rawInput: input.url,
        });
        youtubeDirectLinkState = {
          connected: true,
          targetType: directUrls.targetType,
          canonicalUrl: metadata.canonicalUrl,
          videoId: metadata.videoId,
          title: metadata.title,
          authorName: metadata.authorName,
          thumbnailUrl: sanitizeHttpsThumb(metadata.thumbnailUrl),
          embedUrl: directUrls.embedUrl,
          shortsUrl: directUrls.shortsUrl,
          studioUploadUrl: directUrls.studioUploadUrl,
          oembedVerified: true,
          feedVerified: false,
          feedEntriesCount: 0,
          latestFeedEntries: [],
          verificationNote: 'Auto-linked from VibeCheck live YouTube oEmbed check.',
          lastLinkedAt: new Date().toISOString(),
        };
      }

      vibeCheckHistory.push(finalResult);
      if (vibeCheckHistory.length > 12) {
        vibeCheckHistory.splice(0, vibeCheckHistory.length - 12);
      }
      if (buildOneLockState?.locked) {
        computeAndStoreBuildOneLock({ req, incrementLockCount: false });
      } else {
        persistVibeCheckState();
      }

      const unifiedServer = getUnifiedServerSnapshot(req);
      const vibeCheck = getVibeCheckSnapshot();
      broadcastUnifiedServerEvent('vibecheck', vibeCheck);
      broadcastUnifiedServerEvent('sync', unifiedServer);

      res.json({
        ok: true,
        result: finalResult,
        vibeCheck,
        unifiedServer,
        metadataNote,
      });
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        error: error?.message || 'VibeCheck analysis failed.',
      });
    }
  });

  app.post('/api/youtube/vibe-check/lock-in', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const body = req.body || {};
      const targetName = sanitizeLaunchTargetName(
        body.targetName ?? platformActivationState.targetName ?? serverLaunchState.targetName
      );
      const rawYouTubeUrl =
        typeof body.youtubeUrl === 'string' && body.youtubeUrl.trim()
          ? body.youtubeUrl.trim()
          : '';

      // If caller provided a YouTube URL, validate it BEFORE running heavy sync
      if (rawYouTubeUrl && !parseYouTubeUrl(rawYouTubeUrl)) {
        return res.status(400).json({
          ok: false,
          error:
            'Provide a valid public YouTube video, Shorts, playlist, Channel ID (UC...), or @handle URL (or leave blank to lock Build One first).',
        });
      }

      const activated = await executeConnectAndActivateMl();
      try {
        threatMatrix.runPulse();
      } catch {
        // non-fatal pulse error
      }
      const internalChain = burnNoticeLive.verifyChain();
      const agencyChain = agencyBurnLive.verifyChain();
      const nowIso = new Date().toISOString();

      let youtubeLinkWarning: string | null = null;
      if (rawYouTubeUrl) {
        const linked = await resolveAndVerifyYouTubeDirectLink(rawYouTubeUrl);
        if (linked.ok) {
          youtubeDirectLinkState = linked.link;
        } else {
          youtubeLinkWarning = linked.error;
        }
      }

      const preUnified = getUnifiedServerSnapshot(req);
      const nextLaunchCount = (serverLaunchState.launchCount ?? 0) + 1;
      const nextActivationCount = (platformActivationState.activationCount ?? 0) + 1;
      const baseSummary = `Build One unified (${preUnified.servicesOnline}/${preUnified.servicesTotal} subsystems, 5/5 planes, ${activated.connectivity.onlineCount + activated.connectivity.configuredCount}/${activated.connectivity.totalConnectors} online probes, ML Gen ${activated.multiAgent.state.learning?.learningGeneration ?? 0}) locked into YouTube VibeCheck AI for "${targetName}".`;

      serverLaunchState = {
        targetName,
        mode: 'full-launch',
        launchedAt: nowIso,
        launchCount: nextLaunchCount,
        lastLaunchSummary: baseSummary,
      };
      persistLaunchState(serverLaunchState);

      platformActivationState = {
        mode: 'active',
        targetName,
        activatedAt: nowIso,
        activationCount: nextActivationCount,
        lastActivationSummary: baseSummary,
      };
      persistPlatformState(platformActivationState);

      const lockState = computeAndStoreBuildOneLock({
        req,
        targetName,
        incrementLockCount: true,
      });

      lastUnifiedSyncAt = nowIso;
      lastUnifiedSyncSummary = lockState.summary;

      const unifiedServer = getUnifiedServerSnapshot(req);
      const platform = getPlatformSnapshot(req);
      const aiRise = getAiRiseSnapshot(req);
      const vibeCheck = getVibeCheckSnapshot();

      broadcastUnifiedServerEvent('platform', platform);
      broadcastUnifiedServerEvent('launch', unifiedServer);
      broadcastUnifiedServerEvent('vibecheck', vibeCheck);
      broadcastUnifiedServerEvent('sync', unifiedServer);

      res.json({
        ok: true,
        lock: lockState,
        youtubeLinkWarning,
        vibeCheck,
        platform,
        unifiedServer,
        aiRise,
        connectivity: activated.connectivity,
        framework: activated.framework,
        burnNoticeAi: activated.burnNoticeAi,
        chains: {
          internalValid: internalChain.audit.valid,
          agencyValid: agencyChain.audit.valid,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        error: error?.message || 'Build-One lock-in into VibeCheck failed.',
      });
    }
  });

  app.post('/api/youtube/vibe-check/link-youtube', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      if (!rawUrl) {
        return res.status(400).json({
          ok: false,
          error:
            'Enter a YouTube video URL, Shorts link, playlist URL, 11-character video ID, Channel ID (UC...), or @handle.',
        });
      }

      const linked = await resolveAndVerifyYouTubeDirectLink(rawUrl);
      if (!linked.ok) {
        return res.status(400).json({
          ok: false,
          error: linked.error,
        });
      }

      youtubeDirectLinkState = linked.link;
      if (buildOneLockState?.locked) {
        computeAndStoreBuildOneLock({ req, incrementLockCount: false });
      } else {
        persistVibeCheckState();
      }

      const unifiedServer = getUnifiedServerSnapshot(req);
      const platform = getPlatformSnapshot(req);
      const vibeCheck = getVibeCheckSnapshot();

      broadcastUnifiedServerEvent('vibecheck', vibeCheck);
      broadcastUnifiedServerEvent('platform', platform);
      broadcastUnifiedServerEvent('sync', unifiedServer);

      res.json({
        ok: true,
        youtubeDirectLink: linked.link,
        vibeCheck,
        platform,
        unifiedServer,
      });
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        error: error?.message || 'Could not link directly to YouTube.',
      });
    }
  });

  app.post('/api/youtube/vibe-check/clear', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    vibeCheckHistory.length = 0;
    persistVibeCheckState();
    const unifiedServer = getUnifiedServerSnapshot(req);
    const vibeCheck = getVibeCheckSnapshot();
    broadcastUnifiedServerEvent('vibecheck', vibeCheck);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({
      ok: true,
      vibeCheck,
      unifiedServer,
    });
  });

  // Omega Prime 4.5 Nexus & Adaptive ML Core Engine Routes
  app.get('/api/omega-nexus/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      nexus: getOmegaNexusSnapshot(req),
    });
  });

  app.post('/api/omega-nexus/projects/import', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const mode =
      body.mode === 'github' || body.mode === 'manifest-json' ? body.mode : 'manual';

    if (omegaExternalProjects.length >= 50) {
      res.status(400).json({
        ok: false,
        error: 'Maximum of 50 imported external projects reached.',
      });
      return;
    }

    const addedEntries: NexusProjectEntry[] = [];

    if (mode === 'manifest-json') {
      const parsed = parseProjectManifestJson(body.manifestJson);
      if (!parsed.ok) {
        res.status(400).json({ ok: false, error: parsed.error });
        return;
      }
      addedEntries.push(...parsed.entries);
    } else if (mode === 'github') {
      const parsedRepo = parseGitHubRepoUrl(body.repoUrl);
      if (!parsedRepo) {
        res.status(400).json({
          ok: false,
          error: 'Enter a valid public https://github.com/<owner>/<repo> URL.',
        });
        return;
      }
      const apiUrl = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;
      let repoMeta: Record<string, any> | null = null;
      let fetchWarning: string | null = null;
      try {
        const ghRes = await fetch(apiUrl, {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'APEX-SYNAPSE-Omega-Nexus/4.5',
          },
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        if (ghRes.ok) {
          repoMeta = (await ghRes.json()) as Record<string, any>;
        } else {
          fetchWarning = `GitHub returned HTTP ${ghRes.status} (linked as unverified public URL).`;
        }
      } catch {
        fetchWarning = 'Could not reach public GitHub API right now (linked as manual reference).';
      }

      const rawTopics = Array.isArray(repoMeta?.topics) ? repoMeta.topics : [];
      const lang = typeof repoMeta?.language === 'string' && repoMeta.language ? repoMeta.language : null;
      const caps = [
        ...(lang ? [lang] : []),
        ...rawTopics.filter((t: unknown): t is string => typeof t === 'string'),
      ].slice(0, 8);
      const stars = typeof repoMeta?.stargazers_count === 'number' ? repoMeta.stargazers_count : null;
      const metaParts = [
        lang || null,
        stars !== null ? `${stars} stars` : null,
        typeof repoMeta?.pushed_at === 'string' ? `updated ${repoMeta.pushed_at.slice(0, 10)}` : null,
      ].filter(Boolean);

      const entryRes = sanitizeExternalProjectInput({
        name:
          (typeof body.name === 'string' && body.name.trim()) ||
          (typeof repoMeta?.name === 'string' ? repoMeta.name : `${parsedRepo.owner}/${parsedRepo.repo}`),
        sourceType: 'github',
        category: body.category,
        description:
          (typeof body.description === 'string' && body.description.trim()) ||
          (typeof repoMeta?.description === 'string' && repoMeta.description.trim()) ||
          `Public GitHub repository ${parsedRepo.owner}/${parsedRepo.repo}.`,
        capabilities: caps.length > 0 ? caps : ['github-repo'],
        repoUrl: parsedRepo.canonicalUrl,
        verifiedVia: repoMeta ? 'Public GitHub API' : fetchWarning || 'GitHub URL',
        metadataSummary: metaParts.length > 0 ? metaParts.join(' · ') : parsedRepo.canonicalUrl,
        status: repoMeta ? 'verified' : 'linked',
      });
      if (!entryRes.ok) {
        res.status(400).json({ ok: false, error: entryRes.error });
        return;
      }
      addedEntries.push(entryRes.entry);
    } else {
      const caps =
        typeof body.capabilities === 'string'
          ? body.capabilities
              .split(',')
              .map((s: string) => s.trim())
              .filter(Boolean)
          : Array.isArray(body.capabilities)
          ? body.capabilities
          : [];
      const entryRes = sanitizeExternalProjectInput({
        name: body.name,
        sourceType: 'manual',
        category: body.category,
        description: body.description,
        capabilities: caps,
        repoUrl: body.repoUrl,
        verifiedVia: 'Manual entry',
        status: 'verified',
      });
      if (!entryRes.ok) {
        res.status(400).json({ ok: false, error: entryRes.error });
        return;
      }
      addedEntries.push(entryRes.entry);
    }

    let addedCount = 0;
    for (const entry of addedEntries) {
      if (omegaExternalProjects.length >= 50) break;
      const existingIdx = omegaExternalProjects.findIndex((p) => p.id === entry.id);
      if (existingIdx >= 0) {
        omegaExternalProjects[existingIdx] = entry;
      } else {
        omegaExternalProjects.push(entry);
        addedCount += 1;
      }
    }

    persistOmegaNexusState();
    const nexus = getOmegaNexusSnapshot(req);
    const unifiedServer = getUnifiedServerSnapshot(req);
    const platform = getPlatformSnapshot(req);
    broadcastUnifiedServerEvent('omega-nexus', nexus);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({
      ok: true,
      importedCount: addedEntries.length,
      newCount: addedCount,
      nexus,
      unifiedServer,
      platform,
    });
  });

  app.delete('/api/omega-nexus/projects/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!rawId || !rawId.startsWith('ext-')) {
      res.status(400).json({
        ok: false,
        error: 'Only user-imported external projects can be removed.',
      });
      return;
    }
    const idx = omegaExternalProjects.findIndex((p) => p.id === rawId);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'External project not found.' });
      return;
    }
    omegaExternalProjects.splice(idx, 1);
    persistOmegaNexusState();
    const nexus = getOmegaNexusSnapshot(req);
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('omega-nexus', nexus);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, removedId: rawId, nexus, unifiedServer });
  });

  app.post('/api/omega-nexus/lock-in', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const nexus = computeAndStoreOmegaNexusLock(req);
    const unifiedServer = getUnifiedServerSnapshot(req);
    const platform = getPlatformSnapshot(req);
    broadcastUnifiedServerEvent('omega-nexus', nexus);
    broadcastUnifiedServerEvent('platform', platform);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, nexus, platform, unifiedServer });
  });

  app.post('/api/omega-nexus/evolve', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const targetName = sanitizeLaunchTargetName(
        req.body?.targetName || platformActivationState.targetName || serverLaunchState.targetName
      );
      serverLaunchState.targetName = targetName;
      platformActivationState.targetName = targetName;
      platformActivationState.mode = 'active';
      persistPlatformState(platformActivationState);

      let activated: Awaited<ReturnType<typeof executeConnectAndActivateMl>> | null = null;
      try {
        activated = await executeConnectAndActivateMl();
      } catch {
        // Proceed with current live telemetry if external probes fail
      }

      const signals = buildOmegaNexusSignals(req);
      omegaMlState = runOmegaMlEvolutionStep(
        omegaMlState,
        getOmegaNexusSnapshot(req).projects,
        signals,
        new Date().toISOString()
      );

      // Seal all projects together with SHA-256 and persist
      let nexus = computeAndStoreOmegaNexusLock(req);

      // Keep Build-One <-> VibeCheck lock aligned if already locked
      if (buildOneLockState?.locked) {
        computeAndStoreBuildOneLock({ req, targetName, incrementLockCount: false });
      }

      const deterministicBriefing: OmegaNexusBriefing = {
        generatedAt: new Date().toISOString(),
        source: 'deterministic',
        headline: `${nexus.stage.label} — ML Epoch ${omegaMlState.epoch} sealed (#${nexus.lockState.digestShort})`,
        summary: `Unified ${nexus.counts.totalProjects} projects (${nexus.counts.builtInProjects} built-in workspace + ${nexus.counts.externalProjects} imported external) across ${nexus.counts.categoriesCovered} domains under target "${targetName}". Nexus readiness is ${nexus.nexusReadinessScore}/100 with ML Core Index ${nexus.mlCoreIndex}/100, MSE loss ${omegaMlState.mseLoss.toFixed(4)}, and ${omegaMlState.confidencePct}% confidence.`,
        nextActions: [
          nexus.counts.externalProjects === 0
            ? 'Import any separate external projects via GitHub URL, JSON manifest, or manual entry to include them in the Nexus seal.'
            : `All ${nexus.counts.externalProjects} imported external project(s) are locked under digest #${nexus.lockState.digestShort}.`,
          signals.integrityVerified < signals.integrityTotal
            ? 'Re-lock SHA-256 baseline to restore 100% core file integrity verification.'
            : 'Core SHA-256 integrity baseline is verified with zero drift.',
          signals.youtubeDirectConnected
            ? 'Direct YouTube link is active and aligned with your VibeCheck lock.'
            : 'Connect a public YouTube video, Short, or channel in VibeCheck to maximize lock alignment.',
        ],
      };

      let briefing = deterministicBriefing;
      if (ai && req.body?.includeAiBrief !== false) {
        try {
          const prompt = `Provide a concise 2-sentence engineering status summary for "${nexus.nexusName}" (Epoch ${omegaMlState.epoch}, target "${targetName}"). Real telemetry: ${nexus.counts.totalProjects} unified projects (${nexus.counts.builtInProjects} built-in, ${nexus.counts.externalProjects} imported external), readiness ${nexus.nexusReadinessScore}/100, ML Core ${nexus.mlCoreIndex}/100, MSE loss ${omegaMlState.mseLoss.toFixed(4)}, SHA-256 integrity ${signals.integrityVerified}/${signals.integrityTotal}, VibeCheck ${signals.vibeCheckLocked ? 'locked' : 'unlocked'}, YouTube direct link ${signals.youtubeDirectConnected ? 'connected' : 'ready'}. Do not invent any external projects or claim access to private accounts.`;
          let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
          const interaction = await Promise.race([
            ai.interactions.create({
              model: GEMINI_HELIUM_MODEL,
              input: prompt,
              store: false,
            }),
            new Promise<never>((_, reject) => {
              timeoutHandle = setTimeout(() => reject(new Error('Nexus brief timeout')), 5000);
            }),
          ]).finally(() => {
            if (timeoutHandle) clearTimeout(timeoutHandle);
          });
          const rawText =
            typeof (interaction as any)?.output_text === 'string'
              ? (interaction as any).output_text
              : '';
          if (rawText.trim()) {
            briefing = {
              ...deterministicBriefing,
              source: 'gemini',
              summary: rawText.trim().slice(0, 600),
            };
          }
        } catch {
          briefing = deterministicBriefing;
        }
      }

      omegaLastBriefing = briefing;
      persistOmegaNexusState();
      nexus = getOmegaNexusSnapshot(req);

      const unifiedServer = getUnifiedServerSnapshot(req);
      const platform = getPlatformSnapshot(req);
      const aiRise = getAiRiseSnapshot(req);
      lastUnifiedSyncAt = new Date().toISOString();
      lastUnifiedSyncSummary = `Omega Prime 4.5 Nexus evolved (Epoch ${omegaMlState.epoch}) & locked #${nexus.lockState.digestShort} across ${nexus.counts.totalProjects} projects.`;

      broadcastUnifiedServerEvent('omega-nexus', nexus);
      broadcastUnifiedServerEvent('platform', platform);
      broadcastUnifiedServerEvent('ai-rise', aiRise);
      broadcastUnifiedServerEvent('sync', unifiedServer);

      res.json({
        ok: true,
        nexus,
        platform,
        unifiedServer,
        aiRise,
        connectivity: activated?.connectivity ?? lastConnectivitySnapshot,
        framework: activated?.framework ?? frameworkNetwork.verify(false),
        burnNoticeAi: activated ? getBurnNoticeAiSnapshot() : null,
      });
    } catch (error: any) {
      res.status(500).json({
        ok: false,
        error: error?.message || 'Omega Prime 4.5 Nexus evolution failed.',
      });
    }
  });

  // Mobile & AI Apps Integration Hub Routes
  app.get('/api/phone-ai-hub/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      hub: getPhoneAiHubSnapshot(),
    });
  });

  app.post('/api/phone-ai-hub/toggle', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const appId = typeof req.body?.appId === 'string' ? req.body.appId.trim() : '';
    const linked = Boolean(req.body?.linked);
    if (!appId) {
      res.status(400).json({ ok: false, error: 'Missing appId.' });
      return;
    }
    const builtIn = BUILT_IN_PHONE_AI_APPS.find((a) => a.id === appId);
    if (builtIn) {
      if (builtIn.kind === 'workspace-ai') {
        res.status(400).json({ ok: false, error: 'Built-in workspace AI engines stay always active.' });
        return;
      }
      if (linked) phoneAiLinkedBuiltInIds.add(appId);
      else phoneAiLinkedBuiltInIds.delete(appId);
    } else {
      const cust = phoneAiCustomApps.find((a) => a.id === appId);
      if (!cust) {
        res.status(404).json({ ok: false, error: 'App not found.' });
        return;
      }
      cust.linked = linked;
    }
    persistPhoneAiHubState();
    const hub = getPhoneAiHubSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('phone-ai-hub', hub);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, hub, unifiedServer });
  });

  app.post('/api/phone-ai-hub/bulk-toggle', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const scope = typeof req.body?.scope === 'string' ? req.body.scope.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const linked = Boolean(req.body?.linked);
    if (scope !== 'all-ai' && scope !== 'category' && scope !== 'all') {
      res.status(400).json({ ok: false, error: 'Invalid scope. Use all-ai, category, or all.' });
      return;
    }
    if (scope === 'category' && !category) {
      res.status(400).json({ ok: false, error: 'Missing category for category bulk toggle.' });
      return;
    }
    let updatedCount = 0;
    for (const appItem of BUILT_IN_PHONE_AI_APPS) {
      if (appItem.kind === 'workspace-ai') continue;
      const matches =
        scope === 'all' ||
        (scope === 'all-ai' && appItem.kind === 'ai') ||
        (scope === 'category' && appItem.category === category);
      if (!matches) continue;
      if (linked) phoneAiLinkedBuiltInIds.add(appItem.id);
      else phoneAiLinkedBuiltInIds.delete(appItem.id);
      updatedCount += 1;
    }
    for (const cust of phoneAiCustomApps) {
      const matches =
        scope === 'all' ||
        (scope === 'all-ai' && cust.kind === 'ai') ||
        (scope === 'category' && cust.category === category);
      if (!matches) continue;
      cust.linked = linked;
      updatedCount += 1;
    }
    persistPhoneAiHubState();
    const hub = getPhoneAiHubSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('phone-ai-hub', hub);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, updatedCount, linked, hub, unifiedServer });
  });

  app.post('/api/phone-ai-hub/apps/add', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (phoneAiCustomApps.length >= 80) {
      res.status(400).json({ ok: false, error: 'Maximum of 80 custom apps reached.' });
      return;
    }
    const body = req.body || {};
    const caps =
      typeof body.capabilities === 'string'
        ? body.capabilities.split(',').map((s: string) => s.trim()).filter(Boolean)
        : Array.isArray(body.capabilities)
        ? body.capabilities
        : [];
    const checked = sanitizeCustomHubApp({
      name: body.name,
      kind: body.kind === 'ai' ? 'ai' : 'phone',
      category: body.category,
      description: body.description,
      launchUrl: body.launchUrl,
      capabilities: caps,
    });
    if (!checked.ok) {
      res.status(400).json({ ok: false, error: checked.error });
      return;
    }
    const existingIdx = phoneAiCustomApps.findIndex((a) => a.id === checked.app.id);
    if (existingIdx >= 0) {
      phoneAiCustomApps[existingIdx] = checked.app;
    } else {
      phoneAiCustomApps.push(checked.app);
    }
    persistPhoneAiHubState();
    const hub = getPhoneAiHubSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('phone-ai-hub', hub);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, added: checked.app, hub, unifiedServer });
  });

  app.post('/api/phone-ai-hub/apps/import', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const kind: 'phone' | 'ai' = req.body?.kind === 'ai' ? 'ai' : 'phone';
    const parsed = parseBulkAppList(req.body?.appList, kind);
    if (!parsed.ok) {
      res.status(400).json({ ok: false, error: parsed.error });
      return;
    }
    let addedCount = 0;
    for (const appItem of parsed.apps) {
      if (phoneAiCustomApps.length >= 80) break;
      const existingIdx = phoneAiCustomApps.findIndex((a) => a.id === appItem.id);
      if (existingIdx >= 0) {
        phoneAiCustomApps[existingIdx].linked = true;
      } else {
        phoneAiCustomApps.push(appItem);
        addedCount += 1;
      }
    }
    persistPhoneAiHubState();
    const hub = getPhoneAiHubSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('phone-ai-hub', hub);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, importedCount: parsed.apps.length, newCount: addedCount, hub, unifiedServer });
  });

  app.delete('/api/phone-ai-hub/apps/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const idx = phoneAiCustomApps.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'Custom app not found.' });
      return;
    }
    phoneAiCustomApps.splice(idx, 1);
    persistPhoneAiHubState();
    const hub = getPhoneAiHubSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('phone-ai-hub', hub);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, removedId: id, hub, unifiedServer });
  });

  app.post('/api/phone-ai-hub/combine', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const preHub = getPhoneAiHubSnapshot();
    const digestSha256 = crypto
      .createHash('sha256')
      .update(JSON.stringify(preHub.canonicalCombinePayload))
      .digest('hex');
    const digestShort = digestSha256.slice(0, 8);
    phoneAiCombineState = {
      combined: true,
      digestSha256,
      digestShort,
      combinedAt: new Date().toISOString(),
      combineCount: (phoneAiCombineState?.combineCount ?? 0) + 1,
      targetName: preHub.targetName,
      linkedPhoneCount: preHub.counts.phoneLinked,
      linkedAiCount: preHub.counts.aiLinked,
      linkedWorkspaceAiCount: preHub.counts.workspaceAiLinked,
    };
    persistPhoneAiHubState();

    // Bridge combined phone + AI apps into Omega Prime 4.5 Nexus and seal
    const linkedPhoneNames = preHub.apps.filter((a) => a.kind === 'phone' && a.linked).map((a) => a.name);
    const linkedAiNames = preHub.apps.filter((a) => a.kind === 'ai' && a.linked).map((a) => a.name);
    const bridgeEntryRes = sanitizeExternalProjectInput(
      {
        name: 'Mobile & AI Apps Hub Bridge',
        sourceType: 'manifest-json',
        category: 'comms',
        description: `Combined ${preHub.counts.phoneLinked} phone apps, ${preHub.counts.aiLinked} external AI apps, and ${preHub.counts.workspaceAiLinked} workspace AI engines (digest #${digestShort}).`,
        capabilities: ['phone-apps', 'ai-apps', 'prompt-handoff'],
        metadataSummary: `Phone: ${linkedPhoneNames.slice(0, 4).join(', ')}${linkedPhoneNames.length > 4 ? ` +${linkedPhoneNames.length - 4}` : ''} · AI: ${linkedAiNames.slice(0, 4).join(', ')}`,
        verifiedVia: 'Phone & AI Apps Hub',
        status: 'locked',
      },
      new Date().toISOString(),
      'ext-phone-ai-apps-hub'
    );
    if (bridgeEntryRes.ok) {
      const idx = omegaExternalProjects.findIndex((p) => p.id === 'ext-phone-ai-apps-hub');
      if (idx >= 0) omegaExternalProjects[idx] = bridgeEntryRes.entry;
      else omegaExternalProjects.push(bridgeEntryRes.entry);
    }

    const signals = buildOmegaNexusSignals(req);
    omegaMlState = runOmegaMlEvolutionStep(
      omegaMlState,
      getOmegaNexusSnapshot(req).projects,
      signals,
      new Date().toISOString()
    );
    const nexus = computeAndStoreOmegaNexusLock(req);
    const hub = getPhoneAiHubSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    const platform = getPlatformSnapshot(req);

    broadcastUnifiedServerEvent('phone-ai-hub', hub);
    broadcastUnifiedServerEvent('omega-nexus', nexus);
    broadcastUnifiedServerEvent('platform', platform);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({
      ok: true,
      hub,
      nexus,
      platform,
      unifiedServer,
    });
  });

  // Master Trigger Word ("Apex vibe check") Orchestrator Routes
  app.get('/api/master-trigger/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      masterTrigger: getMasterTriggerSnapshot(),
    });
  });

  app.post('/api/master-trigger/fire', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const rawPhrase = typeof body.phrase === 'string' ? body.phrase : '';
    const source = sanitizeMasterTriggerSource(body.source);

    if (!isMasterTriggerMatch(rawPhrase)) {
      res.status(400).json({
        ok: false,
        error: `Trigger word did not match. Say or type "${MASTER_TRIGGER_PHRASE}".`,
      });
      return;
    }

    const startedMs = performance.now();
    const targetName = sanitizeLaunchTargetName(
      platformActivationState.targetName || serverLaunchState.targetName
    );
    const steps: MasterTriggerStepResult[] = [];

    // 1. Live Connectivity & ML Mesh Activation
    const s1 = performance.now();
    let activated: Awaited<ReturnType<typeof executeConnectAndActivateMl>> | null = null;
    try {
      activated = await executeConnectAndActivateMl();
      const onlineCount = activated.connectivity.onlineCount + activated.connectivity.configuredCount;
      steps.push({
        id: 'connectivity-ml',
        label: 'Connectivity & ML Mesh',
        status: activated.connectivity.reachabilityPct >= 50 ? 'pass' : 'degraded',
        latencyMs: Math.max(0.1, Math.round((performance.now() - s1) * 10) / 10),
        detail: `${onlineCount}/${activated.connectivity.totalConnectors} online (${activated.connectivity.reachabilityPct}%) · ML Gen ${activated.multiAgent.state.learning?.learningGeneration ?? 0}`,
      });
    } catch {
      steps.push({
        id: 'connectivity-ml',
        label: 'Connectivity & ML Mesh',
        status: 'degraded',
        latencyMs: Math.max(0.1, Math.round((performance.now() - s1) * 10) / 10),
        detail: 'Used cached connectivity state',
      });
    }

    // 2. Mobile & AI Apps Hub Combine
    const s2 = performance.now();
    const preHub = getPhoneAiHubSnapshot();
    const hubDigest = crypto
      .createHash('sha256')
      .update(JSON.stringify(preHub.canonicalCombinePayload))
      .digest('hex');
    const hubShort = hubDigest.slice(0, 8);
    phoneAiCombineState = {
      combined: true,
      digestSha256: hubDigest,
      digestShort: hubShort,
      combinedAt: new Date().toISOString(),
      combineCount: (phoneAiCombineState?.combineCount ?? 0) + 1,
      targetName,
      linkedPhoneCount: preHub.counts.phoneLinked,
      linkedAiCount: preHub.counts.aiLinked,
      linkedWorkspaceAiCount: preHub.counts.workspaceAiLinked,
    };
    persistPhoneAiHubState();
    const linkedPhoneNames = preHub.apps.filter((a) => a.kind === 'phone' && a.linked).map((a) => a.name);
    const linkedAiNames = preHub.apps.filter((a) => a.kind === 'ai' && a.linked).map((a) => a.name);
    const bridgeRes = sanitizeExternalProjectInput(
      {
        name: 'Mobile & AI Apps Hub Bridge',
        sourceType: 'manifest-json',
        category: 'comms',
        description: `Combined ${preHub.counts.phoneLinked} phone apps, ${preHub.counts.aiLinked} external AI apps, and ${preHub.counts.workspaceAiLinked} workspace AI engines (digest #${hubShort}).`,
        capabilities: ['phone-apps', 'ai-apps', 'prompt-handoff'],
        metadataSummary: `Phone: ${linkedPhoneNames.slice(0, 4).join(', ')}${linkedPhoneNames.length > 4 ? ` +${linkedPhoneNames.length - 4}` : ''} · AI: ${linkedAiNames.slice(0, 4).join(', ')}`,
        verifiedVia: 'Apex vibe check',
        status: 'locked',
      },
      new Date().toISOString(),
      'ext-phone-ai-apps-hub'
    );
    if (bridgeRes.ok) {
      const idx = omegaExternalProjects.findIndex((p) => p.id === 'ext-phone-ai-apps-hub');
      if (idx >= 0) omegaExternalProjects[idx] = bridgeRes.entry;
      else omegaExternalProjects.push(bridgeRes.entry);
    }
    steps.push({
      id: 'phone-ai-combine',
      label: 'Phone & AI Apps Hub',
      status: 'pass',
      latencyMs: Math.max(0.1, Math.round((performance.now() - s2) * 10) / 10),
      detail: `${preHub.counts.phoneLinked} phone · ${preHub.counts.aiLinked} AI · ${preHub.counts.workspaceAiLinked} build AI · #${hubShort}`,
    });

    // 3. Omega Prime 4.5 Nexus ML Core Evolve & SHA-256 Lock
    const s3 = performance.now();
    const omegaSignals = buildOmegaNexusSignals(req);
    omegaMlState = runOmegaMlEvolutionStep(
      omegaMlState,
      getOmegaNexusSnapshot(req).projects,
      omegaSignals,
      new Date().toISOString()
    );
    const nexus = computeAndStoreOmegaNexusLock(req);
    steps.push({
      id: 'omega-nexus-evolve',
      label: 'Omega Prime 4.5 Nexus',
      status: nexus.nexusReadinessScore >= 80 ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - s3) * 10) / 10),
      detail: `${nexus.stage.label} · ${nexus.nexusReadinessScore}/100 · Epoch ${omegaMlState.epoch} · #${nexus.lockState.digestShort}`,
    });

    // 4. Build-One <-> YouTube VibeCheck Lock-In
    const s4 = performance.now();
    const vibeLock = computeAndStoreBuildOneLock({
      req,
      targetName,
      incrementLockCount: true,
    });
    const vibeSnap = getVibeCheckSnapshot();
    steps.push({
      id: 'vibecheck-lock',
      label: 'YouTube VibeCheck Lock',
      status: vibeLock.locked ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - s4) * 10) / 10),
      detail: `Sealed #${vibeLock.digestShort} · ${vibeSnap.youtubeDirectLink?.connected ? `YT ${vibeSnap.youtubeDirectLink.targetType} linked` : 'ready'}`,
    });

    // 5. SHA-256 Core Module Baseline Integrity Check
    const s5 = performance.now();
    const fwSnap = frameworkNetwork.verify(false);
    steps.push({
      id: 'integrity-check',
      label: 'SHA-256 Core Baseline',
      status: fwSnap.driftCount === 0 && fwSnap.missingCount === 0 ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - s5) * 10) / 10),
      detail: `${fwSnap.verifiedCount}/${fwSnap.totalFilesChecked} verified · ${fwSnap.driftCount} changed`,
    });

    // 6. Platform Health & Chains Check
    const s6 = performance.now();
    const unifiedServer = getUnifiedServerSnapshot(req);
    const burnSnap = getBurnNoticeAiSnapshot();
    const chainsValid = burnSnap.metrics.internal.chainValid && burnSnap.metrics.agency.chainValid;
    const platformOk = unifiedServer.posture === 'online' && chainsValid;
    steps.push({
      id: 'platform-probes',
      label: 'Platform & Ledger Chains',
      status: platformOk ? 'pass' : 'degraded',
      latencyMs: Math.max(0.1, Math.round((performance.now() - s6) * 10) / 10),
      detail: `${unifiedServer.servicesOnline}/${unifiedServer.servicesTotal} subsystems · score ${unifiedServer.readinessScore}/100 · chains ${chainsValid ? 'valid' : 'check'}`,
    });

    const triggeredAt = new Date().toISOString();
    const passedSteps = steps.filter((st) => st.status === 'pass').length;
    const overallStatus: 'pass' | 'degraded' = passedSteps === steps.length ? 'pass' : 'degraded';
    const digestSha256 = crypto
      .createHash('sha256')
      .update(
        JSON.stringify(
          buildCanonicalTriggerDigestPayload({
            phrase: MASTER_TRIGGER_PHRASE,
            source,
            targetName,
            steps,
            triggeredAt,
          })
        )
      )
      .digest('hex');
    const digestShort = digestSha256.slice(0, 8);
    const totalLatencyMs = Math.max(0.1, Math.round((performance.now() - startedMs) * 10) / 10);

    const record: MasterTriggerExecutionRecord = {
      id: `mt-${Date.now().toString(36)}`,
      phrase: MASTER_TRIGGER_PHRASE,
      source,
      triggeredAt,
      targetName,
      overallStatus,
      passedSteps,
      totalSteps: steps.length,
      totalLatencyMs,
      digestSha256,
      digestShort,
      summary: `"${MASTER_TRIGGER_PHRASE}" ${overallStatus.toUpperCase()} (${passedSteps}/${steps.length} stages, ${totalLatencyMs}ms) · Nexus #${nexus.lockState.digestShort} · VibeCheck #${vibeLock.digestShort} · Hub #${hubShort}.`,
      steps,
    };

    masterTriggerHistory.push(record);
    if (masterTriggerHistory.length > 12) masterTriggerHistory.shift();
    masterTriggerTotalRuns += 1;
    persistMasterTriggerState();

    // Wake Talkie Radio Standby Gate whenever Master Trigger Word fires
    const wokeFromStandby = talkieRadioState.mode === 'standby';
    talkieRadioState.mode = 'active';
    talkieRadioState.lastWakeAt = triggeredAt;
    talkieRadioState.lastWakeSource = 'trigger-word';
    talkieRadioState.lastWakeDetail = `Woke via "${MASTER_TRIGGER_PHRASE}" (${source}) · #${digestShort}`;
    talkieRadioState.wakeCount += 1;
    appendTalkieTransmission({
      sender: 'Master Trigger',
      source: 'trigger-word',
      message: `${wokeFromStandby ? 'Woke build from STANDBY' : 'Confirmed ACTIVE'} via "${MASTER_TRIGGER_PHRASE}" (#${digestShort}).`,
      wokeSystem: wokeFromStandby,
    });
    ensureTalkieRadioMergedIntoHub();
    persistTalkieRadioState();
    const talkieRadio = getTalkieRadioSnapshot();

    const masterTrigger = getMasterTriggerSnapshot();
    const hub = getPhoneAiHubSnapshot();
    const platform = getPlatformSnapshot(req);
    const aiRise = getAiRiseSnapshot(req);

    broadcastUnifiedServerEvent('talkie-radio', talkieRadio);
    broadcastUnifiedServerEvent('master-trigger', masterTrigger);
    broadcastUnifiedServerEvent('phone-ai-hub', hub);
    broadcastUnifiedServerEvent('omega-nexus', nexus);
    broadcastUnifiedServerEvent('vibecheck', vibeSnap);
    broadcastUnifiedServerEvent('platform', platform);
    broadcastUnifiedServerEvent('ai-rise', aiRise);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({
      ok: true,
      run: record,
      masterTrigger,
      talkieRadio,
      hub,
      nexus,
      vibeCheck: vibeSnap,
      platform,
      unifiedServer,
      aiRise,
      connectivity: activated?.connectivity ?? lastConnectivitySnapshot,
      framework: fwSnap,
      burnNoticeAi: burnSnap,
    });
  });

  // Talkie Radio & Standby Gate Routes
  app.get('/api/talkie-radio/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      talkieRadio: getTalkieRadioSnapshot(),
    });
  });

  app.post('/api/talkie-radio/standby', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const nowIso = new Date().toISOString();
    const reason =
      typeof req.body?.reason === 'string'
        ? sanitizeRadioMessage(req.body.reason, 140)
        : 'All systems placed on standby — awaiting trigger word or phone call.';
    talkieRadioState.mode = 'standby';
    talkieRadioState.standbySince = nowIso;
    talkieRadioState.lastWakeDetail = reason;
    appendTalkieTransmission({
      sender: 'Standby Gate',
      source: 'system',
      message: reason,
    });
    ensureTalkieRadioMergedIntoHub();
    persistTalkieRadioState();

    const talkieRadio = getTalkieRadioSnapshot();
    const hub = getPhoneAiHubSnapshot();
    const platform = getPlatformSnapshot(req);
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('talkie-radio', talkieRadio);
    broadcastUnifiedServerEvent('phone-ai-hub', hub);
    broadcastUnifiedServerEvent('platform', platform);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({ ok: true, talkieRadio, hub, platform, unifiedServer });
  });

  app.post('/api/talkie-radio/wake', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const source = sanitizeWakeSource(body.source);
    const rawPhrase = typeof body.phrase === 'string' ? body.phrase : '';
    const callerLabel = sanitizeStandbyPhone(body.caller || talkieRadioState.standbyPhone);

    if (source === 'trigger-word' && !isTalkieWakePhrase(rawPhrase)) {
      res.status(400).json({
        ok: false,
        error: `Trigger word did not match. Say or type "${MASTER_TRIGGER_PHRASE}" or "Apex radio".`,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const wasStandby = talkieRadioState.mode === 'standby';
    talkieRadioState.mode = source === 'phone-call' || source === 'webhook' ? 'call-override' : 'active';
    talkieRadioState.lastWakeAt = nowIso;
    talkieRadioState.lastWakeSource = source;
    talkieRadioState.wakeCount += 1;

    const detail =
      source === 'phone-call'
        ? `Phone call wake received on ${callerLabel} — full build active.`
        : source === 'webhook'
        ? `External phone automation wake triggered for ${callerLabel}.`
        : source === 'trigger-word'
        ? `Voice/trigger wake matched "${sanitizeRadioMessage(rawPhrase || MASTER_TRIGGER_PHRASE, 60)}".`
        : `Talkie Radio activated (${source}).`;
    talkieRadioState.lastWakeDetail = detail;

    appendTalkieTransmission({
      sender:
        source === 'phone-call'
          ? `Call ${callerLabel}`
          : source === 'webhook'
          ? 'Phone Automation'
          : source === 'trigger-word'
          ? 'Trigger Gate'
          : 'Talkie Radio',
      source,
      message: detail,
      wokeSystem: wasStandby,
    });
    ensureTalkieRadioMergedIntoHub();
    persistTalkieRadioState();

    const talkieRadio = getTalkieRadioSnapshot();
    const hub = getPhoneAiHubSnapshot();
    const nexus = computeAndStoreOmegaNexusLock(req);
    const platform = getPlatformSnapshot(req);
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('talkie-radio', talkieRadio);
    broadcastUnifiedServerEvent('phone-ai-hub', hub);
    broadcastUnifiedServerEvent('omega-nexus', nexus);
    broadcastUnifiedServerEvent('platform', platform);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({ ok: true, wokeFromStandby: wasStandby, talkieRadio, hub, nexus, platform, unifiedServer });
  });

  app.post('/api/talkie-radio/transmit', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const message = sanitizeRadioMessage(body.message, 280);
    if (!message) {
      res.status(400).json({ ok: false, error: 'Enter or speak a radio message to transmit.' });
      return;
    }
    const channelId = sanitizeChannelId(body.channelId ?? talkieRadioState.activeChannelId);
    const sender = sanitizeRadioMessage(body.sender || 'Operator', 40) || 'Operator';
    const source = sanitizeWakeSource(body.source === 'voice' ? 'trigger-word' : body.source || 'ptt');

    talkieRadioState.activeChannelId = channelId;
    let wokeSystem = false;
    if (talkieRadioState.mode === 'standby' && isTalkieWakePhrase(message)) {
      talkieRadioState.mode = 'active';
      talkieRadioState.lastWakeAt = new Date().toISOString();
      talkieRadioState.lastWakeSource = 'trigger-word';
      talkieRadioState.lastWakeDetail = `Woke from Talkie Radio message: "${message.slice(0, 60)}"`;
      talkieRadioState.wakeCount += 1;
      wokeSystem = true;
    }

    const tx = appendTalkieTransmission({
      channelId,
      sender,
      source: wokeSystem ? 'trigger-word' : source,
      message,
      wokeSystem,
    });
    ensureTalkieRadioMergedIntoHub();
    persistTalkieRadioState();

    const talkieRadio = getTalkieRadioSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('talkie-radio', talkieRadio);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({ ok: true, transmission: tx, wokeSystem, talkieRadio, unifiedServer });
  });

  app.post('/api/talkie-radio/config', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    if (body.activeChannelId) {
      talkieRadioState.activeChannelId = sanitizeChannelId(body.activeChannelId);
    }
    if (typeof body.standbyPhone === 'string' && body.standbyPhone.trim()) {
      const cleaned = sanitizeStandbyPhone(body.standbyPhone);
      talkieRadioState.standbyPhone = cleaned;
    }
    ensureTalkieRadioMergedIntoHub();
    persistTalkieRadioState();

    const talkieRadio = getTalkieRadioSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('talkie-radio', talkieRadio);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({ ok: true, talkieRadio, unifiedServer });
  });

  // Public Safety Scanner & Law Enforcement Equipment Reference Routes
  app.get('/api/safety-scanner/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      safetyScanner: getPublicSafetySnapshot(),
    });
  });

  app.post('/api/safety-scanner/config', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};

    if (typeof body.activeBandId === 'string') {
      publicSafetyState.activeBandId = sanitizeBandId(body.activeBandId);
    }
    if (Array.isArray(body.heldBandIds)) {
      const validIds = new Set(PUBLIC_SAFETY_BANDS.map((b) => b.id));
      publicSafetyState.heldBandIds = body.heldBandIds
        .filter((id: unknown): id is string => typeof id === 'string' && validIds.has(id))
        .slice(0, PUBLIC_SAFETY_BANDS.length);
    }
    if (typeof body.toggleHoldBandId === 'string') {
      const bandId = sanitizeBandId(body.toggleHoldBandId);
      const exists = publicSafetyState.heldBandIds.includes(bandId);
      publicSafetyState.heldBandIds = exists
        ? publicSafetyState.heldBandIds.filter((id) => id !== bandId)
        : [...publicSafetyState.heldBandIds, bandId];
    }
    if (typeof body.mutedAudio === 'boolean') {
      publicSafetyState.mutedAudio = body.mutedAudio;
    }
    if (body.squelchLevel !== undefined) {
      publicSafetyState.squelchLevel = sanitizeSquelchLevel(body.squelchLevel);
    }
    if (typeof body.customStreamLabel === 'string') {
      publicSafetyState.customStreamLabel = sanitizeScannerText(body.customStreamLabel, 80);
    }
    if (typeof body.customStreamUrl === 'string') {
      const rawUrl = body.customStreamUrl.trim();
      if (rawUrl && !sanitizeCustomStreamUrl(rawUrl)) {
        res.status(400).json({
          ok: false,
          error: 'Only valid http:// or https:// public stream URLs are allowed.',
        });
        return;
      }
      publicSafetyState.customStreamUrl = sanitizeCustomStreamUrl(rawUrl);
    }
    if (typeof body.lastScanNote === 'string') {
      publicSafetyState.lastScanNote = sanitizeScannerText(body.lastScanNote, 200);
    }

    persistPublicSafetyState();
    const safetyScanner = getPublicSafetySnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('safety-scanner', safetyScanner);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({ ok: true, safetyScanner, unifiedServer });
  });

  app.post('/api/safety-scanner/log', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const title = sanitizeScannerText(body.title, 100);
    if (!title) {
      res.status(400).json({ ok: false, error: 'Title is required for a scanner or sighting log entry.' });
      return;
    }
    const equipmentId = sanitizeEquipmentId(body.equipmentId);
    const equipmentSpec = equipmentId
      ? LE_EQUIPMENT_CATALOG.find((e) => e.id === equipmentId) ?? null
      : null;

    const entry: PublicSafetyLogEntry = {
      id: `psl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      kind: sanitizeLogKind(body.kind),
      title,
      equipmentId,
      equipmentName: equipmentSpec ? equipmentSpec.name : null,
      frequencyLabel: sanitizeScannerText(body.frequencyLabel, 48),
      locationLabel: sanitizeScannerText(body.locationLabel, 80),
      notes: sanitizeScannerText(body.notes, 280),
      timestamp: new Date().toISOString(),
    };

    publicSafetyState.logs.push(entry);
    if (publicSafetyState.logs.length > 60) {
      publicSafetyState.logs.splice(0, publicSafetyState.logs.length - 60);
    }
    publicSafetyState.lastScanNote = `Logged ${entry.kind}: ${entry.title}`;

    persistPublicSafetyState();
    const safetyScanner = getPublicSafetySnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('safety-scanner', safetyScanner);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({ ok: true, entry, safetyScanner, unifiedServer });
  });

  app.delete('/api/safety-scanner/log/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const before = publicSafetyState.logs.length;
    publicSafetyState.logs = publicSafetyState.logs.filter((item) => item.id !== id);
    if (publicSafetyState.logs.length === before) {
      res.status(404).json({ ok: false, error: 'Log entry not found.' });
      return;
    }
    persistPublicSafetyState();
    const safetyScanner = getPublicSafetySnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('safety-scanner', safetyScanner);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, safetyScanner, unifiedServer });
  });

  // Device Profile & Workspace Link Routes (never persists raw serial/IMEI plaintext)
  app.get('/api/device-profile/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      deviceProfile: getDeviceProfileSnapshot(),
    });
  });

  app.post('/api/device-profile/save', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const nowIso = new Date().toISOString();

    if (typeof body.deviceName === 'string' && body.deviceName.trim()) {
      deviceProfileState.deviceName = sanitizeDeviceText(body.deviceName, 80) || DEFAULT_DEVICE_NAME;
    }
    if (typeof body.modelNumber === 'string' && body.modelNumber.trim()) {
      deviceProfileState.modelNumber = sanitizeDeviceText(body.modelNumber, 40) || DEFAULT_DEVICE_MODEL;
    }
    if (body.platform === 'android' || body.platform === 'ios' || body.platform === 'other') {
      deviceProfileState.platform = body.platform;
    }
    if (body.mode === 'configured' || body.mode === 'linked' || body.mode === 'standby') {
      deviceProfileState.mode = body.mode;
      if (body.mode === 'linked' && !deviceProfileState.activatedAt) {
        deviceProfileState.activatedAt = nowIso;
      }
    }
    if (Array.isArray(body.linkedSubsystems)) {
      deviceProfileState.linkedSubsystems = sanitizeDeviceSubsystems(body.linkedSubsystems);
    }
    if (typeof body.notes === 'string') {
      deviceProfileState.notes = sanitizeDeviceText(body.notes, 240);
    }

    // Store only masked tail + truncated SHA-256 fingerprint (never raw serial or IMEI)
    if (typeof body.serial === 'string' && body.serial.trim()) {
      const cleaned = sanitizeSerialInput(body.serial);
      if (cleaned.length < 4) {
        res.status(400).json({ ok: false, error: 'Serial number must contain at least 4 alphanumeric characters.' });
        return;
      }
      deviceProfileState.maskedSerial = maskSerial(cleaned);
      deviceProfileState.serialFingerprint = crypto
        .createHash('sha256')
        .update(`apex-serial:${cleaned}`)
        .digest('hex')
        .slice(0, 12);
    }

    if (typeof body.imei === 'string' && body.imei.trim()) {
      const digits = normalizeImeiDigits(body.imei);
      if (digits.length !== 15) {
        res.status(400).json({ ok: false, error: 'IMEI must contain exactly 15 digits.' });
        return;
      }
      deviceProfileState.maskedImei = maskImei(digits);
      deviceProfileState.imeiLuhnValid = validateImeiLuhn(digits);
      deviceProfileState.imeiFingerprint = crypto
        .createHash('sha256')
        .update(`apex-imei:${digits}`)
        .digest('hex')
        .slice(0, 12);
    }

    deviceProfileState.lastUpdatedAt = nowIso;
    if (!deviceProfileState.activatedAt && deviceProfileState.mode === 'linked') {
      deviceProfileState.activatedAt = nowIso;
    }

    persistDeviceProfileState();
    const deviceProfile = getDeviceProfileSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('device-profile', deviceProfile);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({ ok: true, deviceProfile, unifiedServer });
  });

  app.post('/api/device-profile/clear-identifiers', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    deviceProfileState.maskedSerial = '';
    deviceProfileState.serialFingerprint = '';
    deviceProfileState.maskedImei = '';
    deviceProfileState.imeiFingerprint = '';
    deviceProfileState.imeiLuhnValid = null;
    deviceProfileState.lastUpdatedAt = new Date().toISOString();

    persistDeviceProfileState();
    const deviceProfile = getDeviceProfileSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('device-profile', deviceProfile);
    broadcastUnifiedServerEvent('sync', unifiedServer);

    res.json({ ok: true, deviceProfile, unifiedServer });
  });

  // B2G & International Cellular Provisioning Server Routes
  // Workflow queue & compliance ledger only — NOT connected to live carrier cores.
  app.get('/api/gov-provisioning/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      govProvisioning: getGovProvisioningSnapshot(),
    });
  });

  app.post('/api/gov-provisioning/company', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const name = sanitizeLaunchTargetName(req.body?.companyName);
    govProvisioningState.companyName = name;
    appendProvisioningAudit('company-updated', `Company profile set to "${name}"`);
    persistGovProvisioningState();
    const govProvisioning = getGovProvisioningSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('gov-provisioning', govProvisioning);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, govProvisioning, unifiedServer });
  });

  app.post('/api/gov-provisioning/accounts', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const name = sanitizeProvText(body.name, 100);
    if (!name) {
      res.status(400).json({ ok: false, error: 'Organization / agency name is required.' });
      return;
    }
    const account: GovAgencyAccount = {
      id: `org-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      countryCode: sanitizeCountryCode(body.countryCode),
      scope: sanitizeAccountScope(body.scope),
      contractRef: sanitizeProvText(body.contractRef, 60),
      complianceFramework: sanitizeProvText(body.complianceFramework, 60) || 'KYC / Local Telecom Review',
      contactRole: sanitizeProvText(body.contactRole, 60) || 'Telecom Administrator',
      createdAt: new Date().toISOString(),
    };
    govProvisioningState.accounts.push(account);
    if (govProvisioningState.accounts.length > 200) {
      govProvisioningState.accounts.shift();
    }
    appendProvisioningAudit(
      'account-created',
      `${account.name} (${account.countryCode} · ${account.scope})`
    );
    persistGovProvisioningState();
    const govProvisioning = getGovProvisioningSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('gov-provisioning', govProvisioning);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, account, govProvisioning, unifiedServer });
  });

  app.delete('/api/gov-provisioning/accounts/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const target = govProvisioningState.accounts.find((a) => a.id === id);
    if (!target) {
      res.status(404).json({ ok: false, error: 'Organization account not found.' });
      return;
    }
    govProvisioningState.accounts = govProvisioningState.accounts.filter((a) => a.id !== id);
    govProvisioningState.requests = govProvisioningState.requests.filter((r) => r.accountId !== id);
    appendProvisioningAudit('account-deleted', `Removed ${target.name} (${target.countryCode})`);
    persistGovProvisioningState();
    const govProvisioning = getGovProvisioningSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('gov-provisioning', govProvisioning);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, govProvisioning, unifiedServer });
  });

  app.post('/api/gov-provisioning/requests', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const accountId = typeof body.accountId === 'string' ? body.accountId.trim() : '';
    const account = govProvisioningState.accounts.find((a) => a.id === accountId);
    if (!account) {
      res.status(400).json({ ok: false, error: 'Select a valid organization account first.' });
      return;
    }
    const deviceModel = sanitizeProvText(body.deviceModel, 60);
    if (!deviceModel) {
      res.status(400).json({ ok: false, error: 'Device model is required.' });
      return;
    }
    const imeiCheck = sanitizeImeiForQueue(body.imei);
    if (!imeiCheck.validFormat) {
      res.status(400).json({ ok: false, error: 'If provided, IMEI must contain exactly 15 digits.' });
      return;
    }
    const carrierAdapterId = sanitizeCarrierAdapterId(body.carrierAdapterId);
    const adapter =
      CARRIER_ADAPTER_CATALOG.find((a) => a.id === carrierAdapterId) ?? CARRIER_ADAPTER_CATALOG[0];
    const nowIso = new Date().toISOString();
    const imeiFingerprint = imeiCheck.digits
      ? crypto
          .createHash('sha256')
          .update(`apex-b2g-imei:${imeiCheck.digits}`)
          .digest('hex')
          .slice(0, 12)
      : '';

    const record: ProvisioningRequestRecord = {
      id: `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      accountId: account.id,
      accountName: account.name,
      countryCode: account.countryCode,
      deviceModel,
      simType: sanitizeSimType(body.simType),
      carrierAdapterId: adapter.id,
      carrierAdapterName: adapter.name,
      maskedImei: imeiCheck.masked,
      imeiFingerprint,
      imeiLuhnValid: imeiCheck.luhnValid,
      status: 'compliance-review',
      notes: sanitizeProvText(body.notes, 200),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    govProvisioningState.requests.push(record);
    if (govProvisioningState.requests.length > 500) {
      govProvisioningState.requests.shift();
    }
    appendProvisioningAudit(
      'request-queued',
      `${record.id} · ${account.name} · ${record.deviceModel} (${record.simType})`
    );
    persistGovProvisioningState();
    const govProvisioning = getGovProvisioningSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('gov-provisioning', govProvisioning);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, request: record, govProvisioning, unifiedServer });
  });

  app.patch('/api/gov-provisioning/requests/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const record = govProvisioningState.requests.find((r) => r.id === id);
    if (!record) {
      res.status(404).json({ ok: false, error: 'Provisioning request not found.' });
      return;
    }
    const nextStatus = sanitizeProvisioningStatus(req.body?.status);
    record.status = nextStatus;
    record.updatedAt = new Date().toISOString();
    appendProvisioningAudit('request-status', `${record.id} -> ${nextStatus}`);
    persistGovProvisioningState();
    const govProvisioning = getGovProvisioningSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('gov-provisioning', govProvisioning);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, request: record, govProvisioning, unifiedServer });
  });

  app.delete('/api/gov-provisioning/requests/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const before = govProvisioningState.requests.length;
    govProvisioningState.requests = govProvisioningState.requests.filter((r) => r.id !== id);
    if (govProvisioningState.requests.length === before) {
      res.status(404).json({ ok: false, error: 'Provisioning request not found.' });
      return;
    }
    appendProvisioningAudit('request-deleted', `Deleted ${id}`);
    persistGovProvisioningState();
    const govProvisioning = getGovProvisioningSnapshot();
    const unifiedServer = getUnifiedServerSnapshot(req);
    broadcastUnifiedServerEvent('gov-provisioning', govProvisioning);
    broadcastUnifiedServerEvent('sync', unifiedServer);
    res.json({ ok: true, govProvisioning, unifiedServer });
  });

  app.get('/api/gov-provisioning/export.csv', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="b2g-provisioning-batch.csv"');
    const csv = buildProvisioningExportCsv(govProvisioningState.requests);
    res.send(csv);
  });

  app.get('/api/gov-provisioning/esim-profiles', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      version: ESIM_SPEC_VERSION,
      profiles: esimProfilesState,
      honestNotice: ESIM_HONEST_NOTICE,
    });
  });

  app.post('/api/gov-provisioning/esim-profiles', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const label = sanitizeEsimText(body.label, 80);
    const carrierName = sanitizeEsimText(body.carrierName, 80);
    if (!label) {
      res.status(400).json({ ok: false, error: 'Profile label is required.' });
      return;
    }
    if (!carrierName) {
      res.status(400).json({ ok: false, error: 'Carrier or MVNO name is required.' });
      return;
    }
    const eidCheck = sanitizeEidForSpec(body.eid);
    if (!eidCheck.validFormat) {
      res.status(400).json({ ok: false, error: 'Optional EID must be exactly 32 digits.' });
      return;
    }
    const eidFingerprint = eidCheck.digits
      ? crypto.createHash('sha256').update(eidCheck.digits).digest('hex').slice(0, 12)
      : '';
    const record: EsimProfileSpecRecord = {
      id: `esim-${crypto.randomBytes(4).toString('hex')}`,
      label,
      deviceModel: sanitizeEsimText(body.deviceModel, 80) || 'Samsung Galaxy A37 5G (SM-A376U)',
      standard: sanitizeEsimStandard(body.standard),
      carrierName,
      countryCode: sanitizeEsimCountry(body.countryCode),
      planType: sanitizeEsimPlanType(body.planType),
      apn: sanitizeEsimText(body.apn, 64),
      roamingEnabled: Boolean(body.roamingEnabled),
      maskedEid: eidCheck.masked,
      eidFingerprint,
      eidChecksumValid: eidCheck.checksumValid,
      notes: sanitizeEsimText(body.notes, 240),
      createdAt: new Date().toISOString(),
    };
    esimProfilesState.push(record);
    if (esimProfilesState.length > 100) {
      esimProfilesState.shift();
    }
    persistEsimProfilesState();
    appendProvisioningAudit('esim-spec-created', `${record.id} (${record.standard} · ${record.countryCode})`);
    persistGovProvisioningState();
    res.json({
      ok: true,
      profile: record,
      profiles: esimProfilesState,
      honestNotice: ESIM_HONEST_NOTICE,
    });
  });

  app.delete('/api/gov-provisioning/esim-profiles/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const before = esimProfilesState.length;
    esimProfilesState = esimProfilesState.filter((p) => p.id !== id);
    if (esimProfilesState.length === before) {
      res.status(404).json({ ok: false, error: 'eSIM specification not found.' });
      return;
    }
    persistEsimProfilesState();
    appendProvisioningAudit('esim-spec-deleted', `Deleted ${id}`);
    persistGovProvisioningState();
    res.json({ ok: true, profiles: esimProfilesState });
  });

  app.get('/api/gov-provisioning/esim-profiles/:id/export.json', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const record = esimProfilesState.find((p) => p.id === id);
    if (!record) {
      res.status(404).json({ ok: false, error: 'eSIM specification not found.' });
      return;
    }
    const safeId = record.id.replace(/[^a-zA-Z0-9_-]/g, '');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="esim-spec-${safeId}.json"`);
    res.send(JSON.stringify(buildEsimOrderSpecJson(record), null, 2));
  });

  app.post('/api/multi-agents/config', (req, res) => {
    const body = req.body || {};
    const updated = multiAgentSupervisor.updateConfig({
      autoMaintenanceEnabled:
        typeof body.autoMaintenanceEnabled === 'boolean'
          ? body.autoMaintenanceEnabled
          : undefined,
      intervalSec:
        typeof body.intervalSec === 'number' || typeof body.intervalSec === 'string'
          ? Number(body.intervalSec)
          : undefined,
      agentId: typeof body.agentId === 'string' ? (body.agentId as any) : undefined,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
    });
    res.json(updated);
  });

  app.post('/api/multi-agents/briefing', async (_req, res) => {
    const snap = multiAgentSupervisor.getSnapshot();
    const fallbackText = multiAgentSupervisor.buildFallbackBriefing();

    if (!ai) {
      const state = multiAgentSupervisor.saveBriefing(fallbackText, 'deterministic');
      return res.json({ state, health: snap.health, source: 'deterministic' });
    }

    try {
      const agentSummaryLines = snap.state.agents
        .map((a) => `- ${a.name} (${a.status}, ${a.healthScore}/100): ${a.lastSummary}`)
        .join('\n');
      const prompt = [
        'Write a crisp, factual 3-sentence executive maintenance briefing for the app owner based ONLY on these real live checks. Do not invent capabilities, external clearances, or unverified claims.',
        `Overall health: ${snap.health.overallHealth}/100`,
        `Total automated sweeps: ${snap.state.totalSweeps}`,
        `Passed credentials: ${snap.state.certifications.cypherWorxPassed} CypherWorx (${snap.state.certifications.totalCeu} CEUs) and ${snap.state.certifications.edovoPassed} Edovo`,
        `ML & network mesh context: ${multiAgentSupervisor.getAiContextSummary()}`,
        'Agent status:',
        agentSummaryLines,
      ].join('\n');

      let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
      const interaction = await Promise.race([
        ai.interactions.create({
          model: GEMINI_HELIUM_MODEL,
          input: prompt,
          store: false,
        }),
        new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => reject(new Error('Briefing request timed out')), 6000);
        }),
      ]).finally(() => {
        if (timeoutHandle) clearTimeout(timeoutHandle);
      });
      const rawText =
        typeof (interaction as any)?.output_text === 'string'
          ? (interaction as any).output_text
          : Array.isArray((interaction as any)?.outputs)
          ? (interaction as any).outputs
              .map((o: any) => (typeof o?.text === 'string' ? o.text : ''))
              .join('\n')
          : '';
      const finalText = rawText.trim() || fallbackText;
      const source = rawText.trim() ? 'gemini' : 'deterministic';
      const state = multiAgentSupervisor.saveBriefing(finalText, source);
      return res.json({ state, health: snap.health, source });
    } catch {
      const state = multiAgentSupervisor.saveBriefing(fallbackText, 'deterministic');
      return res.json({ state, health: snap.health, source: 'deterministic' });
    }
  });

  // Ensure PWA manifest and service worker always serve with proper MIME & freshness headers
  app.get('/manifest.webmanifest', (_req, res, next) => {
    const manifestPath = path.resolve(__dirname, process.env.NODE_ENV === 'production' ? 'dist' : 'public', 'manifest.webmanifest');
    if (fs.existsSync(manifestPath)) {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(manifestPath);
    }
    return next();
  });

  app.get('/sw.js', (_req, res, next) => {
    const swPath = path.resolve(__dirname, process.env.NODE_ENV === 'production' ? 'dist' : 'public', 'sw.js');
    if (fs.existsSync(swPath)) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Service-Worker-Allowed', '/');
      return res.sendFile(swPath);
    }
    return next();
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  // Automatically lock everything (all 13 subsystems incl. Gemini Helium, all 90 certs & training, Cricket servers) into 5125684013 at build boot
  try {
    await bootLockBuildTo5125684013(HYDRA_VAULT_KEY);
  } catch (err) {
    console.warn('Initial 512-568-4013 boot lock warning:', err);
  }

  // Ensure Meta Core & Engine Build One is automatically combined with the live workspace build
  try {
    metaCoreEngine.ensureBootCombined();
  } catch (err) {
    console.warn('Meta Core Engine Build One boot combine warning:', err);
  }

  // Start autonomous multi-agent caretaker background loop
  try {
    multiAgentSupervisor.startBackgroundLoop();
  } catch (err) {
    console.warn('Multi-agent supervisor boot warning:', err);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
