import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Download,
  Eye,
  Grid2x2,
  Maximize2,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Video,
} from 'lucide-react';
import { loadSavedState, saveState } from '../utils/buildPersistence';
import {
  CAMERA_FEEDS,
  boxToCameraEvent,
  computeMockCameraBoxes,
  detectMotionBoxesFromFrames,
  getCameraFeedSpec,
  type ActiveBoundingBox,
  type CameraFeedId,
  type FeedSourceMode,
  type ViewerLayoutMode,
  type VisionMode,
} from '../utils/cameraFeedEngine';
import { renderCameraFrame } from '../utils/cameraSceneRenderer';
import {
  LAVIEW_AI_SNAPSHOT_KEY,
  LAVIEW_AI_STATE_KEY,
  buildLaViewAiSnapshot,
  normalizeLaViewAiState,
  scoreAndEvaluateCameraEvents,
  trainCameraAiModel,
  type LaViewAiState,
} from '../utils/laviewSecurityAiCore';

interface LiveCameraFeedHubProps {
  onNavigateTab?: (tabId: 'laview' | 'neon-omniverse-prime-supreme' | 'aladdin-ml-core') => void;
}

const SAMPLE_COLS = 48;
const SAMPLE_ROWS = 36;

export const LiveCameraFeedHub: React.FC<LiveCameraFeedHubProps> = ({ onNavigateTab }) => {
  const [sourceMode, setSourceMode] = useState<FeedSourceMode>('mock');
  const [layoutMode, setLayoutMode] = useState<ViewerLayoutMode>('single');
  const [activeCameraId, setActiveCameraId] = useState<CameraFeedId>('cam-front-entry');
  const [visionMode, setVisionMode] = useState<VisionMode>('color');
  const [showBoxes, setShowBoxes] = useState<boolean>(true);
  const [showZone, setShowZone] = useState<boolean>(true);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // WebRTC state
  const [webrtcStatus, setWebrtcStatus] = useState<'idle' | 'requesting' | 'active' | 'error'>('idle');
  const [webrtcError, setWebrtcError] = useState<string | null>(null);
  const [webrtcResolution, setWebrtcResolution] = useState<string | null>(null);

  // Shared LaView Camera AI model & persistence
  const [aiState, setAiState] = useState<LaViewAiState>(() =>
    normalizeLaViewAiState(loadSavedState<unknown>(LAVIEW_AI_STATE_KEY, null))
  );
  const [activeTracks, setActiveTracks] = useState<ActiveBoundingBox[]>([]);
  const [labeledIds, setLabeledIds] = useState<Record<string, 'threat' | 'false-alarm'>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Refs for smooth animation loop without 60Hz React re-renders
  const primaryCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridCanvasRefs = useRef<Record<string, HTMLCanvasElement | null>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const samplerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevLumaRef = useRef<Uint8Array | null>(null);
  const elapsedRef = useRef<number>(4.2);
  const lastFrameTsRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);
  const webrtcBoxesRef = useRef<ActiveBoundingBox[]>([]);
  const lastSampleTsRef = useRef<number>(0);

  const modelRef = useRef(aiState.model);
  const activeCameraRef = useRef(activeCameraId);
  const visionModeRef = useRef(visionMode);
  const showBoxesRef = useRef(showBoxes);
  const showZoneRef = useRef(showZone);
  const isPausedRef = useRef(isPaused);
  const sourceModeRef = useRef(sourceMode);
  const layoutModeRef = useRef(layoutMode);

  modelRef.current = aiState.model;
  activeCameraRef.current = activeCameraId;
  visionModeRef.current = visionMode;
  showBoxesRef.current = showBoxes;
  showZoneRef.current = showZone;
  isPausedRef.current = isPaused;
  sourceModeRef.current = sourceMode;
  layoutModeRef.current = layoutMode;

  const activeCamera = useMemo(() => getCameraFeedSpec(activeCameraId), [activeCameraId]);
  const evalSummary = useMemo(
    () => scoreAndEvaluateCameraEvents(aiState.model, aiState.events).summary,
    [aiState.model, aiState.events]
  );

  // Persist AI model & snapshot whenever threshold/feedback changes
  useEffect(() => {
    saveState(LAVIEW_AI_STATE_KEY, aiState);
    const snapshot = buildLaViewAiSnapshot([], aiState);
    saveState(LAVIEW_AI_SNAPSHOT_KEY, snapshot);
  }, [aiState]);

  const stopWebRtcStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    prevLumaRef.current = null;
    webrtcBoxesRef.current = [];
    setWebrtcResolution(null);
    setWebrtcStatus('idle');
  }, []);

  const startWebRtcStream = useCallback(async () => {
    setWebrtcError(null);
    setWebrtcStatus('requesting');
    setSourceMode('webrtc');
    setLayoutMode('single');

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setWebrtcStatus('error');
      setWebrtcError(
        'This browser does not support WebRTC camera access (getUserMedia). Switched back to mock camera feeds or retry in a supported browser.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      const settings = track?.getSettings?.();
      if (settings?.width && settings?.height) {
        setWebrtcResolution(`${settings.width}x${settings.height}`);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      prevLumaRef.current = null;
      setWebrtcStatus('active');
    } catch (err) {
      stopWebRtcStream();
      setWebrtcStatus('error');
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setWebrtcError(
          'Camera permission was denied. Allow camera access in your browser settings or return to the mock camera feed.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setWebrtcError(
          'No physical camera device was found on this system. Use the mock camera feed to inspect live AI bounding boxes.'
        );
      } else {
        setWebrtcError(
          'Unable to start a WebRTC camera stream right now. You can continue monitoring on the mock camera feed.'
        );
      }
    }
  }, [stopWebRtcStream]);

  // Clean up camera tracks on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleSelectSource = (mode: FeedSourceMode) => {
    if (mode === 'mock') {
      stopWebRtcStream();
      setWebrtcError(null);
      setSourceMode('mock');
    } else {
      void startWebRtcStream();
    }
  };

  const handleThresholdChange = (nextThreshold: number) => {
    const clamped = Math.max(0.35, Math.min(0.75, Math.round(nextThreshold * 100) / 100));
    setAiState((prev) => ({
      ...prev,
      model: {
        ...prev.model,
        threshold: clamped,
      },
      updatedAtIso: new Date().toISOString(),
    }));
  };

  const handleFeedback = (box: ActiveBoundingBox, label: 'threat' | 'false-alarm') => {
    const camSpec = getCameraFeedSpec(box.cameraId);
    const feedbackEvent = boxToCameraEvent(box, camSpec.name, label);
    setLabeledIds((prev) => ({ ...prev, [box.id]: label }));
    setAiState((prev) => {
      const nextEvents = [feedbackEvent, ...prev.events].slice(0, 24);
      const trained = trainCameraAiModel(prev.model, nextEvents, 40, 0.32);
      const evalRes = scoreAndEvaluateCameraEvents(trained, nextEvents).summary;
      const nextCycle = prev.cycleCount + 1;
      const nextFeedback = prev.feedbackCount + 1;
      return {
        ...prev,
        events: nextEvents,
        model: trained,
        cycleCount: nextCycle,
        feedbackCount: nextFeedback,
        cycleHistory: [
          {
            cycle: nextCycle,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            accuracyPct: evalRes.accuracyPct,
            precisionPct: evalRes.precisionPct,
            recallPct: evalRes.recallPct,
            falsePositiveRatePct: evalRes.falsePositiveRatePct,
            threshold: trained.threshold,
            labeledFeedbackCount: nextFeedback,
            note:
              label === 'threat'
                ? `Live feed confirmed threat (${box.trackId})`
                : `Live feed false-alarm suppression (${box.trackId})`,
          },
          ...prev.cycleHistory,
        ].slice(0, 10),
        updatedAtIso: new Date().toISOString(),
      };
    });
    const message =
      label === 'threat'
        ? `${box.trackId} confirmed as Threat. Camera AI updated and saved.`
        : `${box.trackId} marked False Alarm. Camera AI recalibrated to reduce noise.`;
    setFeedbackBanner(message);
    window.setTimeout(() => {
      setFeedbackBanner((cur) => (cur === message ? null : cur));
    }, 3500);
  };

  const handleCaptureSnapshot = () => {
    const canvas =
      layoutMode === 'single'
        ? primaryCanvasRef.current
        : gridCanvasRefs.current[activeCameraId] ?? null;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `apex-${activeCamera.code.toLowerCase()}-snapshot.png`;
    a.click();
  };

  // Single high-efficiency requestAnimationFrame render loop
  useEffect(() => {
    let rafId = 0;

    const sampleWebRtcMotion = (video: HTMLVideoElement, nowMs: number) => {
      if (nowMs - lastSampleTsRef.current < 110) return;
      lastSampleTsRef.current = nowMs;

      if (!samplerCanvasRef.current) {
        const c = document.createElement('canvas');
        c.width = SAMPLE_COLS;
        c.height = SAMPLE_ROWS;
        samplerCanvasRef.current = c;
      }
      const sCanvas = samplerCanvasRef.current;
      const sCtx = sCanvas.getContext('2d', { willReadFrequently: true });
      if (!sCtx) return;

      sCtx.drawImage(video, 0, 0, SAMPLE_COLS, SAMPLE_ROWS);
      const img = sCtx.getImageData(0, 0, SAMPLE_COLS, SAMPLE_ROWS).data;
      const currLuma = new Uint8Array(SAMPLE_COLS * SAMPLE_ROWS);
      for (let i = 0, p = 0; i < currLuma.length; i++, p += 4) {
        currLuma[i] = Math.round(img[p] * 0.299 + img[p + 1] * 0.587 + img[p + 2] * 0.114);
      }

      if (prevLumaRef.current) {
        webrtcBoxesRef.current = detectMotionBoxesFromFrames(
          prevLumaRef.current,
          currLuma,
          SAMPLE_COLS,
          SAMPLE_ROWS,
          modelRef.current,
          {
            diffThreshold: 20,
            minCells: 6,
            maxBoxes: 5,
            nightMode: visionModeRef.current === 'ir',
            cameraId: activeCameraRef.current,
          }
        );
      }
      prevLumaRef.current = currLuma;
    };

    const tick = (ts: number) => {
      if (!lastFrameTsRef.current) lastFrameTsRef.current = ts;
      const frameDeltaMs = ts - lastFrameTsRef.current;
      const minIntervalMs = layoutModeRef.current === 'grid' ? 110 : 50;
      if (frameDeltaMs < minIntervalMs && ts !== lastFrameTsRef.current) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.15, frameDeltaMs / 1000);
      lastFrameTsRef.current = ts;

      if (!isPausedRef.current) {
        elapsedRef.current += dt;
      }

      const now = new Date();
      const usingWebRtcVideo =
        sourceModeRef.current === 'webrtc' &&
        videoRef.current &&
        videoRef.current.readyState >= 2;

      if (usingWebRtcVideo && !isPausedRef.current && videoRef.current) {
        sampleWebRtcMotion(videoRef.current, ts);
      }

      let primaryTracks: ActiveBoundingBox[] = [];

      if (layoutModeRef.current === 'single') {
        const canvas = primaryCanvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const spec = getCameraFeedSpec(activeCameraRef.current);
            const boxes = usingWebRtcVideo
              ? webrtcBoxesRef.current
              : computeMockCameraBoxes(spec.id, elapsedRef.current, modelRef.current);
            primaryTracks = boxes;
            renderCameraFrame(ctx, canvas.width, canvas.height, {
              camera: spec,
              boxes,
              visionMode: visionModeRef.current,
              showBoxes: showBoxesRef.current,
              showZone: showZoneRef.current,
              elapsedSec: elapsedRef.current,
              now,
              videoEl: usingWebRtcVideo ? videoRef.current : null,
              sourceLabel: usingWebRtcVideo ? 'LIVE WEBRTC' : 'MOCK STREAM',
            });
          }
        }
      } else {
        for (const cam of CAMERA_FEEDS) {
          const canvas = gridCanvasRefs.current[cam.id];
          if (!canvas) continue;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          const boxes = computeMockCameraBoxes(cam.id, elapsedRef.current, modelRef.current);
          if (cam.id === activeCameraRef.current) {
            primaryTracks = boxes;
          }
          renderCameraFrame(ctx, canvas.width, canvas.height, {
            camera: cam,
            boxes,
            visionMode: visionModeRef.current,
            showBoxes: showBoxesRef.current,
            showZone: showZoneRef.current,
            elapsedSec: elapsedRef.current,
            now,
            compact: true,
            sourceLabel: 'MOCK STREAM',
          });
        }
      }

      // Sync React sidebar tracks at ~4Hz for zero layout jitter and low CPU overhead
      if (ts - lastUiSyncRef.current >= 250) {
        lastUiSyncRef.current = ts;
        setActiveTracks(primaryTracks);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const alertTracksCount = activeTracks.filter((b) => b.severity === 'alert').length;
  const watchTracksCount = activeTracks.filter((b) => b.severity === 'watch').length;

  return (
    <section
      id="live-camera-feed-hub"
      aria-labelledby="live-camera-heading"
      data-testid="live-camera-feed-hub"
      data-source-mode={sourceMode}
      data-layout-mode={layoutMode}
      data-vision-mode={visionMode}
      data-active-camera={activeCameraId}
      data-track-count={activeTracks.length}
      data-alert-count={alertTracksCount}
      className="scroll-mt-24 [color-scheme:dark] bg-slate-950 text-slate-100 rounded-3xl border border-slate-800 p-5 sm:p-6 space-y-5"
    >
      {/* Hidden WebRTC video receiver fed into canvas renderer */}
      <video ref={videoRef} playsInline muted className="hidden" aria-hidden="true" />

      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <p className="text-xs font-mono text-slate-400">
            Active AI monitoring · {sourceMode === 'webrtc' ? 'WebRTC local camera' : 'Mock CCTV streams'}
            {webrtcResolution && sourceMode === 'webrtc' ? ` · ${webrtcResolution}` : ''}
            {` · Threshold ${aiState.model.threshold.toFixed(2)}`}
          </p>
          <h2
            id="live-camera-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-3"
          >
            <Video className="w-7 h-7 text-sky-400 shrink-0" />
            <span>Live Camera Security Feed</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
            Stream your local camera over WebRTC or monitor simulated CCTV scenes with real-time AI
            bounding boxes, restricted zone checks, and LaView Camera AI feedback training.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Source Toggle */}
          <div
            role="group"
            aria-label="Camera feed source"
            className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800"
          >
            <button
              type="button"
              data-testid="source-mock-btn"
              onClick={() => handleSelectSource('mock')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceMode === 'mock'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Mock Camera Feed
            </button>
            <button
              type="button"
              data-testid="source-webrtc-btn"
              onClick={() => handleSelectSource('webrtc')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceMode === 'webrtc'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Live WebRTC Camera
            </button>
          </div>

          <button
            type="button"
            onClick={handleCaptureSnapshot}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Snapshot</span>
          </button>

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('laview')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>LaView Console</span>
            </button>
          )}
        </div>
      </div>

      {/* WebRTC Error / Requesting State */}
      {sourceMode === 'webrtc' && webrtcStatus === 'requesting' && (
        <div
          role="status"
          className="rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-xs text-sky-200 flex items-center justify-between gap-3"
        >
          <span>Requesting WebRTC camera permission from your browser...</span>
          <button
            type="button"
            onClick={() => handleSelectSource('mock')}
            className="text-slate-300 hover:text-white underline whitespace-nowrap cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {sourceMode === 'webrtc' && webrtcStatus === 'error' && webrtcError && (
        <div
          role="alert"
          data-testid="webrtc-error-banner"
          className="rounded-xl bg-rose-950/60 border border-rose-700/70 px-4 py-3.5 text-xs text-rose-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <CameraOff className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <span>{webrtcError}</span>
          </div>
          <button
            type="button"
            onClick={() => handleSelectSource('mock')}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Return to Mock Feed
          </button>
        </div>
      )}

      {feedbackBanner && (
        <div
          role="status"
          className="rounded-xl bg-emerald-950/60 border border-emerald-700/60 px-4 py-2.5 text-xs text-emerald-200 font-medium"
        >
          {feedbackBanner}
        </div>
      )}

      {/* Main Split: Feed Viewport (8 cols) + Active Detection Log (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Viewer + Controls */}
        <div className="xl:col-span-8 space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Camera Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              {CAMERA_FEEDS.map((cam) => {
                const selected = cam.id === activeCameraId;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    data-testid={`select-${cam.id}`}
                    onClick={() => {
                      setActiveCameraId(cam.id);
                      if (layoutMode === 'grid') setLayoutMode('single');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected && layoutMode === 'single'
                        ? 'bg-sky-600 border-sky-500 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {cam.code}
                  </button>
                );
              })}
            </div>

            {/* View & Vision Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {sourceMode === 'mock' && (
                <div
                  role="group"
                  aria-label="Viewer layout"
                  className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800"
                >
                  <button
                    type="button"
                    data-testid="layout-single-btn"
                    onClick={() => setLayoutMode('single')}
                    aria-label="Single camera view"
                    className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      layoutMode === 'single' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Single</span>
                  </button>
                  <button
                    type="button"
                    data-testid="layout-grid-btn"
                    onClick={() => setLayoutMode('grid')}
                    aria-label="2 by 2 camera grid view"
                    className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      layoutMode === 'grid' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Grid2x2 className="w-3.5 h-3.5" />
                    <span>2×2 Grid</span>
                  </button>
                </div>
              )}

              <div
                role="group"
                aria-label="Camera vision mode"
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800"
              >
                {([
                  { id: 'color', label: 'Color' },
                  { id: 'ir', label: 'Night IR' },
                  { id: 'thermal', label: 'Thermal' },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`vision-${m.id}-btn`}
                    onClick={() => setVisionMode(m.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                      visionMode === m.id ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Primary Canvas or 2x2 Grid */}
          {layoutMode === 'single' ? (
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 aspect-video">
              <canvas
                ref={primaryCanvasRef}
                width={960}
                height={540}
                data-testid="primary-camera-canvas"
                aria-label={`Live camera feed showing ${activeCamera.name} with AI bounding boxes`}
                className="w-full h-full block"
              />
            </div>
          ) : (
            <div
              data-testid="camera-grid-2x2"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {CAMERA_FEEDS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => {
                    setActiveCameraId(cam.id);
                    setLayoutMode('single');
                  }}
                  aria-label={`Expand ${cam.name}`}
                  className={`relative rounded-xl overflow-hidden border bg-slate-900 aspect-video text-left cursor-pointer transition-colors ${
                    cam.id === activeCameraId
                      ? 'border-sky-500'
                      : 'border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <canvas
                    ref={(el) => {
                      gridCanvasRefs.current[cam.id] = el;
                    }}
                    width={480}
                    height={270}
                    className="w-full h-full block"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Overlay Controls & AI Threshold Slider */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="toggle-boxes-btn"
                aria-pressed={showBoxes}
                onClick={() => setShowBoxes((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  showBoxes
                    ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Bounding Boxes: {showBoxes ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                data-testid="toggle-zone-btn"
                aria-pressed={showZone}
                onClick={() => setShowZone((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                  showZone
                    ? 'bg-sky-950/60 border-sky-600/60 text-sky-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Zone ROI: {showZone ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                data-testid="toggle-pause-btn"
                onClick={() => setIsPaused((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>
            </div>

            <div className="flex items-center gap-3 min-w-[240px]">
              <label
                htmlFor="camera-ai-threshold"
                className="text-xs text-slate-300 whitespace-nowrap font-mono tabular-nums"
              >
                Alert threshold: {aiState.model.threshold.toFixed(2)}
              </label>
              <input
                id="camera-ai-threshold"
                data-testid="camera-threshold-slider"
                type="range"
                min={0.35}
                max={0.75}
                step={0.01}
                value={aiState.model.threshold}
                onChange={(e) => handleThresholdChange(parseFloat(e.target.value))}
                className="flex-1 accent-sky-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Flat Metric Row (unboxed, hairline divider) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800 tabular-nums">
            <div>
              <div className="text-xs text-slate-400">Active tracks</div>
              <div data-testid="metric-active-tracks" className="text-xl font-semibold text-white font-mono">
                {activeTracks.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Alert / Watch</div>
              <div className="text-xl font-semibold font-mono text-rose-300">
                {alertTracksCount} <span className="text-slate-500 font-normal">/</span>{' '}
                <span className="text-amber-300">{watchTracksCount}</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Model accuracy</div>
              <div className="text-xl font-semibold text-emerald-300 font-mono">
                {evalSummary.accuracyPct.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Evolution cycle</div>
              <div data-testid="metric-cycle-count" className="text-xl font-semibold text-sky-300 font-mono">
                #{aiState.cycleCount}{' '}
                <span className="text-xs text-slate-400 font-normal">
                  ({aiState.feedbackCount} {aiState.feedbackCount === 1 ? 'label' : 'labels'})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Active Bounding Box Detections & Feedback */}
        <aside className="xl:col-span-4 space-y-4 border-t xl:border-t-0 xl:border-l border-slate-800 pt-5 xl:pt-0 xl:pl-6">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              {alertTracksCount > 0 ? (
                <ShieldAlert className="w-4 h-4 text-rose-400" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              )}
              <span>Active Detections · {activeCamera.code}</span>
            </h3>
            <p className="text-xs text-slate-400">
              {activeCamera.location}. Mark tracks to retrain the shared Camera AI model.
            </p>
          </div>

          {activeTracks.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl px-4">
              {sourceMode === 'webrtc' && webrtcStatus === 'active'
                ? 'No significant motion regions detected right now. Move within the camera frame to trigger tracking boxes.'
                : 'No tracked targets currently in frame.'}
            </div>
          ) : (
            <ul className="divide-y divide-slate-800" data-testid="active-detections-list">
              {activeTracks.map((box) => {
                const userChoice = labeledIds[box.id];
                const severityLabel =
                  box.severity === 'alert'
                    ? 'Alert'
                    : box.severity === 'watch'
                    ? 'Watch'
                    : 'Nominal';
                const severityClass =
                  box.severity === 'alert'
                    ? 'text-rose-300'
                    : box.severity === 'watch'
                    ? 'text-amber-300'
                    : 'text-emerald-300';

                return (
                  <li key={box.id} className="py-3.5 first:pt-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-sm font-semibold text-white flex flex-wrap items-center gap-x-2">
                          <span>{box.label}</span>
                          <span className="text-xs font-mono text-slate-400">{box.trackId}</span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">{box.summary}</p>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <div className={`text-xs font-semibold ${severityClass}`}>
                          {severityLabel}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {(box.threatProb * 100).toFixed(0)}% risk
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 font-mono tabular-nums">
                      <span>
                        Conf {box.confidencePct}% · {box.inRestrictedZone ? 'In ROI' : 'Outer'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid={`live-threat-${box.trackId}`}
                          onClick={() => handleFeedback(box, 'threat')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-sans font-medium border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            userChoice === 'threat'
                              ? 'bg-rose-600 border-rose-500 text-white'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-rose-500/70'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          <span>Confirm Threat</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`live-fp-${box.trackId}`}
                          onClick={() => handleFeedback(box, 'false-alarm')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-sans font-medium border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            userChoice === 'false-alarm'
                              ? 'bg-emerald-600 border-emerald-500 text-white'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-emerald-500/70'
                          }`}
                        >
                          <ThumbsDown className="w-3 h-3" />
                          <span>False Alarm</span>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="pt-4 border-t border-slate-800 space-y-2 text-xs text-slate-400">
            <div className="font-semibold text-slate-200">Feed security posture</div>
            <p className="leading-relaxed">
              {aiState.enabledProtocolIds.length}/8 LaView security protocols enabled.{' '}
              {sourceMode === 'mock'
                ? 'Mock camera feeds render locally in your browser with simulated motion trajectories.'
                : 'WebRTC video stays strictly local on your device and is never uploaded.'}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
};
