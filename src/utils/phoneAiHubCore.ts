import { sanitizeLaunchTargetName, DEFAULT_LAUNCH_TARGET_NAME } from './unifiedServerCore';
import {
  AI_CATEGORY_LABELS,
  AI_CATEGORY_ORDER,
  GLOBAL_AI_APPS_CATALOG,
  type AiCatalogCategory,
} from './aiAppsCatalog';

export { AI_CATEGORY_LABELS, AI_CATEGORY_ORDER, type AiCatalogCategory };

export type HubAppKind = 'phone' | 'ai' | 'workspace-ai';
export type HubAppCategory =
  | 'communication'
  | 'media'
  | 'productivity'
  | 'navigation'
  | 'finance'
  | 'social'
  | 'creative-ai'
  | 'workspace-engine'
  | AiCatalogCategory;

export interface HubAppEntry {
  id: string;
  name: string;
  vendor?: string;
  kind: HubAppKind;
  category: HubAppCategory;
  description: string;
  launchUrl?: string;
  promptParam?: string;
  capabilities: string[];
  builtIn: boolean;
  linked: boolean;
  verifiedNote?: string;
  linkedTab?: string;
  addedAt: string;
}

export interface CustomHubAppInput {
  name: string;
  kind: 'phone' | 'ai';
  category?: HubAppCategory;
  description?: string;
  launchUrl?: string;
  capabilities?: string[];
}

export interface PhoneAiHubCombineState {
  combined: boolean;
  digestSha256: string;
  digestShort: string;
  combinedAt: string | null;
  combineCount: number;
  targetName: string;
  linkedPhoneCount: number;
  linkedAiCount: number;
  linkedWorkspaceAiCount: number;
}

export interface PhoneAiHubSnapshot {
  hubName: string;
  version: string;
  generatedAt: string;
  targetName: string;
  counts: {
    phoneTotal: number;
    phoneLinked: number;
    aiTotal: number;
    aiLinked: number;
    aiVendorCount: number;
    workspaceAiTotal: number;
    workspaceAiLinked: number;
    totalApps: number;
    totalLinked: number;
  };
  aiCategoryCounts: Record<string, { total: number; linked: number }>;
  combineState: PhoneAiHubCombineState;
  apps: HubAppEntry[];
  canonicalCombinePayload: Record<string, unknown>;
}

export const PHONE_AI_HUB_NAME = 'Mobile & Global AI Apps Integration Hub';
export const PHONE_AI_HUB_VERSION = '2.0.0';

const VALID_CATEGORIES = new Set<HubAppCategory>([
  'communication',
  'media',
  'productivity',
  'navigation',
  'finance',
  'social',
  'creative-ai',
  'workspace-engine',
  ...AI_CATEGORY_ORDER,
]);

