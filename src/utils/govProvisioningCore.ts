import { maskImei, normalizeImeiDigits, validateImeiLuhn } from './deviceProfileCore';
import { DEFAULT_LAUNCH_TARGET_NAME, sanitizeLaunchTargetName } from './unifiedServerCore';

export const GOV_PROVISIONING_VERSION = '1.0.0';

export type GovAccountScope = 'us-federal' | 'us-state-local' | 'international-gov' | 'enterprise';
export type SimType = 'esim' | 'physical-sim' | 'dual-sim';
export type ProvisioningStatus =
  | 'draft'
  | 'compliance-review'
  | 'ready-for-carrier'
  | 'carrier-handoff-exported'
  | 'cancelled';

export type AdapterReadinessStatus = 'credentials-required' | 'env-configured';

export interface CarrierAdapterSpec {
  id: string;
  name: string;
  region: string;
  protocol: string;
  status: 'credentials-required';
  notes: string;
  requiredEnvVars: readonly string[];
  portalUrl: string | null;
  portalLabel: string;
  onboardingStep: string;
}

export interface AdapterReadinessItem {
  adapterId: string;
  status: AdapterReadinessStatus;
  configuredCount: number;
  requiredCount: number;
  configuredVars: string[];
  missingVars: string[];
}

export interface OnboardingChecklistStep {
  id: string;
  title: string;
  detail: string;
}

export interface GovAgencyAccount {
  id: string;
  name: string;
  countryCode: string;
  scope: GovAccountScope;
  contractRef: string;
  complianceFramework: string;
  contactRole: string;
  createdAt: string;
}

