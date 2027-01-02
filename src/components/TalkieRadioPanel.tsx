import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Mic,
  PauseCircle,
  Phone,
  PhoneCall,
  Radio,
  Send,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  MASTER_TRIGGER_PHRASE,
} from '../utils/masterTriggerCore';
import {
  type TalkieChannelSpec,
  type TalkieRadioSnapshot,
  type TalkieWakeSource,
} from '../utils/talkieRadioCore';
import { VOICE_TALKIE_RADIO_EVENT } from '../utils/voiceCommands';
import { subscribeUnifiedStream } from '../utils/unifiedStreamClient';
import type { UnifiedServerSnapshot } from '../utils/unifiedServerCore';

export interface TalkieRadioPanelProps {
  onSyncUpdates?: (payload: {
    unifiedServer?: UnifiedServerSnapshot | null;
  }) => void;
}

function playRadioTone(kind: 'ptt-start' | 'ptt-end' | 'wake' | 'standby', muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.06, now);

    if (kind === 'ptt-start') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === 'ptt-end') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1120, now);
      osc.frequency.setValueAtTime(760, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (kind === 'wake') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      osc.frequency.setValueAtTime(1174.66, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    }
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 350);
  } catch {
    // Ignore audio context restrictions
  }
}

export const TalkieRadioPanel: React.FC<TalkieRadioPanelProps> = ({ onSyncUpdates }) => {
  const [radio, setRadio] = useState<TalkieRadioSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [pttActive, setPttActive] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('512-568-4013');
  const [copiedHook, setCopiedHook] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/talkie-radio/status', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.talkieRadio) {
        const snap = data.talkieRadio as TalkieRadioSnapshot;
        setRadio(snap);
        setPhoneInput(snap.standbyPhone);
        setErrorMsg(null);
      }
    } catch {
      setErrorMsg('Unable to reach Talkie Radio Standby Gate.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();

    const onVoiceEvent = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.talkieRadio) {
        setRadio(detail.talkieRadio as TalkieRadioSnapshot);
      } else {
        void loadStatus();
      }
    };
    window.addEventListener(VOICE_TALKIE_RADIO_EVENT, onVoiceEvent);

    const unsubscribe = subscribeUnifiedStream('talkie-radio', (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed?.appName) {
          setRadio(parsed as TalkieRadioSnapshot);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    });
    return () => {
      window.removeEventListener(VOICE_TALKIE_RADIO_EVENT, onVoiceEvent);
      unsubscribe();
    };
  }, [loadStatus]);

  const handleStandby = async () => {
    setBusy('standby');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/talkie-radio/standby', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: `All systems on standby — waiting for "${MASTER_TRIGGER_PHRASE}" or phone call.`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.talkieRadio) throw new Error(data?.error || 'Standby failed.');
      setRadio(data.talkieRadio as TalkieRadioSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      playRadioTone('standby', muted);
      setNotice('Everything is now on standby awaiting trigger word or phone call.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not enter standby mode.');
    } finally {
      setBusy(null);
    }
  };

  const handleWake = async (source: TalkieWakeSource, phrase?: string) => {
    setBusy(`wake-${source}`);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/talkie-radio/wake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source,
          phrase: phrase ?? MASTER_TRIGGER_PHRASE,
          caller: radio?.standbyPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.talkieRadio) throw new Error(data?.error || 'Wake failed.');
      setRadio(data.talkieRadio as TalkieRadioSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      playRadioTone('wake', muted);
      setNotice(data.talkieRadio.lastWakeDetail || 'Build awakened from standby.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not wake build.');
    } finally {
      setBusy(null);
    }
  };

  const handleTransmit = async (text: string, source: TalkieWakeSource = 'ptt') => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setBusy('transmit');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/talkie-radio/transmit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          channelId: radio?.activeChannel.id ?? 'ch-1',
          sender: 'Commander',
          source,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.talkieRadio) throw new Error(data?.error || 'Transmit failed.');
      setRadio(data.talkieRadio as TalkieRadioSnapshot);
      onSyncUpdates?.({ unifiedServer: data.unifiedServer ?? null });
      setMessageInput('');
      playRadioTone(data.wokeSystem ? 'wake' : 'ptt-end', muted);
      setNotice(
        data.wokeSystem
          ? 'Trigger phrase detected — build awakened from standby!'
          : `Transmitted on ${data.transmission?.channelCode ?? 'CH-01'}.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Transmission failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleChannelChange = async (channelId: TalkieChannelSpec['id']) => {
    setBusy(`ch-${channelId}`);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/talkie-radio/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activeChannelId: channelId }),
      });
      const data = await res.json();
      if (res.ok && data?.talkieRadio) {
        setRadio(data.talkieRadio as TalkieRadioSnapshot);
      }
    } catch {
      setErrorMsg('Could not switch radio channel.');
    } finally {
      setBusy(null);
    }
  };

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('phone');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/talkie-radio/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ standbyPhone: phoneInput }),
      });
      const data = await res.json();
      if (!res.ok || !data?.talkieRadio) throw new Error(data?.error || 'Save failed.');
      setRadio(data.talkieRadio as TalkieRadioSnapshot);
      setPhoneInput(data.talkieRadio.standbyPhone);
      setNotice(`Standby line updated to ${data.talkieRadio.standbyPhone}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not update standby phone line.');
    } finally {
      setBusy(null);
    }
  };

  const startPtt = () => {
    if (pttActive) return;
    setPttActive(true);
    playRadioTone('ptt-start', muted);

    const SpeechRec =
      typeof window !== 'undefined'
        ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        : null;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = (ev: any) => {
          const transcript = ev?.results?.[0]?.[0]?.transcript;
          if (transcript) {
            void handleTransmit(transcript, 'ptt');
          }
        };
        rec.onerror = () => {};
        rec.onend = () => {
          setPttActive(false);
        };
        recognitionRef.current = rec;
        rec.start();
      } catch {
        // Fallback to manual typed dispatch
      }
    }
  };

  const stopPtt = () => {
    if (!pttActive) return;
    setPttActive(false);
    playRadioTone('ptt-end', muted);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
  };

  const copyWebhook = async () => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      await navigator.clipboard.writeText(`${origin}/api/talkie-radio/wake`);
      setCopiedHook(true);
      setTimeout(() => setCopiedHook(false), 1800);
    } catch {
      setErrorMsg('Clipboard unavailable — copy /api/talkie-radio/wake manually.');
    }
  };

  if (loading && !radio) {
    return (
      <section
        data-testid="talkie-radio-panel"
        className="border border-slate-800 rounded-xl bg-slate-950/90 p-5"
      >
        <div className="h-6 w-64 bg-slate-900 rounded animate-pulse" />
      </section>
    );
  }

  const isStandby = radio?.mode === 'standby';
  const isCall = radio?.mode === 'call-override';

  return (
    <section
      data-testid="talkie-radio-panel"
      className={`border rounded-xl p-5 space-y-4 transition-colors ${
        isStandby
          ? 'border-amber-500/45 bg-gradient-to-br from-slate-950 via-slate-950 to-amber-950/15'
          : isCall
          ? 'border-cyan-500/50 bg-gradient-to-br from-slate-950 via-slate-950 to-cyan-950/20'
          : 'border-emerald-500/40 bg-gradient-to-br from-slate-950 via-slate-950 to-emerald-950/15'
      }`}
    >
      {/* Header & Standby Gate State */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              data-testid="talkie-standby-status"
              className={`font-mono font-semibold inline-flex items-center gap-1.5 ${
                isStandby ? 'text-amber-300' : isCall ? 'text-cyan-300' : 'text-emerald-400'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>
                {isStandby
                  ? 'STANDBY — AWAITING TRIGGER OR CALL'
                  : isCall
                  ? 'CALL OVERRIDE — ACTIVE'
                  : 'ACTIVE — TRIGGER ENGAGED'}
              </span>
            </span>
            {radio && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {radio.activeChannel.code} · {radio.activeChannel.freqLabel}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {radio.wakeCount} wake(s)
                </span>
              </>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-white flex items-center gap-2">
            <span>Talkie Radio &amp; Standby Gate</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Merged Talkie Radio push-to-talk console &amp; build standby gate. Keep the entire
            platform on <span className="text-amber-200 font-medium">standby</span> until woken by
            your trigger word (<span className="text-slate-200">&quot;{MASTER_TRIGGER_PHRASE}&quot;</span>{' '}
            / <span className="text-slate-200">&quot;Apex radio&quot;</span>) or a phone call wake
            event. Because browsers cannot directly intercept carrier calls or private third-party
            app audio, connect phone automations to the wake endpoint below or use the dialer and
            PTT controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="talkie-standby-btn"
            disabled={busy !== null}
            onClick={() => void handleStandby()}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-60 text-amber-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <PauseCircle className="w-3.5 h-3.5" />
            <span>Put Everything on Standby</span>
          </button>

          <button
            type="button"
            data-testid="talkie-wake-word-btn"
            disabled={busy !== null}
            onClick={() => void handleWake('trigger-word', MASTER_TRIGGER_PHRASE)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Trigger Word Wake</span>
          </button>

          <button
            type="button"
            data-testid="talkie-wake-call-btn"
            disabled={busy !== null}
            onClick={() => void handleWake('phone-call')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Phone Call Wake</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-lg border border-rose-700/60 bg-rose-950/40 text-rose-200 text-xs"
        >
          {errorMsg}
        </div>
      )}

      {notice && !errorMsg && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-lg border border-emerald-700/50 bg-emerald-950/30 text-emerald-200 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {radio && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Channels + PTT + Dispatch */}
          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {radio.channels.map((ch) => {
                const active = ch.id === radio.activeChannel.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void handleChannelChange(ch.id)}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-cyan-500/70 bg-cyan-500/15 text-white'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-[11px] font-mono font-semibold">{ch.code}</div>
                    <div className="text-[11px] truncate">{ch.name}</div>
                    <div className="text-[10px] font-mono text-slate-500">{ch.freqLabel}</div>
                  </button>
                );
              })}
            </div>

            {/* Push-to-Talk & Typed Radio Dispatch */}
            <div className="border border-slate-800 rounded-lg bg-slate-900/45 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium text-slate-200">
                  Push-to-Talk ({radio.activeChannel.code} · {radio.activeChannel.name})
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={muted ? 'Unmute radio tones' : 'Mute radio tones'}
                    onClick={() => setMuted((m) => !m)}
                    className="px-2 py-1 rounded border border-slate-700 bg-slate-950 text-slate-300 hover:text-white inline-flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{muted ? 'Muted' : 'Tone On'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="talkie-ptt-btn"
                    onPointerDown={startPtt}
                    onPointerUp={stopPtt}
                    onPointerLeave={stopPtt}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer select-none transition-colors ${
                      pttActive
                        ? 'bg-rose-600 text-white'
                        : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{pttActive ? 'Transmitting...' : 'Hold to Talk'}</span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleTransmit(messageInput, 'ptt');
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  data-testid="talkie-message-input"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder='Send radio message (e.g. "Apex vibe check, over")...'
                  className="flex-1 px-3 py-2 text-xs font-mono rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  data-testid="talkie-send-btn"
                  disabled={busy !== null || !messageInput.trim()}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-cyan-500/50 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 text-cyan-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Transmit</span>
                </button>
              </form>
            </div>
          </div>

          {/* Right: Phone Line + App Companion + Automation Hook */}
          <div className="lg:col-span-5 space-y-3">
            <div className="border border-slate-800 rounded-lg bg-slate-900/45 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">Standby Phone Line</span>
                <a
                  href={radio.telHref}
                  className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
                >
                  <Phone className="w-3 h-3" />
                  <span>Dial {radio.standbyPhone}</span>
                </a>
              </div>
              <form onSubmit={handleSavePhone} className="flex gap-2">
                <input
                  type="tel"
                  aria-label="Standby phone line number"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs font-mono rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  disabled={busy !== null}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  Save Line
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                <button
                  type="button"
                  onClick={() => void copyWebhook()}
                  className="text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedHook ? 'Copied wake URL!' : 'Copy Wake Webhook'}</span>
                </button>
                <a
                  href={radio.playStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-300 hover:text-violet-200 inline-flex items-center gap-1"
                >
                  <span>Talkie Radio App</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Transmission & Wake Log */}
            <div className="border border-slate-800 rounded-lg bg-slate-950/75 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Radio &amp; Wake Log</span>
                <span>{radio.transmissionCount} total</span>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {radio.transmissions.length === 0 ? (
                  <div className="text-[11px] text-slate-500">
                    Standby gate armed. No radio transmissions logged yet.
                  </div>
                ) : (
                  [...radio.transmissions]
                    .reverse()
                    .slice(0, 8)
                    .map((tx) => (
                      <div
                        key={tx.id}
                        className="text-[11px] border border-slate-800/80 rounded bg-slate-900/50 px-2.5 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500">
                          <span className="truncate text-cyan-300">
                            {tx.channelCode} · {tx.sender}
                            {tx.wokeSystem ? ' · WOKE' : ''}
                          </span>
                          <span className="shrink-0">
                            {new Date(tx.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </span>
                        </div>
                        <div className="text-slate-200 leading-snug mt-0.5">{tx.message}</div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
