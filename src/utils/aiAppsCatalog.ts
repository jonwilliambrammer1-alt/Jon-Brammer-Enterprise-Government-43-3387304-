export type AiCatalogCategory =
  | 'google-ai'
  | 'assistant'
  | 'search-ai'
  | 'ai-builders'
  | 'dev-ai'
  | 'image-ai'
  | 'video-ai'
  | 'audio-ai'
  | 'open-local-ai'
  | 'agents-automation'
  | 'productivity-ai';

export interface AiCatalogEntry {
  id: string;
  name: string;
  vendor: string;
  kind: 'ai';
  category: AiCatalogCategory;
  description: string;
  launchUrl: string;
  promptParam?: string;
  capabilities: string[];
  builtIn: true;
  addedAt: string;
}

export const AI_CATEGORY_ORDER: readonly AiCatalogCategory[] = [
  'google-ai',
  'assistant',
  'search-ai',
  'ai-builders',
  'dev-ai',
  'image-ai',
  'video-ai',
  'audio-ai',
  'open-local-ai',
  'agents-automation',
  'productivity-ai',
];

export const AI_CATEGORY_LABELS: Record<AiCatalogCategory, string> = {
  'google-ai': 'Google AI',
  assistant: 'Assistants',
  'search-ai': 'Search & Research',
  'ai-builders': 'AI Builders',
  'dev-ai': 'Code & IDEs',
  'image-ai': 'Image & Design',
  'video-ai': 'Video AI',
  'audio-ai': 'Audio & Voice',
  'open-local-ai': 'Open & Local',
  'agents-automation': 'Agents & Auto',
  'productivity-ai': 'Productivity',
};

const CATALOG_STAMP = '2026-01-01T00:00:00.000Z';

function ai(
  id: string,
  name: string,
  vendor: string,
  category: AiCatalogCategory,
  description: string,
  launchUrl: string,
  capabilities: string[],
  promptParam?: string
): AiCatalogEntry {
  return {
    id,
    name,
    vendor,
    kind: 'ai',
    category,
    description,
    launchUrl,
    ...(promptParam ? { promptParam } : {}),
    capabilities,
    builtIn: true,
    addedAt: CATALOG_STAMP,
  };
}

/**
 * Curated global directory of active AI platforms, models, labs, creative suites,
 * agent platforms, and modern AI app builders — from Google AI through the newest builders.
 * Every launchUrl is a public HTTPS web app; no private accounts or API keys are claimed.
 */