export interface ProvisioningRequestRecord {
  id: string;
  accountId: string;
  accountName: string;
  countryCode: string;
  deviceModel: string;
  simType: SimType;
  carrierAdapterId: string;
  carrierAdapterName: string;
  maskedImei: string;
  imeiFingerprint: string;
  imeiLuhnValid: boolean | null;
  status: ProvisioningStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProvisioningAuditEntry {
  seq: number;
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  prevHash: string;
  entryHash: string;
}

export interface GovProvisioningState {
  companyName: string;
  accounts: GovAgencyAccount[];
  requests: ProvisioningRequestRecord[];
  auditLog: ProvisioningAuditEntry[];
}

export interface GovProvisioningSnapshot {
  appName: string;
  version: string;
  companyName: string;
  apiBasePath: string;
  adapters: readonly CarrierAdapterSpec[];
  adapterReadiness: AdapterReadinessItem[];
  onboardingChecklist: readonly OnboardingChecklistStep[];
  accounts: GovAgencyAccount[];
  requests: ProvisioningRequestRecord[];
  auditLog: ProvisioningAuditEntry[];
  metrics: {
    totalAccounts: number;
    internationalAccounts: number;
    totalRequests: number;
    draftCount: number;
    complianceReviewCount: number;
    readyForCarrierCount: number;
    exportedCount: number;
    cancelledCount: number;
    auditEntries: number;
    envConfiguredAdapters: number;
    credentialsRequiredAdapters: number;
  };
  regulatoryNotice: string;
}

export const REGULATORY_NOTICE =
  'Workflow & order-queue server only — NOT connected to live cellular carrier cores (HLR/HSS/SM-DP+), does NOT activate real SIMs/eSIMs, and does NOT certify government authorization. Real domestic or international government provisioning requires wholesale carrier/MVNO agreements, regulatory approval (e.g., FCC/FirstNet/local telecom regulators), formal KYC, and live carrier API credentials. Sensitive IMEIs are never stored in plaintext (only masked tail + SHA-256 fingerprint).';

export const COMPANY_ONBOARDING_CHECKLIST: readonly OnboardingChecklistStep[] = [
  {
    id: 'step-entity',
    title: '1. Verify Legal Entity & Tax Registration',
    detail: 'Prepare registered company name, EIN/tax ID, corporate address, and authorized signatory documentation.',
  },
  {
    id: 'step-contract',
    title: '2. Sign Carrier, MVNO, or SM-DP+ Agreement',
    detail: 'Apply through the official carrier or GSMA-certified vendor portal for wholesale, reseller, or IoT API access.',
  },
  {
    id: 'step-compliance',
    title: '3. Complete KYC & Telecom Regulatory Approval',
    detail: 'Clear government eligibility verification (e.g., FirstNet public-safety approval, FCC/local telecom licensing, and sanctions checks).',
  },
  {
    id: 'step-secrets',
    title: '4. Store Issued Credentials in Server Secrets',
    detail: 'Configure carrier-issued API keys, OAuth client IDs, or mTLS certificate paths strictly in server-side environment secrets (never in browser UI).',
  },
];

export const CARRIER_ADAPTER_CATALOG: readonly CarrierAdapterSpec[] = [
  {
    id: 'adapter-gsma-smdp',
    name: 'GSMA SM-DP+ (eSIM Standard)',
    region: 'Global',
    protocol: 'SGP.22 / SGP.32 REST/TLS',
    status: 'credentials-required',
    notes: 'Requires certified SM-DP+ vendor agreement and mutual-TLS certificates.',
    requiredEnvVars: ['GSMA_SMDP_BASE_URL', 'GSMA_SMDP_CLIENT_CERT_PATH', 'GSMA_SMDP_CLIENT_KEY_PATH'],
    portalUrl: 'https://www.gsma.com/solutions-and-impact/technologies/esim/',
    portalLabel: 'GSMA eSIM Specifications',
    onboardingStep: 'Contract with a GSMA SAS-accredited SM-DP+ vendor to receive endpoint URL and mTLS certificates.',
  },
  {
    id: 'adapter-att-firstnet',
    name: 'AT&T FirstNet / Control Center',
    region: 'US Public Safety',
    protocol: 'Cisco Jasper / REST API',
    status: 'credentials-required',
    notes: 'Requires verified public-safety agency eligibility and wholesale API keys.',
    requiredEnvVars: ['ATT_FIRSTNET_API_BASE_URL', 'ATT_FIRSTNET_API_KEY', 'ATT_FIRSTNET_ACCOUNT_ID'],
    portalUrl: 'https://developer.firstnet.com/',
    portalLabel: 'FirstNet Developer Portal',
    onboardingStep: 'Register organization in FirstNet Developer Portal and complete public-safety eligibility review.',
  },
  {
    id: 'adapter-verizon-b2g',
    name: 'Verizon ThingSpace / Gov',
    region: 'United States',
    protocol: 'REST / OAuth 2.0',
    status: 'credentials-required',
    notes: 'Requires authorized enterprise/government reseller contract.',
    requiredEnvVars: [
      'VERIZON_THINGSPACE_BASE_URL',
      'VERIZON_THINGSPACE_CLIENT_ID',
      'VERIZON_THINGSPACE_CLIENT_SECRET',
    ],
    portalUrl: 'https://thingspace.verizon.com/',
    portalLabel: 'Verizon ThingSpace Portal',
    onboardingStep: 'Create a ThingSpace business account and request OAuth 2.0 credentials for government/IoT provisioning.',
  },
  {
    id: 'adapter-tmobile-gov',
    name: 'T-Mobile for Government / IoT',
    region: 'United States',
    protocol: 'REST / Partner Portal',
    status: 'credentials-required',
    notes: 'Requires carrier partner onboarding and sandbox credentials.',
    requiredEnvVars: ['TMOBILE_GOV_BASE_URL', 'TMOBILE_GOV_API_KEY'],
    portalUrl: 'https://www.t-mobile.com/business',
    portalLabel: 'T-Mobile Business Portal',
    onboardingStep: 'Initiate government/enterprise partner onboarding to obtain sandbox and production API access.',
  },
  {
    id: 'adapter-intl-roaming',
    name: 'International Wholesale MVNO',
    region: 'EU / UK / APAC / LATAM',
    protocol: 'Wholesale API / SFTP Batch',
    status: 'credentials-required',
    notes: 'Requires bilateral country compliance and local telecom licensing.',
    requiredEnvVars: ['INTL_MVNO_BASE_URL', 'INTL_MVNO_API_KEY', 'INTL_MVNO_PARTNER_ID'],
    portalUrl: null,
    portalLabel: 'Bilateral Carrier / MVNO Contract',
    onboardingStep: 'No single global portal exists; execute bilateral MVNO/roaming agreements per target country.',
  },
];

export function evaluateAdapterReadiness(
  adapter: CarrierAdapterSpec,
  envPresence: Record<string, boolean> = {}
): AdapterReadinessItem {
  const configuredVars: string[] = [];
  const missingVars: string[] = [];
  for (const key of adapter.requiredEnvVars) {
    if (envPresence[key] === true) {
      configuredVars.push(key);
    } else {
      missingVars.push(key);
    }
  }
  const requiredCount = adapter.requiredEnvVars.length;
  const configuredCount = configuredVars.length;
  const status: AdapterReadinessStatus =
    requiredCount > 0 && missingVars.length === 0 ? 'env-configured' : 'credentials-required';
  return {
    adapterId: adapter.id,
    status,
    configuredCount,
    requiredCount,
    configuredVars,
    missingVars,
  };
}

const VALID_SCOPES = new Set<GovAccountScope>([
  'us-federal',
  'us-state-local',
  'international-gov',
  'enterprise',
]);

const VALID_SIM_TYPES = new Set<SimType>(['esim', 'physical-sim', 'dual-sim']);

const VALID_STATUSES = new Set<ProvisioningStatus>([
  'draft',
  'compliance-review',
  'ready-for-carrier',
  'carrier-handoff-exported',
  'cancelled',
]);

export function createInitialGovProvisioningState(
  companyName: string = DEFAULT_LAUNCH_TARGET_NAME
): GovProvisioningState {
  return {
    companyName: sanitizeLaunchTargetName(companyName),
    accounts: [],
    requests: [],
    auditLog: [],
  };
}

export function sanitizeProvText(raw: unknown, maxLen: number = 120): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeCountryCode(raw: unknown): string {
  if (typeof raw !== 'string') return 'US';
  const cleaned = raw.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
  return cleaned.length === 2 ? cleaned : 'US';
}

export function sanitizeAccountScope(raw: unknown): GovAccountScope {
  if (typeof raw === 'string' && VALID_SCOPES.has(raw as GovAccountScope)) {
    return raw as GovAccountScope;
  }
  return 'us-state-local';
}

export function sanitizeSimType(raw: unknown): SimType {
  if (typeof raw === 'string' && VALID_SIM_TYPES.has(raw as SimType)) {
    return raw as SimType;
  }
  return 'esim';
}

export function sanitizeProvisioningStatus(raw: unknown): ProvisioningStatus {
  if (typeof raw === 'string' && VALID_STATUSES.has(raw as ProvisioningStatus)) {
    return raw as ProvisioningStatus;
  }
  return 'draft';
}

export function sanitizeCarrierAdapterId(raw: unknown): string {
  if (typeof raw === 'string' && CARRIER_ADAPTER_CATALOG.some((a) => a.id === raw.trim())) {
    return raw.trim();
  }
  return CARRIER_ADAPTER_CATALOG[0].id;
}

export function sanitizeImeiForQueue(raw: unknown): {
  validFormat: boolean;
  digits: string;
  masked: string;
  luhnValid: boolean | null;
} {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { validFormat: true, digits: '', masked: '', luhnValid: null };
  }
  const digits = normalizeImeiDigits(raw);
  if (digits.length !== 15) {
    return { validFormat: false, digits: '', masked: '', luhnValid: false };
  }
  return {
    validFormat: true,
    digits,
    masked: maskImei(digits),
    luhnValid: validateImeiLuhn(digits),
  };
}

