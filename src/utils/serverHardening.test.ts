import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SlidingWindowRateLimiter,
  buildSecurityHeaders,
  isSameOriginMutationAllowed,
  sanitizePlainObject,
} from './serverHardening';

test('buildSecurityHeaders applies iframe-safe protections and no-store on API routes', () => {
  const apiHeaders = buildSecurityHeaders({
    requestPath: '/api/build-vault/list',
    isProduction: true,
    isHttps: true,
  });
  const byName = new Map(apiHeaders.map((h) => [h.name, h.value]));

  assert.equal(byName.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(byName.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.equal(byName.get('X-Frame-Options'), undefined);
  assert.ok(byName.get('Permissions-Policy')?.includes('camera=(self)'));
  assert.ok(byName.get('Permissions-Policy')?.includes('microphone=(self)'));
  assert.ok(byName.get('Cache-Control')?.includes('no-store'));
  assert.ok(byName.get('Strict-Transport-Security')?.includes('max-age=31536000'));

  const pageHeaders = buildSecurityHeaders({
    requestPath: '/',
    isProduction: false,
    isHttps: false,
  });
  const pageByName = new Map(pageHeaders.map((h) => [h.name, h.value]));
  assert.equal(pageByName.get('Cache-Control'), undefined);
  assert.equal(pageByName.get('Strict-Transport-Security'), undefined);
});

test('sanitizePlainObject removes dangerous prototype keys recursively', () => {
  const malicious = JSON.parse(
    '{"name":"ok","__proto__":{"polluted":true},"nested":{"constructor":{"x":1},"prototype":{"y":2},"keep":42}}'
  );
  const cleaned = sanitizePlainObject(malicious) as Record<string, any>;
  assert.equal(cleaned.name, 'ok');
  assert.equal(Object.prototype.hasOwnProperty.call(cleaned, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(cleaned.nested, 'constructor'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(cleaned.nested, 'prototype'), false);
  assert.equal(cleaned.nested.keep, 42);
});

test('SlidingWindowRateLimiter enforces burst limits and resets after window', () => {
  const limiter = new SlidingWindowRateLimiter({ maxRequests: 3, windowMs: 10_000, maxTrackedClients: 100 });
  assert.equal(limiter.check('10.0.0.1', 0).allowed, true);
  assert.equal(limiter.check('10.0.0.1', 1000).allowed, true);
  assert.equal(limiter.check('10.0.0.1', 2000).allowed, true);

  const blocked = limiter.check('10.0.0.1', 3000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 1);

  assert.equal(limiter.check('10.0.0.2', 3000).allowed, true);
  assert.equal(limiter.check('10.0.0.1', 11_000).allowed, true);
});

test('isSameOriginMutationAllowed accepts same-origin and webhooks while rejecting mismatched origins', () => {
  assert.equal(
    isSameOriginMutationAllowed({
      method: 'POST',
      requestPath: '/api/build-vault/save',
      originHeader: 'https://app.example.com',
      hostHeader: 'app.example.com',
    }),
    true
  );
  assert.equal(
    isSameOriginMutationAllowed({
      method: 'POST',
      requestPath: '/api/build-vault/save',
      originHeader: 'https://evil.example.com',
      hostHeader: 'app.example.com',
    }),
    false
  );
  assert.equal(
    isSameOriginMutationAllowed({
      method: 'POST',
      requestPath: '/api/github-feed/webhook',
      originHeader: 'https://github.com',
      hostHeader: 'app.example.com',
    }),
    true
  );
  assert.equal(
    isSameOriginMutationAllowed({
      method: 'GET',
      requestPath: '/api/build-vault/list',
      originHeader: 'https://other.example.com',
      hostHeader: 'app.example.com',
    }),
    true
  );
});
