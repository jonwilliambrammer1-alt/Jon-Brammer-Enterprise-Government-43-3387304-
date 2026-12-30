import React from 'react';
import {
  ArrowUpRight,
  Download,
  GitMerge,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  buildCombinedSynthesisDirective,
  buildLinkedModuleCards,
  buildUnifiedNexusManifest,
  type LinkedApexTabId,
  type UnifiedNexusState,
} from '../utils/nexusIntegrationCore';

interface NexusIntegrationBridgeProps {
  state: UnifiedNexusState;
  onNavigateTab?: (tabId: LinkedApexTabId) => void;
  onRouteCombinedDirective: (directive: string) => void;
  onRefreshLinks: () => void;
}

export const NexusIntegrationBridge: React.FC<NexusIntegrationBridgeProps> = ({
  state,
  onNavigateTab,
  onRouteCombinedDirective,
  onRefreshLinks,
}) => {
  const cards = buildLinkedModuleCards(state);
  const liveCount = cards.filter((c) => c.isLive).length;

  const handleExportManifest = () => {
    const json = buildUnifiedNexusManifest(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sovereign-nexus-manifest-cycle-${state.evolutionCycle}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="nexus-integration-bridge"
      data-testid="nexus-integration-bridge"
      className="rounded-3xl bg-slate-950 border border-cyan-500/35 p-6 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <GitMerge className="w-4 h-4 text-cyan-400" />
            <h3 className="text-base sm:text-lg font-bold text-white">
              Unified AI &amp; ML Integration Bridge
            </h3>
            <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-bold text-cyan-300 tabular-nums">
              {liveCount}/{cards.length} LINKED
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Connects Sovereign Nexus ML with Meta Core / Build One, Hyper-ML Core, Gemini Super-Intel,
            ML Intelligence Core, Unified AI Singularity, and Hydra 4-Head consensus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="nexus-combined-audit-btn"
            onClick={() => onRouteCombinedDirective(buildCombinedSynthesisDirective(state))}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Combine &amp; Route Audit</span>
          </button>
          <button
            type="button"
            onClick={handleExportManifest}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={onRefreshLinks}
            aria-label="Refresh linked AI and ML module status"
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {cards
          .filter((card) => card.id !== 'aladdin-ml-core' && card.id !== 'laview')
          .map((card) => (
            <button
              key={card.id}
              type="button"
              data-testid={`nexus-link-${card.id}`}
              onClick={() => onNavigateTab?.(card.id)}
              className="text-left rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 p-4 space-y-1.5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>{card.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                </span>
                <span
                  className={`text-[10px] font-bold tabular-nums shrink-0 ${
                    card.isLive ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {card.statusLabel}
                </span>
              </div>
              <div className="text-[10px] text-cyan-300/90 uppercase">{card.role}</div>
              <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">{card.detail}</p>
            </button>
          ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {cards
          .filter((card) => card.id === 'aladdin-ml-core' || card.id === 'laview')
          .map((card) => {
            const isLaView = card.id === 'laview';
            return (
              <button
                key={card.id}
                type="button"
                data-testid={`nexus-link-${card.id}`}
                onClick={() => onNavigateTab?.(card.id)}
                className={`w-full text-left rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer group ${
                  isLaView
                    ? 'bg-gradient-to-r from-sky-950/55 via-slate-900/80 to-indigo-950/40 hover:from-sky-950/75 border-sky-500/35 hover:border-sky-400/60'
                    : 'bg-gradient-to-r from-emerald-950/50 via-slate-900/80 to-cyan-950/40 hover:from-emerald-950/70 border-emerald-500/35 hover:border-emerald-400/60'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white">
                    <span>{card.title}</span>
                    <span
                      className={`text-[10px] uppercase font-semibold ${
                        isLaView ? 'text-sky-300' : 'text-emerald-300'
                      }`}
                    >
                      {card.role}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white transition-colors" />
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">{card.detail}</p>
                </div>
                <span
                  className={`text-xs font-bold tabular-nums shrink-0 ${
                    card.isLive
                      ? isLaView
                        ? 'text-sky-300'
                        : 'text-emerald-300'
                      : 'text-amber-300'
                  }`}
                >
                  {card.statusLabel}
                </span>
              </button>
            );
          })}
      </div>
    </section>
  );
};
