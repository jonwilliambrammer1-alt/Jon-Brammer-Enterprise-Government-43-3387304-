export const ESIM_SPEC_VERSION = '1.0.0';

export type EsimStandard = 'sgp22-consumer' | 'sgp32-iot';
export type EsimPlanType =
  | 'voice-data'
  | 'data-only'
  | 'public-safety'
  | 'iot-m2m'
  | 'intl-roaming';

export interface EsimProfileSpecRecord {
  id: string;
  label: string;
  deviceModel: string;
  standard: EsimStandard;
  carrierName: string;
  countryCode: string;
  planType: EsimPlanType;
  apn: string;
  roamingEnabled: boolean;
  maskedEid: string;
  eidFingerprint: string;
  eidChecksumValid: boolean | null;
  notes: string;
  createdAt: string;
}

export interface LpaParseResult {
  valid: boolean;
  error?: string;
  smdpHost?: string;
  matchingId?: string;
  smdpOid?: string;
  confirmationCodeRequired?: boolean;
}

export interface EsimProfileSnapshot {
  version: string;
  profiles: EsimProfileSpecRecord[];
  honestNotice: string;
}

export const ESIM_HONEST_NOTICE =
  'Draft eSIM Specification Builder only — NOT a live cellular eSIM and does NOT generate a scannable carrier QR code. Real working eSIM profiles can only be cryptographically signed and issued by a GSMA-accredited SM-DP+ server and wireless carrier (with valid IMSI, ICCID, and Ki/OPc keys). Use this tool to validate your device EID checksum (masked & SHA-256 hashed server-side), verify a real carrier-issued LPA activation string, and export a carrier handoff JSON specification.';

const VALID_STANDARDS = new Set<EsimStandard>(['sgp22-consumer', 'sgp32-iot']);
const VALID_PLAN_TYPES = new Set<EsimPlanType>([
  'voice-data',
  'data-only',
  'public-safety',
  'iot-m2m',
  'intl-roaming',
]);

export function sanitizeEsimText(raw: unknown, maxLen: number = 120): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeEsimCountry(raw: unknown): string {
  if (typeof raw !== 'string') return 'US';
  const cleaned = raw.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
  return cleaned.length === 2 ? cleaned : 'US';
}

export function sanitizeEsimStandard(raw: unknown): EsimStandard {
  if (typeof raw === 'string' && VALID_STANDARDS.has(raw as EsimStandard)) {
    return raw as EsimStandard;
  }
  return 'sgp22-consumer';
}

export function sanitizeEsimPlanType(raw: unknown): EsimPlanType {
  if (typeof raw === 'string' && VALID_PLAN_TYPES.has(raw as EsimPlanType)) {
    return raw as EsimPlanType;
  }
  return 'voice-data';
}

export function normalizeEidDigits(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\D/g, '');
}

/**
 * GSMA SGP.22 / SGP.29 EID check digit validation (ISO/IEC 7064 Mod 97-10).
 * A valid 32-digit decimal EID satisfies `EID mod 97 === 1`.
 */
export function validateEidMod97(digits: string): boolean {
  if (!/^\d{32}$/.test(digits)) return false;
  let remainder = 0;
  for (let i = 0; i < digits.length; i++) {
    remainder = (remainder * 10 + Number(digits[i])) % 97;
  }
  return remainder === 1;
}

export function maskEid(digits: string): string {
  if (!digits || digits.length < 6) return '';
  const tail = digits.slice(-6);
  return `${'•'.repeat(Math.max(0, digits.length - 6))}${tail}`;
}

export function sanitizeEidForSpec(raw: unknown): {
  validFormat: boolean;
  digits: string;
  masked: string;
  checksumValid: boolean | null;
} {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { validFormat: true, digits: '', masked: '', checksumValid: null };
  }
  const digits = normalizeEidDigits(raw);
  if (digits.length !== 32) {
    return { validFormat: false, digits: '', masked: '', checksumValid: false };
  }
  return {
    validFormat: true,
    digits,
    masked: maskEid(digits),
    checksumValid: validateEidMod97(digits),
  };
}

