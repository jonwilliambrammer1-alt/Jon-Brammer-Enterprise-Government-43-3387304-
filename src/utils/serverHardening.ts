export interface SecurityHeaderEntry {
  name: string;
  value: string;
}

export function buildSecurityHeaders(options: {
  requestPath: string;
  isProduction: boolean;
  isHttps: boolean;
}): SecurityHeaderEntry[] {
  const headers: SecurityHeaderEntry[] = [
    { name: 'X-Content-Type-Options', value: 'nosniff' },
    { name: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { name: 'X-DNS-Prefetch-Control', value: 'off' },
    {
      name: 'Permissions-Policy',
      value: 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
    },
    { name: 'Cross-Origin-Resource-Policy', value: 'same-site' },
  ];

  if (options.isProduction && options.isHttps) {
    headers.push({
      name: 'Strict-Transport-Security',
      value: 'max-age=31536000; includeSubDomains',
    });
  }

  if (options.requestPath.startsWith('/api/')) {
    headers.push({
      name: 'Cache-Control',
      value: 'no-store, no-cache, must-revalidate, private',
    });
    headers.push({ name: 'Pragma', value: 'no-cache' });
  }

  return headers;
}

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizePlainObject(value: unknown, depth = 0): unknown {
  if (depth > 16 || value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePlainObject(item, depth + 1));
  }
  const clean: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    clean[key] = sanitizePlainObject(entry, depth + 1);
  }
  return clean;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxTrackedClients: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(options: {
    maxRequests: number;
    windowMs: number;
    maxTrackedClients?: number;
  }) {
    this.maxRequests = Math.max(1, options.maxRequests);
    this.windowMs = Math.max(1000, options.windowMs);
    this.maxTrackedClients = Math.max(100, options.maxTrackedClients ?? 2000);
  }

  check(clientKey: string, nowMs = Date.now()): RateLimitResult {
    const key = (clientKey || 'unknown').slice(0, 128);
    const cutoff = nowMs - this.windowMs;
    const existing = this.buckets.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= this.maxRequests) {
      const oldest = active[0] ?? nowMs;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - nowMs);
      this.buckets.set(key, active);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: Math.ceil(retryAfterMs / 1000),
      };
    }

    active.push(nowMs);
    this.buckets.delete(key);
    this.buckets.set(key, active);

    // Keep memory bounded under spoofed IP bursts
    if (this.buckets.size > this.maxTrackedClients) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey !== undefined) {
        this.buckets.delete(oldestKey);
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - active.length),
      retryAfterSec: 0,
    };
  }
}

export function isSameOriginMutationAllowed(options: {
  method: string;
  requestPath: string;
  originHeader?: string;
  hostHeader?: string;
  forwardedHostHeader?: string;
}): boolean {
  const method = options.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  if (!options.requestPath.startsWith('/api/')) {
    return true;
  }
  // Signed webhooks are authenticated via HMAC signature rather than browser Origin
  if (options.requestPath.startsWith('/api/github-feed/webhook')) {
    return true;
  }
  const origin = options.originHeader?.trim();
  if (!origin) {
    // Non-browser API clients or same-origin callers that omit Origin
    return true;
  }
  let originHost = '';
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }
  const expectedHosts = [options.forwardedHostHeader, options.hostHeader]
    .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
    .flatMap((h) => h.split(',').map((part) => part.trim().toLowerCase()));

  if (expectedHosts.length === 0) {
    return true;
  }
  return expectedHosts.includes(originHost);
}

export function resolveVaultKeyHex(env: Record<string, string | undefined>): {
  secretMaterial: string;
  ephemeral: boolean;
} {
  const configured = env.HYDRA_VAULT_SECRET?.trim() || env.GEMINI_API_KEY?.trim();
  if (configured) {
    return { secretMaterial: configured, ephemeral: false };
  }
  return { secretMaterial: '', ephemeral: true };
}
