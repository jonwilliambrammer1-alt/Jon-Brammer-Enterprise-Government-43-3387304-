import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_CATEGORY_ORDER,
  GLOBAL_AI_APPS_CATALOG,
  getAiAppsCatalogStats,
} from './aiAppsCatalog';
import { sanitizeSafeLaunchUrl } from './phoneAiHubCore';

describe('aiAppsCatalog', () => {
  it('contains unique IDs and safe public HTTPS launch URLs for every AI app', () => {
    const ids = new Set<string>();
    for (const app of GLOBAL_AI_APPS_CATALOG) {
      assert.ok(!ids.has(app.id), `Duplicate ID: ${app.id}`);
      ids.add(app.id);
      assert.equal(app.kind, 'ai');
      assert.equal(app.builtIn, true);
      assert.ok(app.vendor.trim().length > 0, `Missing vendor on ${app.id}`);
      assert.ok(app.capabilities.length > 0, `Missing capabilities on ${app.id}`);
      assert.equal(
        sanitizeSafeLaunchUrl(app.launchUrl),
        new URL(app.launchUrl).toString(),
        `Unsafe or invalid URL on ${app.id}: ${app.launchUrl}`
      );
    }
  });

  it('covers Google AI through newest AI builders and every defined category', () => {
    const stats = getAiAppsCatalogStats();
    assert.ok(stats.total >= 100, `Expected >= 100 AI apps, got ${stats.total}`);
    assert.ok(stats.vendorCount >= 60, `Expected >= 60 unique vendors, got ${stats.vendorCount}`);
    for (const cat of AI_CATEGORY_ORDER) {
      assert.ok(stats.byCategory[cat] >= 5, `Expected >= 5 apps in category ${cat}`);
    }
    const requiredIds = [
      'ai-gemini',
      'ai-google-aistudio',
      'ai-notebooklm',
      'ai-google-antigravity',
      'ai-chatgpt',
      'ai-claude',
      'ai-perplexity',
      'ai-lovable',
      'ai-bolt-new',
      'ai-v0',
      'ai-replit',
      'ai-base44',
      'ai-cursor',
      'ai-windsurf',
      'ai-midjourney',
      'ai-sora',
      'ai-elevenlabs',
      'ai-huggingface',
      'ai-manus',
    ];
    for (const reqId of requiredIds) {
      assert.ok(
        GLOBAL_AI_APPS_CATALOG.some((a) => a.id === reqId),
        `Missing required AI app: ${reqId}`
      );
    }
  });
});