export const GLOBAL_AI_APPS_CATALOG: readonly AiCatalogEntry[] = [
  // ── Google AI & DeepMind Ecosystem ──────────────────────────────────────────
  ai('ai-gemini', 'Google Gemini', 'Google', 'google-ai', 'Google multimodal AI assistant across chat, voice, vision, and Deep Research.', 'https://gemini.google.com/app', ['chat', 'multimodal', 'research']),
  ai('ai-google-aistudio', 'Google AI Studio', 'Google', 'google-ai', 'Gemini prototyping workbench and full-stack AI app builder.', 'https://aistudio.google.com/', ['gemini-api', 'app-builder', 'prototyping']),
  ai('ai-notebooklm', 'NotebookLM', 'Google', 'google-ai', 'Source-grounded AI research notebooks with Audio & Video Overviews.', 'https://notebooklm.google.com/', ['notes', 'rag', 'audio']),
  ai('ai-google-antigravity', 'Google Antigravity', 'Google', 'google-ai', 'Agentic development environment powered by Gemini.', 'https://antigravity.google/', ['agentic-ide', 'coding', 'automation']),
  ai('ai-google-jules', 'Google Jules', 'Google', 'google-ai', 'Asynchronous AI coding agent integrated with GitHub repositories.', 'https://jules.google/', ['coding-agent', 'github', 'pr']),
  ai('ai-google-stitch', 'Google Stitch', 'Google', 'google-ai', 'AI UI design and frontend code generator from text or wireframes.', 'https://stitch.withgoogle.com/', ['ui-design', 'frontend', 'prototyping']),
  ai('ai-google-flow', 'Google Flow', 'Google', 'google-ai', 'AI filmmaking and creative studio powered by Veo and Imagen.', 'https://flow.google/', ['video-gen', 'veo', 'filmmaking']),
  ai('ai-google-labs-fx', 'Google Labs FX', 'Google', 'google-ai', 'Google creative AI experiments suite including ImageFX, MusicFX, and Whisk.', 'https://labs.google/fx', ['image-gen', 'music-gen', 'experiments']),
  ai('ai-google-vertex', 'Vertex AI', 'Google Cloud', 'google-ai', 'Enterprise ML platform, model garden, and managed Gemini endpoints.', 'https://cloud.google.com/vertex-ai', ['enterprise-ml', 'model-garden', 'mlops']),
  ai('ai-google-colab', 'Google Colab', 'Google', 'google-ai', 'Hosted Jupyter notebooks with GPUs/TPUs and AI coding assistance.', 'https://colab.research.google.com/', ['notebooks', 'gpu', 'python']),
  ai('ai-google-kaggle', 'Kaggle', 'Google', 'google-ai', 'Datasets, benchmarks, competitions, and open model hub.', 'https://www.kaggle.com/', ['datasets', 'competitions', 'models']),
  ai('ai-alphafold-server', 'AlphaFold Server', 'Google DeepMind', 'google-ai', 'Biomolecular structure prediction powered by AlphaFold 3.', 'https://alphafoldserver.com/', ['science', 'biology', 'deepmind']),
  ai('ai-teachable-machine', 'Teachable Machine', 'Google', 'google-ai', 'No-code browser trainer for image, sound, and pose ML models.', 'https://teachablemachine.withgoogle.com/', ['no-code-ml', 'vision', 'audio']),
  ai('ai-google-translate', 'Google Translate AI', 'Google', 'google-ai', 'Neural translation across 200+ languages for text, web, and speech.', 'https://translate.google.com/', ['translation', 'speech', 'nlp']),

  // ── Frontier Assistants & Multimodal Chat ───────────────────────────────────
  ai('ai-chatgpt', 'ChatGPT', 'OpenAI', 'assistant', 'OpenAI conversational assistant with voice, image gen, Canvas, and Deep Research.', 'https://chatgpt.com/', ['chat', 'voice', 'coding'], 'q'),
  ai('ai-claude', 'Claude', 'Anthropic', 'assistant', 'Anthropic reasoning, writing, Artifacts, and coding assistant.', 'https://claude.ai/', ['reasoning', 'writing', 'coding']),
  ai('ai-copilot', 'Microsoft Copilot', 'Microsoft', 'assistant', 'Microsoft AI assistant spanning web search, voice, and Microsoft 365.', 'https://copilot.microsoft.com/', ['chat', 'productivity', 'search']),
  ai('ai-grok', 'Grok', 'xAI', 'assistant', 'xAI real-time assistant with live X intelligence and reasoning.', 'https://grok.com/', ['chat', 'realtime', 'reasoning']),
  ai('ai-meta-ai', 'Meta AI', 'Meta', 'assistant', 'Llama-powered conversational and image generation assistant.', 'https://www.meta.ai/', ['chat', 'llama', 'image-gen']),
  ai('ai-deepseek', 'DeepSeek', 'DeepSeek', 'assistant', 'Frontier open-weight reasoning and coding assistant.', 'https://chat.deepseek.com/', ['reasoning', 'coding', 'open-weights']),
  ai('ai-mistral-lechat', 'Le Chat (Mistral)', 'Mistral AI', 'assistant', 'Fast European frontier AI assistant with search, code, and canvas.', 'https://chat.mistral.ai/', ['chat', 'coding', 'search']),
  ai('ai-qwen-chat', 'Qwen Chat', 'Alibaba', 'assistant', 'Multimodal Qwen model suite for reasoning, coding, and vision.', 'https://chat.qwen.ai/', ['reasoning', 'multimodal', 'open-weights']),
  ai('ai-kimi', 'Kimi', 'Moonshot AI', 'assistant', 'Long-context reasoning and deep research assistant.', 'https://kimi.ai/', ['long-context', 'research', 'reasoning']),
  ai('ai-zai-glm', 'Z.ai (GLM)', 'Zhipu AI', 'assistant', 'GLM conversational, coding, and agentic reasoning assistant.', 'https://chat.z.ai/', ['chat', 'coding', 'agents']),
  ai('ai-poe', 'Poe', 'Quora', 'assistant', 'Multi-model AI hub for switching across frontier models and custom bots.', 'https://poe.com/', ['multi-model', 'bots']),
  ai('ai-duck-ai', 'Duck.ai', 'DuckDuckGo', 'assistant', 'Privacy-first anonymous access to multiple leading AI chat models.', 'https://duck.ai/', ['privacy', 'multi-model']),
  ai('ai-pi', 'Pi', 'Inflection AI', 'assistant', 'Conversational personal AI focused on empathetic dialogue and voice.', 'https://pi.ai/', ['voice', 'personal-ai']),
  ai('ai-character-ai', 'Character.AI', 'Character.AI', 'assistant', 'Interactive persona and conversational roleplay AI platform.', 'https://character.ai/', ['personas', 'chat', 'voice']),
  ai('ai-cohere-coral', 'Cohere Playground', 'Cohere', 'assistant', 'Enterprise RAG, Command models, and multilingual NLP workspace.', 'https://dashboard.cohere.com/playground', ['enterprise', 'rag', 'multilingual']),
  ai('ai-amazon-nova', 'Amazon Nova', 'Amazon', 'assistant', 'Amazon foundation model playground for text, image, and video.', 'https://nova.amazon.com/', ['multimodal', 'enterprise']),
  ai('ai-apple-intelligence', 'Apple Intelligence', 'Apple', 'assistant', 'Overview and developer resources for Apple on-device & PCC AI.', 'https://www.apple.com/apple-intelligence/', ['on-device', 'writing', 'os']),

  // ── AI Search & Deep Research ───────────────────────────────────────────────
  ai('ai-perplexity', 'Perplexity', 'Perplexity AI', 'search-ai', 'AI answer engine with live cited web search and Deep Research.', 'https://www.perplexity.ai/', ['web-search', 'citations', 'research'], 'q'),
  ai('ai-you-com', 'You.com', 'You.com', 'search-ai', 'Custom research agents and cited enterprise AI search.', 'https://you.com/', ['search', 'research', 'agents'], 'q'),
  ai('ai-phind', 'Phind', 'Phind', 'search-ai', 'Visual AI answer engine built for developers and technical topics.', 'https://www.phind.com/', ['dev-search', 'code']),
  ai('ai-elicit', 'Elicit', 'Ought', 'search-ai', 'AI research assistant for literature reviews and paper synthesis.', 'https://elicit.com/', ['papers', 'literature-review']),
  ai('ai-consensus', 'Consensus', 'Consensus', 'search-ai', 'Evidence-based search engine across peer-reviewed scientific papers.', 'https://consensus.app/', ['science', 'citations']),
  ai('ai-semantic-scholar', 'Semantic Scholar', 'Allen AI', 'search-ai', 'AI-powered academic paper discovery and citation graph.', 'https://www.semanticscholar.org/', ['papers', 'academia']),
  ai('ai-scite', 'Scite', 'Scite.ai', 'search-ai', 'Smart citations showing whether papers support or contrast a claim.', 'https://scite.ai/', ['citations', 'verification']),
  ai('ai-connected-papers', 'Connected Papers', 'Connected Papers', 'search-ai', 'Visual similarity graph for exploring scientific research fields.', 'https://www.connectedpapers.com/', ['graph', 'papers']),
  ai('ai-exa', 'Exa', 'Exa.ai', 'search-ai', 'Neural search engine designed for AI apps and autonomous agents.', 'https://exa.ai/', ['neural-search', 'api']),
  ai('ai-tavily', 'Tavily', 'Tavily', 'search-ai', 'Real-time web search API tailored for RAG and AI agents.', 'https://tavily.com/', ['rag-search', 'agents']),

  // ── Newest AI App, Web & Full-Stack Builders ────────────────────────────────
  ai('ai-lovable', 'Lovable', 'Lovable', 'ai-builders', 'Prompt-to-full-stack web app builder with Supabase and GitHub sync.', 'https://lovable.dev/', ['full-stack', 'supabase', 'github']),
  ai('ai-bolt-new', 'Bolt.new', 'StackBlitz', 'ai-builders', 'In-browser full-stack AI app builder powered by WebContainers.', 'https://bolt.new/', ['full-stack', 'webcontainers', 'deploy']),
  ai('ai-v0', 'v0 by Vercel', 'Vercel', 'ai-builders', 'AI UI and Next.js full-stack app generator with instant Vercel deploys.', 'https://v0.app/', ['ui-gen', 'nextjs', 'deploy']),
  ai('ai-replit', 'Replit', 'Replit', 'ai-builders', 'Cloud IDE and autonomous Replit Agent for building & shipping apps.', 'https://replit.com/', ['cloud-ide', 'agent', 'deploy']),
  ai('ai-base44', 'Base44', 'Wix / Base44', 'ai-builders', 'All-in-one prompt-to-app builder with built-in auth, DB, and hosting.', 'https://base44.com/', ['no-code', 'full-stack', 'hosting']),
  ai('ai-emergent', 'Emergent', 'Emergent', 'ai-builders', 'Agentic vibe-coding platform for production full-stack web & mobile apps.', 'https://emergent.sh/', ['agentic-builder', 'full-stack']),
  ai('ai-chef-convex', 'Chef by Convex', 'Convex', 'ai-builders', 'Full-stack AI app builder wired to real-time Convex backend functions.', 'https://chef.convex.dev/', ['full-stack', 'realtime-db']),
  ai('ai-create-xyz', 'Anything (Create.xyz)', 'Create', 'ai-builders', 'Text-to-app builder for web tools, mobile apps, and internal dashboards.', 'https://www.create.xyz/', ['no-code', 'web-apps', 'mobile']),
  ai('ai-rork', 'Rork', 'Rork', 'ai-builders', 'AI builder focused on native cross-platform React Native mobile apps.', 'https://rork.com/', ['mobile-apps', 'react-native']),
  ai('ai-flutterflow', 'FlutterFlow', 'FlutterFlow', 'ai-builders', 'Visual app builder with AI screen, schema, and logic generation.', 'https://flutterflow.io/', ['mobile', 'flutter', 'visual-builder']),
  ai('ai-bubble', 'Bubble', 'Bubble', 'ai-builders', 'Full-stack visual web app platform with AI app generation.', 'https://bubble.io/', ['no-code', 'web-apps', 'workflows']),
  ai('ai-framer', 'Framer AI', 'Framer', 'ai-builders', 'Design-first responsive website builder with AI layout & copy tools.', 'https://www.framer.com/', ['websites', 'design', 'animations']),
  ai('ai-webflow', 'Webflow AI', 'Webflow', 'ai-builders', 'Visual web development platform with integrated AI site assistant.', 'https://webflow.com/', ['websites', 'cms', 'design']),
  ai('ai-softr', 'Softr', 'Softr', 'ai-builders', 'AI builder for client portals and internal apps over spreadsheets & DBs.', 'https://www.softr.io/', ['portals', 'no-code']),
  ai('ai-glide', 'Glide', 'Glide', 'ai-builders', 'No-code business app builder with AI workflow actions.', 'https://www.glideapps.com/', ['business-apps', 'no-code']),
  ai('ai-gamma', 'Gamma', 'Gamma', 'ai-builders', 'AI builder for presentations, documents, and shareable micro-sites.', 'https://gamma.app/', ['decks', 'docs', 'web']),
  ai('ai-durable', 'Durable', 'Durable', 'ai-builders', 'Instant AI small-business website generator and CRM suite.', 'https://durable.co/', ['websites', 'smb']),
  ai('ai-10web', '10Web', '10Web', 'ai-builders', 'AI WordPress website builder with automated hosting and optimization.', 'https://10web.io/', ['wordpress', 'websites']),
  ai('ai-wix-ai', 'Wix AI Builder', 'Wix', 'ai-builders', 'Conversational AI website and business tool creator.', 'https://www.wix.com/ai-website-builder', ['websites', 'ecommerce']),

  // ── AI Code Editors, Agents & Dev Tools ─────────────────────────────────────
  ai('ai-github-copilot', 'GitHub Copilot', 'GitHub', 'dev-ai', 'AI coding assistant, agent mode, and pull-request reviewer.', 'https://github.com/features/copilot', ['code-gen', 'pr-review', 'agent']),
  ai('ai-cursor', 'Cursor', 'Anysphere', 'dev-ai', 'AI-native code editor with multi-file Composer and background agents.', 'https://cursor.com/', ['ai-ide', 'multi-file', 'agents']),
  ai('ai-windsurf', 'Windsurf', 'Cognition', 'dev-ai', 'Agentic AI code editor with Cascade deep codebase awareness.', 'https://windsurf.com/', ['ai-ide', 'cascade', 'coding']),
  ai('ai-trae', 'Trae', 'ByteDance', 'dev-ai', 'Adaptive AI IDE and workflow assistant for developers.', 'https://www.trae.ai/', ['ai-ide', 'coding', 'builder']),
  ai('ai-kiro', 'Kiro', 'AWS', 'dev-ai', 'Spec-driven agentic IDE turning prompts into structured tasks and code.', 'https://kiro.dev/', ['spec-driven', 'ai-ide', 'aws']),
  ai('ai-claude-code', 'Claude Code', 'Anthropic', 'dev-ai', 'Agentic terminal and repository coding tool for complex engineering.', 'https://www.anthropic.com/claude-code', ['cli-agent', 'refactoring', 'git']),
  ai('ai-openai-codex', 'OpenAI Codex', 'OpenAI', 'dev-ai', 'Cloud software engineering agent running parallel coding tasks.', 'https://openai.com/codex/', ['cloud-agent', 'coding', 'prs']),
  ai('ai-devin', 'Devin', 'Cognition', 'dev-ai', 'Autonomous software engineer for planning, coding, and debugging.', 'https://devin.ai/', ['autonomous', 'engineering']),
  ai('ai-augment', 'Augment Code', 'Augment', 'dev-ai', 'Context-engine AI coding platform built for large codebases.', 'https://www.augmentcode.com/', ['enterprise-code', 'context']),
  ai('ai-zed', 'Zed AI', 'Zed Industries', 'dev-ai', 'High-performance collaborative editor with inline agentic editing.', 'https://zed.dev/', ['fast-ide', 'collaborative']),
  ai('ai-tabnine', 'Tabnine', 'Tabnine', 'dev-ai', 'Privacy-focused enterprise AI code completion and chat.', 'https://www.tabnine.com/', ['enterprise', 'privacy', 'code']),
  ai('ai-amazon-q', 'Amazon Q Developer', 'AWS', 'dev-ai', 'AWS coding, cloud architecture, and app-upgrade AI assistant.', 'https://aws.amazon.com/q/developer/', ['aws', 'cloud', 'coding']),
  ai('ai-cody', 'Sourcegraph Cody', 'Sourcegraph', 'dev-ai', 'Enterprise code intelligence and AI assistant over multi-repo graphs.', 'https://sourcegraph.com/cody', ['code-graph', 'search']),
  ai('ai-cline', 'Cline', 'Open Source', 'dev-ai', 'Open-source autonomous VS Code coding agent with MCP support.', 'https://cline.bot/', ['open-source', 'vscode', 'mcp']),
  ai('ai-continue', 'Continue', 'Open Source', 'dev-ai', 'Open-source AI code assistant supporting local and cloud models.', 'https://www.continue.dev/', ['open-source', 'byok', 'ide']),
  ai('ai-aider', 'Aider', 'Open Source', 'dev-ai', 'Terminal AI pair-programming tool wired directly to Git.', 'https://aider.chat/', ['cli', 'git', 'open-source']),
  ai('ai-openhands', 'OpenHands', 'OpenHands', 'dev-ai', 'Open-source platform for autonomous AI software engineering agents.', 'https://www.all-hands.dev/', ['open-source', 'agents']),

  // ── Image, Visual & Design AI ───────────────────────────────────────────────
  ai('ai-midjourney', 'Midjourney', 'Midjourney', 'image-ai', 'Flagship generative image and visual style creation platform.', 'https://www.midjourney.com/', ['image-gen', 'style', 'creative']),
  ai('ai-firefly', 'Adobe Firefly', 'Adobe', 'image-ai', 'Commercially safe generative imaging, video, and Photoshop AI.', 'https://firefly.adobe.com/', ['image-gen', 'commercial-safe', 'edit']),
  ai('ai-ideogram', 'Ideogram', 'Ideogram', 'image-ai', 'Image generator renowned for crisp typography, posters, and design.', 'https://ideogram.ai/', ['typography', 'image-gen']),
  ai('ai-leonardo', 'Leonardo.ai', 'Canva / Leonardo', 'image-ai', 'Creative image, texture, and game asset generation studio.', 'https://leonardo.ai/', ['assets', 'image-gen', 'canvas']),
  ai('ai-flux-bfl', 'Black Forest Labs (FLUX)', 'Black Forest Labs', 'image-ai', 'High-fidelity FLUX image generation and editing models.', 'https://bfl.ai/', ['flux', 'open-weights', 'image-gen']),
  ai('ai-recraft', 'Recraft', 'Recraft', 'image-ai', 'Design-oriented AI generating editable SVGs, icons, and brand visuals.', 'https://www.recraft.ai/', ['svg', 'brand', 'design']),
  ai('ai-krea', 'Krea AI', 'Krea', 'image-ai', 'Real-time generative canvas, upscaling, and visual editing suite.', 'https://www.krea.ai/', ['realtime', 'upscale', 'image-gen']),
  ai('ai-magnific', 'Magnific AI', 'Freepik', 'image-ai', 'High-detail AI image upscaler, relighter, and enhancer.', 'https://magnific.ai/', ['upscale', 'relight']),
  ai('ai-freepik-ai', 'Freepik AI Suite', 'Freepik', 'image-ai', 'Unified image, mockup, and video generation workspace.', 'https://www.freepik.com/ai', ['design', 'mockups', 'image-gen']),
  ai('ai-canva-ai', 'Canva Magic Studio', 'Canva', 'image-ai', 'Design suite with AI layout, image generation, and brand tools.', 'https://www.canva.com/magic/', ['design', 'brand', 'presentations']),
  ai('ai-figma-ai', 'Figma AI & Make', 'Figma', 'image-ai', 'Collaborative UI design with AI prototyping and interactive Make apps.', 'https://www.figma.com/ai/', ['ui-design', 'prototyping']),
  ai('ai-photoroom', 'Photoroom', 'Photoroom', 'image-ai', 'AI product photography, background removal, and studio lighting.', 'https://www.photoroom.com/', ['product-photo', 'bg-remove']),
  ai('ai-removebg', 'remove.bg', 'Canva', 'image-ai', 'Fast automated background removal for photos and design assets.', 'https://www.remove.bg/', ['bg-remove', 'imaging']),

  // ── Video & Animation AI ────────────────────────────────────────────────────
  ai('ai-sora', 'Sora', 'OpenAI', 'video-ai', 'OpenAI cinematic text-to-video and remix creation platform.', 'https://sora.com/', ['text-to-video', 'cinematic']),
  ai('ai-runway', 'Runway', 'Runway', 'video-ai', 'Gen-series video generation, motion brush, and film editing suite.', 'https://runwayml.com/', ['video-gen', 'vfx', 'editing']),
  ai('ai-pika', 'Pika', 'Pika Labs', 'video-ai', 'Expressive AI video creation, effects, and lip-sync studio.', 'https://pika.art/', ['video-gen', 'effects']),
  ai('ai-kling', 'Kling AI', 'Kuaishou', 'video-ai', 'High-motion photorealistic text-to-video and image-to-video studio.', 'https://klingai.com/', ['video-gen', 'image-to-video']),
  ai('ai-luma', 'Luma Dream Machine', 'Luma AI', 'video-ai', 'Keyframe-controlled video and cinematic motion generation.', 'https://lumalabs.ai/dream-machine', ['video-gen', 'keyframes']),
  ai('ai-hailuo', 'Hailuo AI', 'MiniMax', 'video-ai', 'MiniMax generative video creation platform.', 'https://hailuoai.video/', ['video-gen', 'animation']),
  ai('ai-heygen', 'HeyGen', 'HeyGen', 'video-ai', 'AI avatars, spokesperson videos, and multilingual video translation.', 'https://www.heygen.com/', ['avatars', 'dubbing', 'video']),
  ai('ai-synthesia', 'Synthesia', 'Synthesia', 'video-ai', 'Enterprise AI presenter and training video generator.', 'https://www.synthesia.io/', ['avatars', 'training-video']),
  ai('ai-d-id', 'D-ID', 'D-ID', 'video-ai', 'Interactive talking-portrait avatars and streaming video agents.', 'https://www.d-id.com/', ['avatars', 'realtime-video']),
  ai('ai-descript', 'Descript', 'Descript', 'video-ai', 'Text-based video & podcast editor with Eye Contact and Overdub.', 'https://www.descript.com/', ['video-edit', 'podcasts', 'transcript']),
  ai('ai-opusclip', 'OpusClip', 'OpusClip', 'video-ai', 'Turns long YouTube videos into captioned vertical Shorts automatically.', 'https://www.opus.pro/', ['shorts', 'repurposing', 'youtube']),
  ai('ai-hedra', 'Hedra', 'Hedra', 'video-ai', 'Character performance and expressive lip-sync video studio.', 'https://www.hedra.com/', ['characters', 'lip-sync']),

  // ── Audio, Voice & Music AI ─────────────────────────────────────────────────
  ai('ai-elevenlabs', 'ElevenLabs', 'ElevenLabs', 'audio-ai', 'Lifelike voice synthesis, cloning, dubbing, and conversational audio.', 'https://elevenlabs.io/', ['tts', 'voice-cloning', 'dubbing']),
  ai('ai-suno', 'Suno', 'Suno', 'audio-ai', 'Full-song generative music platform with vocals and arrangements.', 'https://suno.com/', ['music-gen', 'vocals']),
  ai('ai-udio', 'Udio', 'Udio', 'audio-ai', 'Studio-grade AI music composition and stem remixing.', 'https://www.udio.com/', ['music-gen', 'remixes']),
  ai('ai-deepgram', 'Deepgram', 'Deepgram', 'audio-ai', 'Ultra-low-latency speech-to-text and voice agent APIs.', 'https://deepgram.com/', ['stt', 'voice-agents']),
  ai('ai-assemblyai', 'AssemblyAI', 'AssemblyAI', 'audio-ai', 'Speech recognition, diarization, and audio intelligence APIs.', 'https://www.assemblyai.com/', ['stt', 'transcription']),
  ai('ai-murf', 'Murf AI', 'Murf', 'audio-ai', 'Studio voiceover generation for explainers, ads, and courses.', 'https://murf.ai/', ['voiceover', 'tts']),
  ai('ai-speechify', 'Speechify', 'Speechify', 'audio-ai', 'AI text-to-speech reader for docs, articles, and books.', 'https://speechify.com/', ['tts', 'reading']),
  ai('ai-otter', 'Otter.ai', 'Otter.ai', 'audio-ai', 'Live meeting transcription, summaries, and action-item chat.', 'https://otter.ai/', ['meetings', 'transcript']),
  ai('ai-fireflies', 'Fireflies.ai', 'Fireflies', 'audio-ai', 'Automated meeting notetaker and searchable conversation memory.', 'https://fireflies.ai/', ['meetings', 'notes']),
  ai('ai-fathom', 'Fathom', 'Fathom', 'audio-ai', 'AI meeting recorder generating structured summaries and highlights.', 'https://fathom.video/', ['meetings', 'summaries']),

  // ── Open Weights, Hosting & Local Inference ─────────────────────────────────
  ai('ai-huggingface', 'Hugging Face', 'Hugging Face', 'open-local-ai', 'Central hub for open-source models, datasets, and ML Spaces.', 'https://huggingface.co/', ['open-models', 'datasets', 'spaces']),
  ai('ai-ollama', 'Ollama', 'Ollama', 'open-local-ai', 'Run open-weight LLMs locally on macOS, Linux, and Windows.', 'https://ollama.com/', ['local-llm', 'cli', 'open-source']),
  ai('ai-lm-studio', 'LM Studio', 'LM Studio', 'open-local-ai', 'Desktop app for discovering, running, and serving local LLMs.', 'https://lmstudio.ai/', ['local-llm', 'desktop', 'gguf']),
  ai('ai-openrouter', 'OpenRouter', 'OpenRouter', 'open-local-ai', 'Unified API gateway routing across hundreds of frontier & open models.', 'https://openrouter.ai/', ['model-router', 'api']),
  ai('ai-groq', 'Groq', 'Groq', 'open-local-ai', 'Ultra-fast LPU inference platform for open-weight models.', 'https://groq.com/', ['fast-inference', 'lpu']),
  ai('ai-together', 'Together AI', 'Together AI', 'open-local-ai', 'Inference, fine-tuning, and GPU clusters for open AI models.', 'https://www.together.ai/', ['inference', 'fine-tuning']),
  ai('ai-fireworks', 'Fireworks AI', 'Fireworks AI', 'open-local-ai', 'High-throughput serving and compound AI infrastructure.', 'https://fireworks.ai/', ['inference', 'open-models']),
  ai('ai-replicate', 'Replicate', 'Replicate', 'open-local-ai', 'Run and scale open-source image, video, audio, and LLM APIs.', 'https://replicate.com/', ['model-hosting', 'api']),
  ai('ai-fal', 'fal.ai', 'fal', 'open-local-ai', 'Generative media inference platform for FLUX, video, and audio models.', 'https://fal.ai/', ['media-api', 'fast-inference']),
  ai('ai-civitai', 'Civitai', 'Civitai', 'open-local-ai', 'Community repository for open image checkpoints, LoRAs, and workflows.', 'https://civitai.com/', ['loras', 'checkpoints']),
  ai('ai-wandb', 'Weights & Biases', 'W&B', 'open-local-ai', 'Experiment tracking, evaluation, and LLM observability suite.', 'https://wandb.ai/', ['mlops', 'evals', 'tracking']),
  ai('ai-modal', 'Modal', 'Modal', 'open-local-ai', 'Serverless cloud GPU compute for custom ML & AI pipelines.', 'https://modal.com/', ['gpu', 'serverless']),
  ai('ai-jan', 'Jan', 'Menlo Research', 'open-local-ai', 'Open-source offline-first desktop ChatGPT alternative.', 'https://jan.ai/', ['local-llm', 'offline']),
  ai('ai-anythingllm', 'AnythingLLM', 'Mintplex Labs', 'open-local-ai', 'All-in-one local RAG workspace for documents and agents.', 'https://anythingllm.com/', ['local-rag', 'agents']),

  // ── Autonomous Agents & Workflow Automation ─────────────────────────────────
  ai('ai-manus', 'Manus', 'Manus AI', 'agents-automation', 'General autonomous AI agent executing multi-step web and file tasks.', 'https://manus.im/', ['autonomous', 'browser-agent']),
  ai('ai-n8n', 'n8n', 'n8n', 'agents-automation', 'Open-source workflow automation with native AI agent & MCP nodes.', 'https://n8n.io/', ['workflows', 'mcp', 'open-source']),
  ai('ai-make', 'Make', 'Make', 'agents-automation', 'Visual automation platform connecting AI models and thousands of apps.', 'https://www.make.com/', ['automation', 'no-code']),
  ai('ai-zapier', 'Zapier Agents', 'Zapier', 'agents-automation', 'AI automation across 7,000+ connected business web apps.', 'https://zapier.com/agents', ['automation', 'integrations']),
  ai('ai-dify', 'Dify', 'LangGenius', 'agents-automation', 'Open-source LLM app & agentic workflow orchestration studio.', 'https://dify.ai/', ['llmops', 'rag', 'open-source']),
  ai('ai-flowise', 'Flowise', 'FlowiseAI', 'agents-automation', 'Drag-and-drop open-source builder for LLM & agent pipelines.', 'https://flowiseai.com/', ['visual-agents', 'open-source']),
  ai('ai-langchain', 'LangChain / LangSmith', 'LangChain', 'agents-automation', 'Agent framework, graph orchestration, and tracing platform.', 'https://www.langchain.com/', ['frameworks', 'observability']),
  ai('ai-crewai', 'CrewAI', 'CrewAI', 'agents-automation', 'Multi-agent role-playing orchestration framework and studio.', 'https://www.crewai.com/', ['multi-agent', 'orchestration']),
  ai('ai-lindy', 'Lindy', 'Lindy', 'agents-automation', 'No-code AI employees for email, calendar, CRM, and ops.', 'https://www.lindy.ai/', ['ai-agents', 'ops']),
  ai('ai-gumloop', 'Gumloop', 'Gumloop', 'agents-automation', 'Visual AI automation builder for scraping, ops, and research.', 'https://www.gumloop.com/', ['automation', 'scraping']),
  ai('ai-relay', 'Relay.app', 'Relay', 'agents-automation', 'Human-in-the-loop workflow automation with built-in AI steps.', 'https://www.relay.app/', ['workflows', 'hitl']),

  // ── Productivity, Writing & Knowledge AI ────────────────────────────────────
  ai('ai-notion', 'Notion AI', 'Notion', 'productivity-ai', 'Workspace Q&A, research, writing, and meeting notes inside Notion.', 'https://www.notion.com/product/ai', ['docs', 'workspace-ai']),
  ai('ai-grammarly', 'Grammarly', 'Grammarly', 'productivity-ai', 'AI writing, tone, grammar, and rewrite assistant everywhere you type.', 'https://www.grammarly.com/', ['writing', 'editing']),
  ai('ai-jasper', 'Jasper', 'Jasper', 'productivity-ai', 'Brand-voice AI platform for marketing teams and content ops.', 'https://www.jasper.ai/', ['marketing', 'brand-voice']),
  ai('ai-copy-ai', 'Copy.ai', 'Copy.ai', 'productivity-ai', 'Go-to-market AI workflows for sales and content generation.', 'https://www.copy.ai/', ['gtm', 'copywriting']),
  ai('ai-napkin', 'Napkin AI', 'Napkin', 'productivity-ai', 'Turns written text into crisp diagrams, charts, and visuals.', 'https://www.napkin.ai/', ['diagrams', 'visuals']),
  ai('ai-coda-ai', 'Coda AI', 'Coda / Grammarly', 'productivity-ai', 'Collaborative docs and trackers with inline AI automation.', 'https://coda.io/', ['docs', 'tables']),
  ai('ai-clickup-brain', 'ClickUp Brain', 'ClickUp', 'productivity-ai', 'AI knowledge manager across tasks, docs, and team updates.', 'https://clickup.com/brain', ['tasks', 'knowledge']),
  ai('ai-airtable-ai', 'Airtable AI', 'Airtable', 'productivity-ai', 'No-code database platform with embedded AI field agents.', 'https://www.airtable.com/platform/ai', ['databases', 'agents']),
  ai('ai-miro-ai', 'Miro AI', 'Miro', 'productivity-ai', 'Visual whiteboard with AI clustering, mind maps, and prototypes.', 'https://miro.com/ai/', ['whiteboard', 'diagrams']),
  ai('ai-granola', 'Granola', 'Granola', 'productivity-ai', 'AI notepad that enhances your own meeting notes without a bot joining.', 'https://www.granola.ai/', ['meetings', 'notes']),
  ai('ai-mem', 'Mem', 'Mem', 'productivity-ai', 'Self-organizing AI note workspace that surfaces related context.', 'https://get.mem.ai/', ['notes', 'knowledge']),
  ai('ai-tana', 'Tana', 'Tana', 'productivity-ai', 'Structured outliner with AI voice capture and supertag workflows.', 'https://tana.inc/', ['outliner', 'voice-notes']),
  ai('ai-readwise', 'Readwise Reader', 'Readwise', 'productivity-ai', 'AI-assisted reading inbox with Ghostreader Q&A and highlights.', 'https://readwise.io/read', ['reading', 'highlights']),
  ai('ai-beautiful-ai', 'Beautiful.ai', 'Beautiful.ai', 'productivity-ai', 'Smart presentation maker with automated slide layout AI.', 'https://www.beautiful.ai/', ['decks', 'design']),
];

export function getAiAppsCatalogStats(): {
  total: number;
  vendorCount: number;
  byCategory: Record<AiCatalogCategory, number>;
} {
  const vendors = new Set<string>();
  const byCategory = Object.fromEntries(
    AI_CATEGORY_ORDER.map((cat) => [cat, 0])
  ) as Record<AiCatalogCategory, number>;
  for (const app of GLOBAL_AI_APPS_CATALOG) {
    vendors.add(app.vendor);
    byCategory[app.category] = (byCategory[app.category] ?? 0) + 1;
  }
  return {
    total: GLOBAL_AI_APPS_CATALOG.length,
    vendorCount: vendors.size,
    byCategory,
  };
}