/**
 * Validates the syntax of a real carrier-issued GSMA SGP.22 LPA activation string.
 * Format: `LPA:1$<smdp-fqdn>$<matching-id>[$<smdp-oid>[$1]]`
 * Never generates fake activation codes.
 */
export function parseCarrierLpaString(raw: unknown): LpaParseResult {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { valid: false, error: 'Paste a carrier-issued activation string starting with LPA:1$.' };
  }
  const trimmed = raw.trim();
  if (/[\u0000-\u001F\u007F\s]/.test(trimmed)) {
    return { valid: false, error: 'Activation string cannot contain spaces or control characters.' };
  }
  if (!trimmed.startsWith('LPA:1$')) {
    return { valid: false, error: 'Activation string must start with "LPA:1$".' };
  }
  const parts = trimmed.slice('LPA:1$'.length).split('$');
  if (parts.length < 2 || parts.length > 4) {
    return {
      valid: false,
      error: 'Expected format: LPA:1$<smdp-host>$<matching-id>[$<oid>[$1]].',
    };
  }
  const smdpHost = parts[0];
  const matchingId = parts[1];
  const smdpOid = parts[2] || undefined;
  const confFlag = parts[3];

  const hostnameOk =
    smdpHost.length >= 4 &&
    smdpHost.length <= 253 &&
    smdpHost.includes('.') &&
    /^[a-zA-Z0-9.-]+$/.test(smdpHost) &&
    !smdpHost.startsWith('.') &&
    !smdpHost.endsWith('.') &&
    !smdpHost.includes('..');
  if (!hostnameOk) {
    return { valid: false, error: 'SM-DP+ host must be a valid domain name (FQDN).' };
  }
  if (!matchingId || matchingId.length > 128) {
    return { valid: false, error: 'Matching ID is missing or exceeds 128 characters.' };
  }
  if (smdpOid && !/^\d+(\.\d+)+$/.test(smdpOid)) {
    return { valid: false, error: 'Optional SM-DP+ OID must be numeric dot notation (e.g., 1.2.3).' };
  }
  if (confFlag !== undefined && confFlag !== '' && confFlag !== '0' && confFlag !== '1') {
    return { valid: false, error: 'Confirmation code flag (4th field) must be 0 or 1.' };
  }

  return {
    valid: true,
    smdpHost: smdpHost.toLowerCase(),
    matchingId,
    ...(smdpOid ? { smdpOid } : {}),
    confirmationCodeRequired: confFlag === '1',
  };
}

export function buildEsimOrderSpecJson(record: EsimProfileSpecRecord): Record<string, unknown> {
  return {
    documentType: 'draft-esim-carrier-handoff-spec',
    schemaVersion: ESIM_SPEC_VERSION,
    liveEsimProfile: false,
    warning:
      'Specification document only. NOT a GSMA-signed eSIM profile, NOT redeemable by a device eUICC, and contains NO IMSI/ICCID/Ki/OPc keys.',
    exportedAt: new Date().toISOString(),
    specification: {
      id: record.id,
      label: record.label,
      deviceModel: record.deviceModel,
      gsmaStandard: record.standard === 'sgp32-iot' ? 'SGP.32 (IoT)' : 'SGP.22 (Consumer)',
      carrierOrMvno: record.carrierName,
      countryCode: record.countryCode,
      planType: record.planType,
      apn: record.apn || null,
      roamingEnabled: record.roamingEnabled,
      eid: record.maskedEid
        ? {
            masked: record.maskedEid,
            sha256Prefix: record.eidFingerprint,
            mod97ChecksumValid: record.eidChecksumValid,
          }
        : null,
      notes: record.notes || null,
      createdAt: record.createdAt,
    },
    nextStepsForRealActivation: [
      'Submit this specification to a contracted wireless carrier, MVNO, or GSMA SAS-accredited SM-DP+ vendor.',
      'Supply the raw device EID only through the carrier’s authenticated portal (never via plaintext email).',
      'Receive a genuine carrier-issued LPA:1$<smdp-host>$<matching-id> activation string or QR code.',
      'Add the eSIM in device Settings -> Connections -> SIM manager -> Add eSIM.',
    ],
  };
}
