import React, { useMemo, useState, useEffect } from 'react';
import {
  Download,
  Layers,
  Lock,
  Network,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { loadSavedState, saveState } from '../utils/buildPersistence';
import {
  NETWORK_PROTOCOLS,
  NETWORK_PROTOCOLS_STORAGE_KEY,
  OSI_LAYERS,
  POLICY_PRESETS,
  buildEncapsulationStack,
  computeProtocolSummary,
  createPolicyForPreset,
  filterNetworkProtocols,
  getLayerComplianceStats,
  type NetworkProtocol,
  type OsiLayerNumber,
  type PolicyPresetId,
  type ProtocolPolicyAction,
  type SecurityPosture,
} from '../utils/networkProtocolsCore';

interface PersistedProtocolState {
  activePreset: PolicyPresetId;
  appliedAt: string;
  policyMap: Record<string, ProtocolPolicyAction>;
}

const DEFAULT_STATE: PersistedProtocolState = {
  activePreset: 'hardened',
  appliedAt: new Date().toISOString(),
  policyMap: createPolicyForPreset('hardened'),
};

const SECURITY_LABEL: Record<SecurityPosture, string> = {
  encrypted: 'Encrypted',
  authenticated: 'Authenticated',
  plaintext: 'Plaintext',
  legacy: 'Legacy',
};

const SECURITY_TEXT_CLASS: Record<SecurityPosture, string> = {
  encrypted: 'text-emerald-400',
  authenticated: 'text-sky-400',
  plaintext: 'text-amber-400',
  legacy: 'text-rose-400',
};

const ACTION_LABEL: Record<ProtocolPolicyAction, string> = {
  enforce: 'Enforce',
  audit: 'Audit',
  block: 'Block',
};

export interface NetworkProtocolsHubProps {
  onNavigateTab?: (tabId: 'live-camera' | 'laview' | 'vpn-rotator' | 'signal-protocol') => void;
}

export const NetworkProtocolsHub: React.FC<NetworkProtocolsHubProps> = ({ onNavigateTab }) => {
  const [persisted, setPersisted] = useState<PersistedProtocolState>(() => {
    const saved = loadSavedState<PersistedProtocolState | null>(
      NETWORK_PROTOCOLS_STORAGE_KEY,
      null
    );
    if (saved && saved.policyMap && typeof saved.policyMap === 'object') {
      return saved;
    }
    return DEFAULT_STATE;
  });

  const [query, setQuery] = useState('');
  const [selectedLayer, setSelectedLayer] = useState<OsiLayerNumber | 'all'>('all');
  const [selectedSecurity, setSelectedSecurity] = useState<SecurityPosture | 'all'>('all');
  const [selectedPolicyFilter, setSelectedPolicyFilter] = useState<ProtocolPolicyAction | 'all'>(
    'all'
  );
  const [browserNativeOnly, setBrowserNativeOnly] = useState(false);
  const [selectedProtocolId, setSelectedProtocolId] = useState<string>('https');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    saveState(NETWORK_PROTOCOLS_STORAGE_KEY, persisted);
  }, [persisted]);

  const summary = useMemo(
    () => computeProtocolSummary(NETWORK_PROTOCOLS, persisted.policyMap),
    [persisted.policyMap]
  );

  const layerStats = useMemo(
    () => getLayerComplianceStats(NETWORK_PROTOCOLS, persisted.policyMap),
    [persisted.policyMap]
  );

  const filteredProtocols = useMemo(
    () =>
      filterNetworkProtocols(NETWORK_PROTOCOLS, persisted.policyMap, {
        query,
        osiLayer: selectedLayer,
        securityStatus: selectedSecurity,
        browserNativeOnly,
        policyAction: selectedPolicyFilter,
      }),
    [query, selectedLayer, selectedSecurity, browserNativeOnly, selectedPolicyFilter, persisted.policyMap]
  );

  const selectedProtocol: NetworkProtocol = useMemo(() => {
    return (
      NETWORK_PROTOCOLS.find((p) => p.id === selectedProtocolId) ??
      filteredProtocols[0] ??
      NETWORK_PROTOCOLS[0]
    );
  }, [selectedProtocolId, filteredProtocols]);

  const encapsulationStack = useMemo(
    () => buildEncapsulationStack(selectedProtocol.id),
    [selectedProtocol.id]
  );

  const handleApplyPreset = (presetId: PolicyPresetId) => {
    const nextMap = createPolicyForPreset(presetId);
    const appliedAt = new Date().toISOString();
    setPersisted({ activePreset: presetId, appliedAt, policyMap: nextMap });
    if (presetId === 'browser-native') {
      setBrowserNativeOnly(true);
    } else if (browserNativeOnly) {
      setBrowserNativeOnly(false);
    }
    setStatusNotice(`Applied "${POLICY_PRESETS[presetId].label}" policy across ${NETWORK_PROTOCOLS.length} protocols.`);
  };

  const handleSetProtocolPolicy = (protocolId: string, action: ProtocolPolicyAction) => {
    setPersisted((prev) => ({
      ...prev,
      appliedAt: new Date().toISOString(),
      policyMap: {
        ...prev.policyMap,
        [protocolId]: action,
      },
    }));
    const target = NETWORK_PROTOCOLS.find((p) => p.id === protocolId);
    if (target) {
      setStatusNotice(`Updated ${target.acronym} policy to ${ACTION_LABEL[action]}.`);
    }
  };

  const handleResetFilters = () => {
    setQuery('');
    setSelectedLayer('all');
    setSelectedSecurity('all');
    setSelectedPolicyFilter('all');
    setBrowserNativeOnly(false);
  };

  const handleExportPolicy = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      activePreset: persisted.activePreset,
      summary,
      protocols: NETWORK_PROTOCOLS.map((proto) => ({
        id: proto.id,
        acronym: proto.acronym,
        name: proto.name,
        osiLayer: proto.osiLayer,
        ports: proto.ports,
        rfc: proto.rfc,
        securityStatus: proto.securityStatus,
        browserNative: proto.browserNative,
        policyAction: persisted.policyMap[proto.id] ?? 'audit',
        secureAlternative: proto.secureAlternative ?? null,
        hardeningGuidance: proto.hardeningGuidance,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `network-protocol-policy-${persisted.activePreset}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusNotice(`Exported ${NETWORK_PROTOCOLS.length} protocol rules to JSON.`);
  };

  const activePolicyForSelected = persisted.policyMap[selectedProtocol.id] ?? 'audit';

  return (
    <section
      data-testid="network-protocols-hub"
      className="scroll-mt-24 bg-slate-950 text-slate-100 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>OSI Layers 1–7</span>
            <span aria-hidden="true">·</span>
            <span>TCP/IP Suite</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{NETWORK_PROTOCOLS.length} Standard Protocols</span>
            <span aria-hidden="true">·</span>
            <span>Local Browser Policy Matrix</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white flex items-center gap-2.5">
            <Network className="w-5 h-5 text-sky-400 shrink-0" />
            <span>Computer Network Protocols &amp; Hardening Hub</span>
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Defensive catalog and policy matrix covering standard networking protocols from Physical
            (L1) through Application (L7). Web browsers run only high-level encrypted specs natively;
            OS- and switch-level protocols are configured here as actionable reference policy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('live-camera')}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500"
            >
              Live Camera Feed
            </button>
          )}
          <button
            type="button"
            onClick={handleExportPolicy}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Policy JSON</span>
          </button>
        </div>
      </div>

      {/* Policy Preset Controls */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-medium text-slate-300">Apply Network Policy Profile</div>
          <div className="text-xs text-slate-400 tabular-nums">
            Last applied: {new Date(persisted.appliedAt).toLocaleTimeString()}
            {statusNotice && (
              <>
                <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
                <span className="text-sky-400">{statusNotice}</span>
              </>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(Object.keys(POLICY_PRESETS) as PolicyPresetId[]).map((presetId) => {
            const preset = POLICY_PRESETS[presetId];
            const isActive = persisted.activePreset === presetId;
            return (
              <button
                key={presetId}
                type="button"
                data-testid={`preset-${presetId}`}
                aria-pressed={isActive}
                onClick={() => handleApplyPreset(presetId)}
                className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 ${
                  isActive
                    ? 'bg-sky-950/50 border-sky-500 text-white'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-900 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{preset.label}</span>
                  {isActive && <span className="text-xs text-sky-400 whitespace-nowrap">Active</span>}
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{preset.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
          <div className="text-xs text-slate-400">Enforced Protocols</div>
          <div className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            {summary.enforced}
            <span className="text-sm text-slate-500 font-normal"> / {summary.total}</span>
          </div>
          <div className="text-xs text-slate-400 mt-1 tabular-nums">
            {summary.audited} auditing · {summary.blocked} blocked
          </div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
          <div className="text-xs text-slate-400">Encrypted &amp; Authenticated</div>
          <div className="text-2xl font-semibold text-emerald-400 font-mono tabular-nums mt-1">
            {summary.encryptedCoveragePct}%
          </div>
          <div className="text-xs text-slate-400 mt-1 tabular-nums">
            {summary.encryptedCount} encrypted · {summary.authenticatedCount} auth
          </div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
          <div className="text-xs text-slate-400">Legacy Standards Blocked</div>
          <div className="text-2xl font-semibold text-sky-400 font-mono tabular-nums mt-1">
            {summary.legacyBlockedPct}%
          </div>
          <div className="text-xs text-slate-400 mt-1 tabular-nums">
            {summary.legacyCount} legacy · {summary.plaintextCount} plaintext
          </div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4">
          <div className="text-xs text-slate-400">Browser-Native Runtime</div>
          <div className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            {summary.browserNativeCount}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            HTTPS, HTTP/3, WSS, WebRTC, DoH
          </div>
        </div>
      </div>

      {/* Main Split: OSI Layers + Table + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: OSI Stack Filter + Table */}
        <div className="xl:col-span-8 space-y-4">
          {/* Interactive 7-Layer OSI Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-400" />
                <span>OSI Reference Stack</span>
              </h3>
              {selectedLayer !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedLayer('all')}
                  className="text-xs text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  Show all 7 layers
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {layerStats.map((item) => {
                const isSelected = selectedLayer === item.layer;
                return (
                  <button
                    key={item.layer}
                    type="button"
                    data-testid={`osi-layer-${item.layer}`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedLayer((prev) => (prev === item.layer ? 'all' : item.layer))
                    }
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 ${
                      isSelected
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-200 hover:bg-slate-900 hover:border-slate-700'
                    }`}
                  >
                    <div className={`text-xs font-mono tabular-nums ${isSelected ? 'text-sky-100' : 'text-slate-400'}`}>
                      L{item.layer}
                    </div>
                    <div className="text-xs font-semibold truncate mt-0.5">{item.name}</div>
                    <div className={`text-[11px] font-mono tabular-nums mt-1 ${isSelected ? 'text-sky-100' : 'text-slate-400'}`}>
                      {item.enforced}/{item.total} on
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <label htmlFor="protocol-search" className="sr-only">
                Search protocols
              </label>
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="protocol-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search protocol, port, RFC, or category..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <label htmlFor="security-filter" className="sr-only">
              Filter by security posture
            </label>
            <select
              id="security-filter"
              value={selectedSecurity}
              onChange={(e) => setSelectedSecurity(e.target.value as SecurityPosture | 'all')}
              className="pl-3 pr-7 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="all">All Security</option>
              <option value="encrypted">Encrypted</option>
              <option value="authenticated">Authenticated</option>
              <option value="plaintext">Plaintext</option>
              <option value="legacy">Legacy</option>
            </select>

            <label htmlFor="policy-filter" className="sr-only">
              Filter by policy action
            </label>
            <select
              id="policy-filter"
              value={selectedPolicyFilter}
              onChange={(e) =>
                setSelectedPolicyFilter(e.target.value as ProtocolPolicyAction | 'all')
              }
              className="pl-3 pr-7 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="all">All Policies</option>
              <option value="enforce">Enforced</option>
              <option value="audit">Audited</option>
              <option value="block">Blocked</option>
            </select>

            <button
              type="button"
              aria-pressed={browserNativeOnly}
              onClick={() => setBrowserNativeOnly((prev) => !prev)}
              className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                browserNativeOnly
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Browser-Native
            </button>
          </div>

          {/* Table */}
          <div className="border border-slate-800 rounded-lg overflow-hidden bg-slate-900/40">
            <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="sticky top-0 bg-slate-900 border-b border-slate-800 text-xs text-slate-400 font-medium">
                  <tr>
                    <th className="py-2.5 px-2.5">Protocol</th>
                    <th className="py-2.5 px-2">Layer</th>
                    <th className="py-2.5 px-2">Port(s)</th>
                    <th className="py-2.5 px-2">Security</th>
                    <th className="py-2.5 px-2.5 text-right">Policy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredProtocols.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 px-4 text-center space-y-3">
                        <p className="text-sm text-slate-400">
                          No protocols match the current filters.
                        </p>
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Filters</span>
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredProtocols.map((proto) => {
                      const action = persisted.policyMap[proto.id] ?? 'audit';
                      const isSelected = selectedProtocol.id === proto.id;
                      return (
                        <tr
                          key={proto.id}
                          onClick={() => setSelectedProtocolId(proto.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-sky-950/40' : 'hover:bg-slate-900/80'
                          }`}
                        >
                          <td className="py-2.5 px-2.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedProtocolId(proto.id);
                              }}
                              className="text-left focus-visible:outline-2 focus-visible:outline-sky-500 rounded cursor-pointer"
                            >
                              <div className="font-semibold text-white text-sm flex items-center gap-1.5">
                                <span>{proto.acronym}</span>
                                {proto.browserNative && (
                                  <span className="text-[11px] font-normal text-sky-400">Web</span>
                                )}
                              </div>
                              <div className="text-xs text-slate-400 truncate max-w-[165px]">
                                {proto.name}
                              </div>
                            </button>
                          </td>
                          <td className="py-2.5 px-2 text-xs text-slate-300 font-mono tabular-nums whitespace-nowrap">
                            L{proto.osiLayer}
                            <span className="hidden 2xl:inline">
                              {' '}· {OSI_LAYERS.find((l) => l.layer === proto.osiLayer)?.name}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-xs text-slate-300 font-mono tabular-nums whitespace-nowrap max-w-[112px] truncate" title={proto.ports}>
                            {proto.ports}
                          </td>
                          <td className={`py-2.5 px-2 text-xs font-medium whitespace-nowrap ${SECURITY_TEXT_CLASS[proto.securityStatus]}`}>
                            {SECURITY_LABEL[proto.securityStatus]}
                          </td>
                          <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1" role="group" aria-label={`Policy for ${proto.acronym}`}>
                              {(['enforce', 'audit', 'block'] as ProtocolPolicyAction[]).map((opt) => {
                                const active = action === opt;
                                const activeClass =
                                  opt === 'enforce'
                                    ? 'bg-emerald-600 text-white border-emerald-500'
                                    : opt === 'block'
                                    ? 'bg-rose-600 text-white border-rose-500'
                                    : 'bg-slate-700 text-white border-slate-500';
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    aria-pressed={active}
                                    aria-label={`Set ${proto.acronym} to ${ACTION_LABEL[opt]}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSetProtocolPolicy(proto.id, opt);
                                    }}
                                    className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                                      active
                                        ? activeClass
                                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-600'
                                    }`}
                                  >
                                    {ACTION_LABEL[opt]}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between px-3 py-2 border-t border-slate-800 text-xs text-slate-400 tabular-nums">
              <span>
                Showing {filteredProtocols.length} of {NETWORK_PROTOCOLS.length} protocols
              </span>
              {(query ||
                selectedLayer !== 'all' ||
                selectedSecurity !== 'all' ||
                selectedPolicyFilter !== 'all' ||
                browserNativeOnly) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Protocol Detail & L7 -> L1 Encapsulation Inspector */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="border border-slate-800 rounded-lg bg-slate-900/50 p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-mono tabular-nums">Layer {selectedProtocol.osiLayer}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedProtocol.tcpIpLayer}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedProtocol.rfc}</span>
              </div>
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                {selectedProtocol.securityStatus === 'encrypted' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : selectedProtocol.securityStatus === 'authenticated' ? (
                  <Lock className="w-4 h-4 text-sky-400 shrink-0" />
                ) : selectedProtocol.securityStatus === 'legacy' ? (
                  <ShieldOff className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <span>{selectedProtocol.acronym}</span>
              </h3>
              <p className="text-xs text-slate-400">{selectedProtocol.name}</p>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{selectedProtocol.summary}</p>

            <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800 text-xs">
              <div>
                <dt className="text-slate-500">Default Port(s)</dt>
                <dd className="text-slate-200 font-mono tabular-nums mt-0.5">
                  {selectedProtocol.ports}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Transport / Carrier</dt>
                <dd className="text-slate-200 font-mono mt-0.5">{selectedProtocol.transport}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Security Posture</dt>
                <dd className={`font-medium mt-0.5 ${SECURITY_TEXT_CLASS[selectedProtocol.securityStatus]}`}>
                  {SECURITY_LABEL[selectedProtocol.securityStatus]}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Current Policy</dt>
                <dd className="text-white font-medium mt-0.5">
                  {ACTION_LABEL[activePolicyForSelected]}
                  {selectedProtocol.browserNative ? ' · Browser-Native' : ' · OS / Infra'}
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-slate-800 space-y-1.5">
              <div className="text-xs font-medium text-slate-300">Defensive Hardening Guidance</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {selectedProtocol.hardeningGuidance}
              </p>
              {selectedProtocol.secureAlternative && (
                <p className="text-xs text-sky-400 pt-1">
                  Recommended alternative: {selectedProtocol.secureAlternative}
                </p>
              )}
            </div>
          </div>

          {/* L7 -> L1 Encapsulation Stack */}
          <div className="border border-slate-800 rounded-lg bg-slate-900/50 p-5 space-y-3">
            <div className="space-y-0.5">
              <h4 className="text-sm font-semibold text-white">Packet Encapsulation Stack</h4>
              <p className="text-xs text-slate-400">
                Typical L7-to-L1 wrapping for {selectedProtocol.acronym} traffic
              </p>
            </div>
            <ol className="space-y-2">
              {encapsulationStack.map((step) => (
                <li
                  key={step.layer}
                  className="p-2.5 rounded-md border border-slate-800 bg-slate-950/70 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-slate-300 tabular-nums">
                      L{step.layer} · {step.layerName}
                    </span>
                    <span className={step.protected ? 'text-emerald-400' : 'text-amber-400'}>
                      {step.protected ? 'Protected' : 'Physical / Raw'}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-white">{step.protocol}</div>
                  <div className="text-[11px] text-slate-400 leading-snug">{step.securityNote}</div>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
};
