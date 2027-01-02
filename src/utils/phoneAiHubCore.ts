import { sanitizeLaunchTargetName, DEFAULT_LAUNCH_TARGET_NAME } from './unifiedServerCore';

export type HubAppKind = 'phone' | 'ai' | 'workspace-ai';
export type HubAppCategory =
  | 'communication'
  | 'media'
  | 'productivity'
  | 'navigation'
  | 'finance'
  | 'social'
  | 'assistant'
  | 'creative-ai'
  | 'dev-ai'
  | 'workspace-engine';

export interface HubAppEntry {
  id: string;
  name: string;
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
    workspaceAiTotal: number;
    workspaceAiLinked: number;
    totalApps: number;
    totalLinked: number;
  };
  combineState: PhoneAiHubCombineState;
  apps: HubAppEntry[];
  canonicalCombinePayload: Record<string, unknown>;
}

export const PHONE_AI_HUB_NAME = 'Mobile & AI Apps Integration Hub';
export const PHONE_AI_HUB_VERSION = '1.0.0';

const VALID_CATEGORIES = new Set<HubAppCategory>([
  'communication',
  'media',
  'productivity',
  'navigation',
  'finance',
  'social',
  'assistant',
  'creative-ai',
  'dev-ai',
  'workspace-engine',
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

  // External AI Apps (safe direct HTTPS launch URLs — user toggles which they use)
  {
    id: 'ai-gemini',
    name: 'Google Gemini',
    kind: 'ai',
    category: 'assistant',
    description: 'Google multimodal AI assistant web and mobile app.',
    launchUrl: 'https://gemini.google.com/app',
    capabilities: ['chat', 'multimodal', 'research'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-chatgpt',
    name: 'ChatGPT',
    kind: 'ai',
    category: 'assistant',
    description: 'OpenAI conversational assistant, voice, and canvas.',
    launchUrl: 'https://chatgpt.com/',
    capabilities: ['chat', 'voice', 'coding'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-claude',
    name: 'Claude',
    kind: 'ai',
    category: 'assistant',
    description: 'Anthropic reasoning, writing, and coding assistant.',
    launchUrl: 'https://claude.ai/',
    capabilities: ['reasoning', 'writing', 'coding'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-perplexity',
    name: 'Perplexity',
    kind: 'ai',
    category: 'assistant',
    description: 'AI answer engine with live cited web search.',
    launchUrl: 'https://www.perplexity.ai/',
    promptParam: 'q',
    capabilities: ['web-search', 'citations', 'research'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-copilot',
    name: 'Microsoft Copilot',
    kind: 'ai',
    category: 'assistant',
    description: 'Microsoft AI assistant across web and productivity tools.',
    launchUrl: 'https://copilot.microsoft.com/',
    capabilities: ['chat', 'productivity', 'search'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-notebooklm',
    name: 'NotebookLM',
    kind: 'ai',
    category: 'assistant',
    description: 'Source-grounded AI research notebooks and audio overviews.',
    launchUrl: 'https://notebooklm.google.com/',
    capabilities: ['notes', 'rag', 'audio'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-grok',
    name: 'Grok',
    kind: 'ai',
    category: 'assistant',
    description: 'xAI real-time conversational AI assistant.',
    launchUrl: 'https://grok.com/',
    capabilities: ['chat', 'realtime'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-poe',
    name: 'Poe',
    kind: 'ai',
    category: 'assistant',
    description: 'Multi-model AI hub for switching between bots and models.',
    launchUrl: 'https://poe.com/',
    capabilities: ['multi-model', 'bots'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-huggingface',
    name: 'Hugging Face',
    kind: 'ai',
    category: 'dev-ai',
    description: 'Open-source models, datasets, and ML Spaces.',
    launchUrl: 'https://huggingface.co/',
    capabilities: ['open-models', 'datasets', 'spaces'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-github-copilot',
    name: 'GitHub Copilot',
    kind: 'ai',
    category: 'dev-ai',
    description: 'AI code completion and repository workflow assistant.',
    launchUrl: 'https://github.com/features/copilot',
    capabilities: ['code-gen', 'pr-review'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-replit',
    name: 'Replit',
    kind: 'ai',
    category: 'dev-ai',
    description: 'Cloud IDE and mobile app builder with AI agent tools.',
    launchUrl: 'https://replit.com/',
    capabilities: ['cloud-ide', 'deploy'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ai-midjourney',
    name: 'Midjourney',
    kind: 'ai',
    category: 'creative-ai',
    description: 'Generative visual image creation platform.',
    launchUrl: 'https://www.midjourney.com/',
    capabilities: ['image-gen', 'creative'],
    builtIn: true,
    addedAt: '2026-01-01T00:00:00.000Z',
  },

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
];

export const DEFAULT_LINKED_APP_IDS: readonly string[] = [
  'ws-ai-omega-nexus',
  'ws-ai-gemini-proxy',
  'ws-ai-multi-agent',
  'ws-ai-vibecheck',
  'ws-ai-burn-notice',
  'ws-ai-hyper-ml',
  'ai-gemini',
  'ai-chatgpt',
  'ai-claude',
  'ai-perplexity',
  'ph-youtube',
  'ph-gmail',
  'ph-google-drive',
  'ph-github',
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
  const phones = options.linkedPhoneNames.slice(0, 12).join(', ') || 'none selected';
  const ais = options.linkedAiNames.slice(0, 12).join(', ') || 'none selected';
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
      workspaceAiTotal: wsAiApps.length,
      workspaceAiLinked: wsAiLinked,
      totalApps: apps.length,
      totalLinked: phoneLinked + aiLinked + wsAiLinked,
    },
    combineState,
    apps,
    canonicalCombinePayload,
  };
}

export function buildPhoneAiHubContextLine(snapshot: PhoneAiHubSnapshot): string {
  const seal = snapshot.combineState.combined ? `COMBINED#${snapshot.combineState.digestShort}` : 'UNSEALED';
  return `PhoneAiHub: phone=${snapshot.counts.phoneLinked}/${snapshot.counts.phoneTotal} ai=${snapshot.counts.aiLinked}/${snapshot.counts.aiTotal} wsAI=${snapshot.counts.workspaceAiLinked}/${snapshot.counts.workspaceAiTotal} ${seal}.`;
}
