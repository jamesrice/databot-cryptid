import { BookOpen, SlidersHorizontal, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createVoiceInput,
  type VoiceFrame,
  type VoiceInputController,
  type VoiceInputState,
} from './audio/voiceInput';
import { ControlsPanel, type ControlsInputTab } from './components/ControlsPanel';
import { TestingGuideModal } from './components/TestingGuideModal';
import {
  applyCryptidPreset,
  collectRequiredHardwareKeys,
  collectStreamingHardwareKeys,
  createDefaultCryptidBindings,
  type CryptidDatabotPreset,
  type SensorBinding,
} from './databot/cryptidBindings';
import {
  DatabotClient,
  isWebBluetoothSupported,
  type DatabotClientState,
} from './databot/databotClient';
import {
  DATABOT_BLUE_LED,
  hexToDatabotLed,
  type DatabotSample,
} from './databot/databotProtocol';
import {
  DatabotSensorMapper,
  type BindingRuntimeTelemetry,
} from './databot/sensorMapper';

type CryptidCoat = 'yeti' | 'bigfoot';

export function App() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [coat, setCoat] = useState<CryptidCoat>('yeti');
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ControlsInputTab>('databot');
  const [veilVisible, setVeilVisible] = useState(true);

  // Webcam state
  const [webcamEnabled, setWebcamEnabled] = useState(false);
  const [webcamLoading, setWebcamLoading] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);

  // Voice state
  const [voiceState, setVoiceState] = useState<VoiceInputState>({
    active: false,
    loading: false,
    error: null,
  });
  const [voiceFrame, setVoiceFrame] = useState<VoiceFrame>({
    active: false,
    level: 0,
    breath: 0,
    pitch: 0.5,
    puff: false,
  });
  const [voiceSensitivity, setVoiceSensitivity] = useState(0.65);

  // Databot state
  const [bindings, setBindings] = useState<SensorBinding[]>(() => createDefaultCryptidBindings());
  const [databotPaused, setDatabotPaused] = useState(false);
  const [databotLedSync, setDatabotLedSync] = useState(true);
  const [telemetry, setTelemetry] = useState<Record<string, BindingRuntimeTelemetry>>({});
  const [clientState, setClientState] = useState<DatabotClientState>({
    mode: 'off',
    status: 'disconnected',
    deviceName: null,
    batteryPercent: null,
    activeHardwareKeys: [],
    errorMessage: null,
    webBluetoothSupported: isWebBluetoothSupported(),
    packetsReceived: 0,
  });

  const bindingsRef = useRef(bindings);
  const controlsOpenRef = useRef(controlsOpen);
  const pausedRef = useRef(databotPaused);
  const ledSyncRef = useRef(databotLedSync);
  const databotClientRef = useRef<DatabotClient | null>(null);
  const mapperRef = useRef(new DatabotSensorMapper());
  const voiceRef = useRef<VoiceInputController | null>(null);
  const lastUiSyncRef = useRef(0);
  const lastVoiceUiSyncRef = useRef(0);

  useEffect(() => {
    bindingsRef.current = bindings;
  }, [bindings]);
  useEffect(() => {
    controlsOpenRef.current = controlsOpen;
  }, [controlsOpen]);
  useEffect(() => {
    pausedRef.current = databotPaused;
    if (databotPaused) {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'lc:databot-mod', active: false, sceneId: 'yeti', values: {}, normalized: {}, triggers: [] },
        window.location.origin
      );
    }
  }, [databotPaused]);
  useEffect(() => {
    ledSyncRef.current = databotLedSync;
  }, [databotLedSync]);

  const getActiveLed = useCallback(
    (syncEnabled: boolean) => (syncEnabled ? hexToDatabotLed('#d8e600', 0.5) : DATABOT_BLUE_LED),
    []
  );

  // Mount persistent Databot client
  useEffect(() => {
    const client = new DatabotClient({
      onStateChange: (next) => {
        setClientState(next);
        if (next.status !== 'connected') {
          iframeRef.current?.contentWindow?.postMessage(
            { type: 'lc:databot-mod', active: false, sceneId: 'yeti', values: {}, normalized: {}, triggers: [] },
            window.location.origin
          );
        }
      },
      onSample: (sample: DatabotSample) => {
        const nowMs = performance.now();
        const result = mapperRef.current.evaluate(bindingsRef.current, sample, nowMs / 1000);
        if (controlsOpenRef.current && nowMs - lastUiSyncRef.current >= 75) {
          lastUiSyncRef.current = nowMs;
          setTelemetry(result.telemetry);
        }
        if (pausedRef.current) return;
        iframeRef.current?.contentWindow?.postMessage(result.packet, window.location.origin);
      },
    });
    databotClientRef.current = client;
    return () => {
      client.dispose();
      databotClientRef.current = null;
    };
  }, []);

  // Keep hardware stream synced only if a user picks an extra sensor outside the initial superset
  useEffect(() => {
    const client = databotClientRef.current;
    if (!client) return;
    const st = client.getState();
    if (st.mode === 'off' || st.status !== 'connected') return;
    const keys = collectRequiredHardwareKeys(bindings);
    void client.reconfigureSensors(keys, getActiveLed(ledSyncRef.current));
  }, [bindings, getActiveLed]);

  // Mount Voice input controller
  useEffect(() => {
    const voice = createVoiceInput({
      onStateChange: (st) => {
        setVoiceState(st);
        if (!st.active) {
          setVoiceFrame({ active: false, level: 0, breath: 0, pitch: 0.5, puff: false });
        }
      },
      onFrame: (frame) => {
        const nowMs = performance.now();
        if (controlsOpenRef.current && nowMs - lastVoiceUiSyncRef.current >= 60) {
          lastVoiceUiSyncRef.current = nowMs;
          setVoiceFrame(frame);
        }
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'lc:voice-frame', ...frame },
          window.location.origin
        );
      },
    });
    voiceRef.current = voice;
    return () => {
      voice.dispose();
      voiceRef.current = null;
    };
  }, []);

  // Listen for iframe status bridges
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (ev.origin !== window.location.origin || !ev.data || typeof ev.data !== 'object') return;
      if (ev.data.type === 'lc:controls-state') {
        setOptionsOpen(Boolean(ev.data.open));
      } else if (ev.data.type === 'lc:webcam-status') {
        setWebcamLoading(Boolean(ev.data.loading));
        if (typeof ev.data.error === 'string' && ev.data.error) {
          setWebcamError(ev.data.error);
          if (!ev.data.active) setWebcamEnabled(false);
        } else if (ev.data.active) {
          setWebcamError(null);
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Esc closes open modals and drawers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (guideOpen) {
          setGuideOpen(false);
          return;
        }
        setControlsOpen(false);
        if (optionsOpen) {
          iframeRef.current?.contentWindow?.postMessage(
            { type: 'lc:toggle-controls' },
            window.location.origin
          );
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [guideOpen, optionsOpen]);

  const isWide = () => typeof window !== 'undefined' && window.innerWidth >= 1080;

  const handleSelectCoat = (next: CryptidCoat) => {
    setCoat(next);
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'lc:set-coat', coat: next },
      window.location.origin
    );
  };

  const handleToggleOptions = () => {
    if (!isWide()) setControlsOpen(false);
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'lc:toggle-controls' },
      window.location.origin
    );
  };

  const handleToggleControls = () => {
    setControlsOpen((prev) => {
      const next = !prev;
      if (next && !isWide() && optionsOpen) {
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'lc:toggle-controls' },
          window.location.origin
        );
      }
      return next;
    });
  };

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'lc:set-audio', enabled: next },
      window.location.origin
    );
  };

  const handleToggleWebcam = () => {
    const next = !webcamEnabled;
    setWebcamEnabled(next);
    setWebcamLoading(next);
    setWebcamError(null);
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'lc:set-webcam', enabled: next },
      window.location.origin
    );
    window.setTimeout(() => setWebcamLoading(false), 1800);
  };

  const handleToggleVoice = async () => {
    const voice = voiceRef.current;
    if (!voice) return;
    if (voice.active) voice.stop();
    else await voice.start();
  };

  const databotConnected = clientState.status === 'connected';
  const databotStreaming = databotConnected && !databotPaused;
  const activeInputs = (databotStreaming ? 1 : 0) + (webcamEnabled ? 1 : 0) + (voiceState.active ? 1 : 0);

  return (
    <main className="relative w-full h-full overflow-hidden select-none bg-[#0b1118]">
      <iframe
        ref={iframeRef}
        title="DATABOT Cryptid 3D Interactive Stage"
        src="/cryptid/index.html"
        onLoad={() => {
          window.setTimeout(() => setVeilVisible(false), 180);
        }}
        className="fixed inset-0 w-full h-full border-0 bg-[#0b1118]"
        allow="camera; microphone; autoplay"
      />

      {/* Top-Left Branded HUD: DATABOT Logo · Yeti/Bigfoot · Options · Audio */}
      <aside
        aria-label="DATABOT Cryptid navigation and options"
        className="fixed db-hud-top-left z-30 flex flex-col items-start gap-2 max-w-[calc(100vw-108px)] sm:max-w-[calc(100vw-164px)] pointer-events-none"
      >
        <div className="db-glass pointer-events-auto flex items-center gap-0.5 sm:gap-1 p-1 rounded-xl">
          <a
            href="https://databot.us.com"
            target="_blank"
            rel="noopener noreferrer"
            title="Visit databot.us.com"
            aria-label="DATABOT home"
            className="inline-flex items-center px-1 sm:px-2 py-0.5 rounded-lg hover:bg-white/6 transition-colors shrink-0"
          >
            <img
              src="/databot-logo-light.png"
              alt="DATABOT"
              className="h-4 sm:h-[22px] w-auto block"
              draggable={false}
            />
          </a>

          <div className="w-px h-4 bg-white/15 mx-0.5 shrink-0 hidden sm:block" aria-hidden="true" />

          {/* Direct Yeti / Bigfoot Switcher */}
          <div
            role="group"
            aria-label="Choose Cryptid coat"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-black/30"
          >
            <button
              type="button"
              onClick={() => handleSelectCoat('yeti')}
              aria-pressed={coat === 'yeti'}
              className={`px-1.5 sm:px-2 py-1 text-[11px] sm:text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                coat === 'yeti'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Yeti
            </button>
            <button
              type="button"
              onClick={() => handleSelectCoat('bigfoot')}
              aria-pressed={coat === 'bigfoot'}
              className={`px-1.5 sm:px-2 py-1 text-[11px] sm:text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                coat === 'bigfoot'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Bigfoot
            </button>
          </div>

          <div className="w-px h-4 bg-white/15 mx-0.5 shrink-0 hidden sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              if (optionsOpen) {
                iframeRef.current?.contentWindow?.postMessage(
                  { type: 'lc:toggle-controls' },
                  window.location.origin
                );
              }
              setGuideOpen(true);
            }}
            aria-haspopup="dialog"
            aria-expanded={guideOpen}
            aria-label="Open Student Testing Guide"
            title="Student Testing Guide"
            className={`inline-flex items-center justify-center gap-1.5 px-1.5 sm:px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              guideOpen
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/6'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          <button
            type="button"
            onClick={handleToggleOptions}
            aria-expanded={optionsOpen}
            aria-label="Cryptid actions and mood"
            title="Actions & Mood"
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              optionsOpen
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/6'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Actions</span>
          </button>

          <div className="w-px h-4 bg-white/15 mx-0.5 shrink-0 hidden sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={handleToggleAudio}
            aria-pressed={audioEnabled}
            aria-label={audioEnabled ? 'Mute sound' : 'Enable sound'}
            title={audioEnabled ? 'Sound: On' : 'Sound: Muted'}
            className={`inline-flex items-center justify-center w-7 h-7 rounded-lg transition-colors shrink-0 cursor-pointer ${
              audioEnabled
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/8'
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Top-Right Universal Sensor Controls Drawer */}
      <aside
        aria-label="DATABOT sensor controls"
        className="fixed db-hud-top-right z-30 flex flex-col items-end gap-2 max-w-[calc(100vw-24px)] pointer-events-none"
      >
        <div className="db-glass pointer-events-auto flex items-center gap-1 p-1 rounded-xl">
          <button
            type="button"
            onClick={handleToggleControls}
            aria-expanded={controlsOpen}
            aria-controls="databot-controls-drawer"
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              controlsOpen
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : activeInputs > 0
                  ? 'text-[var(--text)] hover:bg-white/8'
                  : 'text-[var(--text)] hover:bg-white/8'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span>Sensors</span>
            {activeInputs > 0 && (
              <span
                className="w-1.5 h-1.5 rounded-full db-pulse bg-[var(--accent)]"
                aria-hidden="true"
              />
            )}
          </button>
        </div>

        {controlsOpen && (
          <ControlsPanel
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            databotActive={databotStreaming}
            databotProps={{
              clientState,
              bindings,
              telemetry,
              paused: databotPaused,
              ledSyncEnabled: databotLedSync,
              onConnectBluetooth: (showAll = false) => {
                setDatabotPaused(false);
                void databotClientRef.current?.connectBluetooth(
                  collectStreamingHardwareKeys(bindingsRef.current),
                  { showAllDevices: showAll, led: getActiveLed(ledSyncRef.current) }
                );
              },
              onReconnectBluetooth: () => {
                setDatabotPaused(false);
                void databotClientRef.current?.reconnectBluetooth(
                  collectStreamingHardwareKeys(bindingsRef.current),
                  getActiveLed(ledSyncRef.current)
                );
              },
              onStartSimulator: () => {
                setDatabotPaused(false);
                databotClientRef.current?.startSimulator(
                  collectRequiredHardwareKeys(bindingsRef.current)
                );
              },
              onDisconnect: () => {
                databotClientRef.current?.disconnect();
                mapperRef.current.reset();
                setTelemetry({});
              },
              onTogglePaused: () => setDatabotPaused((p) => !p),
              onCaptureRoomZero: () => mapperRef.current.captureRoomZero(),
              onResetBindings: () => setBindings(createDefaultCryptidBindings()),
              onUpdateBinding: (bindingId, patch) =>
                setBindings((prev) =>
                  prev.map((b) => (b.id === bindingId ? { ...b, ...patch } : b))
                ),
              onToggleLedSync: () => setDatabotLedSync((v) => !v),
              onPulseSimShake: () => databotClientRef.current?.pulseSimulatorShake(),
              onPulseSimBreath: () => databotClientRef.current?.pulseSimulatorBreath(),
              onPulseSimAction: (action) => databotClientRef.current?.pulseSimulatorAction(action),
              onApplyPreset: (presetId: CryptidDatabotPreset['id']) =>
                setBindings((prev) => applyCryptidPreset(prev, presetId)),
            }}
            webcamEnabled={webcamEnabled}
            webcamLoading={webcamLoading}
            webcamError={webcamError}
            onToggleWebcam={handleToggleWebcam}
            voiceState={voiceState}
            voiceFrame={voiceFrame}
            voiceSensitivity={voiceSensitivity}
            onVoiceSensitivityChange={(v) => {
              setVoiceSensitivity(v);
              voiceRef.current?.setSensitivity(v);
            }}
            onToggleVoice={() => void handleToggleVoice()}
          />
        )}
      </aside>

      {/* Full-Width Student Sensor Testing Guide Modal */}
      <TestingGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onOpenSensors={() => {
          setActiveTab('databot');
          setControlsOpen(true);
        }}
      />

      {/* Entrance veil & BLE 2s settle breath */}
      <div
        aria-hidden="true"
        className={`db-scene-veil ${veilVisible ? 'opacity-100' : 'opacity-0'}`}
      />
      {(clientState.status === 'connecting' || clientState.status === 'reconfiguring') && (
        <div aria-hidden="true" className="db-settle-veil" />
      )}
    </main>
  );
}

export default App;