export function csvEscapeCell(value: unknown): string {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function buildProvisioningExportCsv(requests: readonly ProvisioningRequestRecord[]): string {
  const headers = [
    'RequestID',
    'AccountName',
    'Country',
    'DeviceModel',
    'SimType',
    'CarrierAdapter',
    'MaskedIMEI',
    'IMEIFingerprint',
    'LuhnValid',
    'Status',
    'CreatedAt',
    'Notes',
  ];
  const rows = requests.map((r) =>
    [
      r.id,
      r.accountName,
      r.countryCode,
      r.deviceModel,
      r.simType,
      r.carrierAdapterName,
      r.maskedImei,
      r.imeiFingerprint,
      r.imeiLuhnValid === null ? '' : String(r.imeiLuhnValid),
      r.status,
      r.createdAt,
      r.notes,
    ]
      .map(csvEscapeCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function evaluateGovProvisioningSnapshot(options: {
  state: GovProvisioningState;
  envPresence?: Record<string, boolean>;
}): GovProvisioningSnapshot {
  const { state, envPresence = {} } = options;
  const internationalAccounts = state.accounts.filter((a) => a.scope === 'international-gov').length;
  const countStatus = (status: ProvisioningStatus) =>
    state.requests.filter((r) => r.status === status).length;
  const adapterReadiness = CARRIER_ADAPTER_CATALOG.map((adapter) =>
    evaluateAdapterReadiness(adapter, envPresence)
  );
  const envConfiguredAdapters = adapterReadiness.filter((r) => r.status === 'env-configured').length;
  const credentialsRequiredAdapters = adapterReadiness.length - envConfiguredAdapters;

  return {
    appName: 'B2G & International Cellular Provisioning Server',
    version: GOV_PROVISIONING_VERSION,
    companyName: sanitizeLaunchTargetName(state.companyName),
    apiBasePath: '/api/gov-provisioning',
    adapters: CARRIER_ADAPTER_CATALOG,
    adapterReadiness,
    onboardingChecklist: COMPANY_ONBOARDING_CHECKLIST,
    accounts: [...state.accounts],
    requests: [...state.requests],
    auditLog: [...state.auditLog].slice(-50),
    metrics: {
      totalAccounts: state.accounts.length,
      internationalAccounts,
      totalRequests: state.requests.length,
      draftCount: countStatus('draft'),
      complianceReviewCount: countStatus('compliance-review'),
      readyForCarrierCount: countStatus('ready-for-carrier'),
      exportedCount: countStatus('carrier-handoff-exported'),
      cancelledCount: countStatus('cancelled'),
      auditEntries: state.auditLog.length,
      envConfiguredAdapters,
      credentialsRequiredAdapters,
    },
    regulatoryNotice: REGULATORY_NOTICE,
  };
}

export function buildGovProvisioningContextLine(snapshot: GovProvisioningSnapshot): string {
  return `GovProvisioning: accounts=${snapshot.metrics.totalAccounts} intl=${snapshot.metrics.internationalAccounts} requests=${snapshot.metrics.totalRequests} ready=${snapshot.metrics.readyForCarrierCount} adapters=${snapshot.metrics.envConfiguredAdapters}/${snapshot.adapters.length}(env-configured,untested).`;
}