export const BUILT_IN_PHONE_AI_APPS: readonly Omit<HubAppEntry, 'linked'>[] = [
  // Built-in Workspace AI Engines (always part of this build)
  {
    id: 'ws-ai-omega-nexus',
    name: 'Omega Prime 4.5 Nexus ML Core',
    kind: 'workspace-ai',
    category: 'workspace-engine',
    description: 'On-server adaptive ML core and cross-project SHA-256 orchestrator.',
    capabilities: ['adaptive-ml', 'sha256-lock', 'nexus-brief'],
    builtIn: true,
    linkedTab: 'framework-network',
    verifiedNote: 'Active in this build',
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ws-ai-gemini-proxy',
    name: 'Gemini Super-Intel Proxy',
    kind: 'workspace-ai',
    category: 'workspace-engine',
    description: 'Server-side Gemini reasoning proxy with live multi-agent mesh context.',
    capabilities: ['reasoning', 'server-key-isolated'],
    builtIn: true,
    linkedTab: 'gemini-super-intel',
    verifiedNote: 'Active in this build',
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ws-ai-multi-agent',
    name: 'Multi-Agent Supervisor Mesh',
    kind: 'workspace-ai',
    category: 'workspace-engine',
    description: 'Autonomous agent swarm with Raft quorum and online feedback learning.',
    capabilities: ['multi-agent', 'online-learning', 'raft'],
    builtIn: true,
    linkedTab: 'multi-agents',
    verifiedNote: 'Active in this build',
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ws-ai-vibecheck',
    name: 'YouTube Labs VibeCheck AI',
    kind: 'workspace-ai',
    category: 'workspace-engine',
    description: 'Build-One locked YouTube pre-publish coaching and direct link bridge.',
    capabilities: ['youtube', 'coaching', 'oembed'],
    builtIn: true,
    linkedTab: 'youtube',
    verifiedNote: 'Active in this build',
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ws-ai-burn-notice',
    name: 'Burn Notice & 48-Desk Agency AI',
    kind: 'workspace-ai',
    category: 'workspace-engine',
    description: 'Unified risk supervisor over internal and agency hash-chained ledgers.',
    capabilities: ['risk-ai', 'hash-chain', 'advisories'],
    builtIn: true,
    linkedTab: 'agency-burn-noticer',
    verifiedNote: 'Active in this build',
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ws-ai-hyper-ml',
    name: 'Hyper-ML & ML Studio',
    kind: 'workspace-ai',
    category: 'workspace-engine',
    description: 'Model tournament synthesis and tabular dataset training studio.',
    capabilities: ['tabular-ml', 'tournament', 'evaluation'],
    builtIn: true,
    linkedTab: 'hyper-ml-core',
    verifiedNote: 'Active in this build',
    addedAt: '2026-01-01T00:00:00.000Z',
  },

  // Global AI Apps Ecosystem (Google AI through newest AI app builders)
  ...GLOBAL_AI_APPS_CATALOG,

  // Common Phone Apps (user toggles whichever are installed on their device)
  {
    id: 'ph-youtube',
    name: 'YouTube',
    kind: 'phone',
    category: 'media',
    description: 'Videos, Shorts, playlists, and Studio linked with VibeCheck.',
    launchUrl: 'https://www.youtube.com/',
    capabilities: ['video', 'shorts', 'studio'],
    builtIn: true,
    linkedTab: 'youtube',
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-gmail',
    name: 'Gmail',
    kind: 'phone',
    category: 'communication',
    description: 'Email inbox and threads on mobile and web.',
    launchUrl: 'https://mail.google.com/',
    capabilities: ['email', 'threads'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-google-drive',
    name: 'Google Drive',
    kind: 'phone',
    category: 'productivity',
    description: 'Cloud files, manifests, docs, and backups.',
    launchUrl: 'https://drive.google.com/',
    capabilities: ['files', 'cloud-sync'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-google-calendar',
    name: 'Google Calendar',
    kind: 'phone',
    category: 'productivity',
    description: 'Schedules, launch milestones, and reminders.',
    launchUrl: 'https://calendar.google.com/',
    capabilities: ['calendar', 'reminders'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-google-docs',
    name: 'Google Docs',
    kind: 'phone',
    category: 'productivity',
    description: 'Notes, specs, and project plans synced across devices.',
    launchUrl: 'https://docs.google.com/',
    capabilities: ['documents', 'collaboration'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-google-maps',
    name: 'Google Maps',
    kind: 'phone',
    category: 'navigation',
    description: 'Navigation, places, and route planning.',
    launchUrl: 'https://maps.google.com/',
    capabilities: ['maps', 'navigation'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-google-photos',
    name: 'Google Photos',
    kind: 'phone',
    category: 'media',
    description: 'Photo library, video clips, and visual assets.',
    launchUrl: 'https://photos.google.com/',
    capabilities: ['photos', 'media-backup'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-github',
    name: 'GitHub',
    kind: 'phone',
    category: 'productivity',
    description: 'Repositories, pull requests, and build feeds.',
    launchUrl: 'https://github.com/',
    capabilities: ['repos', 'issues', 'ci'],
    builtIn: true,
    linkedTab: 'github-build-feed',
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-messages-web',
    name: 'Google Messages',
    kind: 'phone',
    category: 'communication',
    description: 'SMS / RCS messaging web companion.',
    launchUrl: 'https://messages.google.com/web',
    capabilities: ['sms', 'rcs'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-whatsapp',
    name: 'WhatsApp',
    kind: 'phone',
    category: 'communication',
    description: 'Encrypted messaging and group chats.',
    launchUrl: 'https://web.whatsapp.com/',
    capabilities: ['messaging', 'voice-calls'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-messenger',
    name: 'Facebook & Messenger',
    kind: 'phone',
    category: 'social',
    description: 'Social feed and direct messaging companion.',
    launchUrl: 'https://www.messenger.com/',
    capabilities: ['social', 'messaging'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-discord',
    name: 'Discord',
    kind: 'phone',
    category: 'communication',
    description: 'Communities, voice channels, and dev bots.',
    launchUrl: 'https://discord.com/app',
    capabilities: ['voice', 'channels', 'bots'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-spotify',
    name: 'Spotify',
    kind: 'phone',
    category: 'media',
    description: 'Music, podcasts, and focus audio.',
    launchUrl: 'https://open.spotify.com/',
    capabilities: ['audio', 'podcasts'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-keep',
    name: 'Google Keep',
    kind: 'phone',
    category: 'productivity',
    description: 'Quick notes, checklists, and voice memos.',
    launchUrl: 'https://keep.google.com/',
    capabilities: ['notes', 'lists'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-paypal',
    name: 'PayPal',
    kind: 'phone',
    category: 'finance',
    description: 'Digital wallet and business payments.',
    launchUrl: 'https://www.paypal.com/',
    capabilities: ['wallet', 'payments'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-x',
    name: 'X (Twitter)',
    kind: 'phone',
    category: 'social',
    description: 'Real-time updates, AI news, and threads.',
    launchUrl: 'https://x.com/',
    capabilities: ['news', 'social'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ph-talkie-radio',
    name: 'Talkie Radio',
    kind: 'phone',
    category: 'communication',
    description: 'Push-to-talk walkie-talkie phone app merged with the build standby gate & wake bridge.',
    launchUrl: 'https://play.google.com/store/apps/details?id=com.wagner.talkie',
    capabilities: ['ptt-radio', 'standby-gate', 'voice-wake', 'call-wake'],
    builtIn: true,
    linkedTab: 'framework-network',
    addedAt: '2026-01-01T00:00:00.000Z',
  },
];

export const DEFAULT_LINKED_APP_IDS: readonly string[] = [
  'ws-ai-omega-nexus',
  'ws-ai-gemini-proxy',
  'ws-ai-multi-agent',
  'ws-ai-vibecheck',
  'ws-ai-burn-notice',
  'ws-ai-hyper-ml',
  'ai-gemini',
  'ai-google-aistudio',
  'ai-notebooklm',
  'ai-chatgpt',
  'ai-claude',
  'ai-perplexity',
  'ai-lovable',
  'ai-bolt-new',
  'ai-v0',
  'ai-cursor',
  'ph-youtube',
  'ph-gmail',
  'ph-google-drive',
  'ph-github',
  'ph-talkie-radio',
];

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function hashString32(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

export function sanitizeSafeLaunchUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 320) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return undefined;
    if (parsed.username || parsed.password) return undefined;
    const host = parsed.hostname.toLowerCase();
    // Reject obvious local/metadata literal IPs
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function sanitizeCustomHubApp(
  input: Partial<CustomHubAppInput>,
  nowIso: string = new Date().toISOString(),
  idOverride?: string
): { ok: true; app: HubAppEntry } | { ok: false; error: string } {
  const name = cleanText(input.name, 70);
  if (!name || name.length < 2) {
    return { ok: false, error: 'App name must be at least 2 characters.' };
  }
  const kind: 'phone' | 'ai' = input.kind === 'ai' ? 'ai' : 'phone';
  const defaultCat: HubAppCategory = kind === 'ai' ? 'assistant' : 'productivity';
  const category: HubAppCategory =
    input.category && VALID_CATEGORIES.has(input.category) ? input.category : defaultCat;

  let launchUrl: string | undefined;
  if (input.launchUrl && String(input.launchUrl).trim().length > 0) {
    const safeUrl = sanitizeSafeLaunchUrl(input.launchUrl);
    if (!safeUrl) {
      return {
        ok: false,
        error: 'Launch URL must be a public https:// web link (no private IPs or unsafe schemes).',
      };
    }
    launchUrl = safeUrl;
  }

  const rawCaps = Array.isArray(input.capabilities) ? input.capabilities : [];
  const capabilities = rawCaps
    .map((c) => cleanText(c, 28).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, ''))
    .filter((c) => c.length > 0)
    .slice(0, 6);

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const id =
    idOverride && /^cust-[a-z0-9-]+$/i.test(idOverride)
      ? idOverride.slice(0, 56)
      : `cust-${kind}-${slug || 'app'}-${Math.abs(hashString32(name + kind + (launchUrl || ''))).toString(36).slice(0, 5)}`;

  return {
    ok: true,
    app: {
      id,
      name,
      kind,
      category,
      description:
        cleanText(input.description, 200) ||
        (kind === 'ai'
          ? 'Custom AI app connected to the unified prompt & Nexus hub.'
          : 'Custom phone app added by user to the unified device hub.'),
      launchUrl,
      capabilities: capabilities.length > 0 ? capabilities : [kind === 'ai' ? 'ai-app' : 'phone-app'],
      builtIn: false,
      linked: true,
      verifiedNote: 'User added',
      addedAt: nowIso,
    },
  };
}

export function parseBulkAppList(
  rawText: unknown,
  kind: 'phone' | 'ai',
  nowIso: string = new Date().toISOString()
): { ok: true; apps: HubAppEntry[] } | { ok: false; error: string } {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Paste one or more app names separated by newlines or commas.' };
  }
  if (rawText.length > 10_000) {
    return { ok: false, error: 'App list exceeds the 10 KB safety limit.' };
  }
  const tokens = rawText
    .split(/[\r\n,]+/)
    .map((s) => cleanText(s, 70))
    .filter((s) => s.length >= 2);
  if (tokens.length === 0) {
    return { ok: false, error: 'No valid app names found in the list.' };
  }
  if (tokens.length > 30) {
    return { ok: false, error: 'Import up to 30 apps at a time.' };
  }
  const unique = Array.from(new Set(tokens));
  const apps: HubAppEntry[] = [];
  for (const token of unique) {
    const res = sanitizeCustomHubApp({ name: token, kind }, nowIso);
    if (res.ok) apps.push(res.app);
  }
  return { ok: true, apps };
}

export function buildUnifiedAiPromptHandoff(options: {
  userPrompt: string;
  targetName: string;
  nexusSummaryLine: string;
  linkedPhoneNames: string[];
  linkedAiNames: string[];
}): string {
  const prompt = cleanText(options.userPrompt, 1200) || 'Summarize next steps across my unified workspace.';
  const target = sanitizeLaunchTargetName(options.targetName || DEFAULT_LAUNCH_TARGET_NAME);
  const formatList = (items: string[]) => {
    if (items.length === 0) return 'none selected';
    if (items.length <= 12) return items.join(', ');
    return `${items.slice(0, 12).join(', ')} (+${items.length - 12} more)`;
  };
  const phones = formatList(options.linkedPhoneNames);
  const ais = formatList(options.linkedAiNames);
  return [
    `[OMEGA PRIME 4.5 NEXUS — UNIFIED CONTEXT]`,
    `Target: ${target}`,
    options.nexusSummaryLine,
    `Linked Phone Apps: ${phones}`,
    `Linked AI Apps: ${ais}`,
    ``,
    `Task:`,
    prompt,
  ].join('\n');
}

export function buildAiLaunchUrlWithPrompt(app: HubAppEntry, fullPrompt: string): string | null {
  if (!app.launchUrl) return null;
  const safeBase = sanitizeSafeLaunchUrl(app.launchUrl);
  if (!safeBase) return null;
  if (!app.promptParam) return safeBase;
  try {
    const u = new URL(safeBase);
    u.searchParams.set(app.promptParam, fullPrompt.slice(0, 600));
    return u.toString();
  } catch {
    return safeBase;
  }
}

export function evaluatePhoneAiHubSnapshot(options: {
  linkedBuiltInIds: readonly string[];
  customApps: readonly HubAppEntry[];
  combineState?: Partial<PhoneAiHubCombineState> | null;
  targetName?: string;
  nowIso?: string;
}): PhoneAiHubSnapshot {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const targetName = sanitizeLaunchTargetName(options.targetName || DEFAULT_LAUNCH_TARGET_NAME);
  const linkedSet = new Set(options.linkedBuiltInIds);

  const builtInEntries: HubAppEntry[] = BUILT_IN_PHONE_AI_APPS.map((app) => ({
    ...app,
    linked: app.kind === 'workspace-ai' ? true : linkedSet.has(app.id),
  }));

  const customEntries: HubAppEntry[] = options.customApps.map((app) => ({
    ...app,
    builtIn: false,
  }));

  const apps = [...builtInEntries, ...customEntries];
  const phoneApps = apps.filter((a) => a.kind === 'phone');
  const aiApps = apps.filter((a) => a.kind === 'ai');
  const wsAiApps = apps.filter((a) => a.kind === 'workspace-ai');

  const phoneLinked = phoneApps.filter((a) => a.linked).length;
  const aiLinked = aiApps.filter((a) => a.linked).length;
  const wsAiLinked = wsAiApps.filter((a) => a.linked).length;

  const vendorSet = new Set<string>();
  const aiCategoryCounts: Record<string, { total: number; linked: number }> = {};
  for (const cat of AI_CATEGORY_ORDER) {
    aiCategoryCounts[cat] = { total: 0, linked: 0 };
  }
  for (const app of aiApps) {
    if (app.vendor) vendorSet.add(app.vendor);
    const bucket = aiCategoryCounts[app.category] ?? { total: 0, linked: 0 };
    bucket.total += 1;
    if (app.linked) bucket.linked += 1;
    aiCategoryCounts[app.category] = bucket;
  }

  const canonicalCombinePayload = {
    hubName: PHONE_AI_HUB_NAME,
    version: PHONE_AI_HUB_VERSION,
    targetName,
    linkedAppIds: apps
      .filter((a) => a.linked)
      .map((a) => a.id)
      .sort(),
    phoneLinked,
    aiLinked,
    wsAiLinked,
    aiVendorCount: vendorSet.size,
  };

  const combineState: PhoneAiHubCombineState = {
    combined: Boolean(options.combineState?.combined),
    digestSha256: options.combineState?.digestSha256 ?? '',
    digestShort: options.combineState?.digestShort ?? '',
    combinedAt: options.combineState?.combinedAt ?? null,
    combineCount: Math.max(0, Math.floor(options.combineState?.combineCount ?? 0)),
    targetName: sanitizeLaunchTargetName(options.combineState?.targetName ?? targetName),
    linkedPhoneCount: options.combineState?.linkedPhoneCount ?? phoneLinked,
    linkedAiCount: options.combineState?.linkedAiCount ?? aiLinked,
    linkedWorkspaceAiCount: options.combineState?.linkedWorkspaceAiCount ?? wsAiLinked,
  };

  return {
    hubName: PHONE_AI_HUB_NAME,
    version: PHONE_AI_HUB_VERSION,
    generatedAt: nowIso,
    targetName,
    counts: {
      phoneTotal: phoneApps.length,
      phoneLinked,
      aiTotal: aiApps.length,
      aiLinked,
      aiVendorCount: vendorSet.size,
      workspaceAiTotal: wsAiApps.length,
      workspaceAiLinked: wsAiLinked,
      totalApps: apps.length,
      totalLinked: phoneLinked + aiLinked + wsAiLinked,
    },
    aiCategoryCounts,
    combineState,
    apps,
    canonicalCombinePayload,
  };
}

export function filterHubApps(
  apps: readonly HubAppEntry[],
  options: {
    view?: 'all' | 'phone' | 'ai' | 'workspace-ai' | 'linked';
    category?: string;
    query?: string;
  }
): HubAppEntry[] {
  const view = options.view ?? 'all';
  const category = options.category && options.category !== 'all' ? options.category : null;
  const q = (options.query ?? '').trim().toLowerCase();

  return apps.filter((app) => {
    if (view === 'linked' && !app.linked) return false;
    if ((view === 'phone' || view === 'ai' || view === 'workspace-ai') && app.kind !== view) {
      return false;
    }
    if (category && app.category !== category) return false;
    if (q) {
      const hay = `${app.name} ${app.vendor ?? ''} ${app.category} ${app.description} ${app.capabilities.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function buildPhoneAiHubContextLine(snapshot: PhoneAiHubSnapshot): string {
  const seal = snapshot.combineState.combined ? `COMBINED#${snapshot.combineState.digestShort}` : 'UNSEALED';
  return `PhoneAiHub: phone=${snapshot.counts.phoneLinked}/${snapshot.counts.phoneTotal} ai=${snapshot.counts.aiLinked}/${snapshot.counts.aiTotal}(${snapshot.counts.aiVendorCount}vendors) wsAI=${snapshot.counts.workspaceAiLinked}/${snapshot.counts.workspaceAiTotal} ${seal}.`;
}
