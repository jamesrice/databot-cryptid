import { Hand, Mic, Radio, Video, VideoOff } from 'lucide-react';
import type { VoiceFrame, VoiceInputState } from '../audio/voiceInput';
import { DatabotPanel, type DatabotPanelProps } from './DatabotPanel';

export type ControlsInputTab = 'databot' | 'webcam' | 'voice';

export interface ControlsPanelProps {
  activeTab: ControlsInputTab;
  onSelectTab: (tab: ControlsInputTab) => void;
  databotProps: DatabotPanelProps;
  databotActive: boolean;
  webcamEnabled: boolean;
  webcamLoading: boolean;
  webcamError: string | null;
  onToggleWebcam: () => void;
  voiceState: VoiceInputState;
  voiceFrame: VoiceFrame;
  voiceSensitivity: number;
  onVoiceSensitivityChange: (value: number) => void;
  onToggleVoice: () => void;
}

const ACCENT = '#d8e600';

export function ControlsPanel({
  activeTab,
  onSelectTab,
  databotProps,
  databotActive,
  webcamEnabled,
  webcamLoading,
  webcamError,
  onToggleWebcam,
  voiceState,
  voiceFrame,
  voiceSensitivity,
  onVoiceSensitivityChange,
  onToggleVoice,
}: ControlsPanelProps) {
  const tabs: ReadonlyArray<{
    id: ControlsInputTab;
    label: string;
    active: boolean;
    icon: typeof Radio;
  }> = [
    { id: 'databot', label: 'DATABOT', active: databotActive, icon: Radio },
    { id: 'webcam', label: 'Webcam', active: webcamEnabled, icon: Hand },
    { id: 'voice', label: 'Voice', active: voiceState.active, icon: Mic },
  ];

  return (
    <section
      id="databot-controls-drawer"
      aria-label="Sensor and input controls"
      className="db-glass db-drawer-max-h pointer-events-auto w-[min(356px,calc(100vw-24px))] rounded-xl flex flex-col text-xs overflow-hidden"
    >
      <div
        role="tablist"
        aria-label="Input sources"
        className="grid grid-cols-3 gap-1 p-1.5 border-b border-[var(--glass-border)] bg-black/25 shrink-0"
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const selected = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onSelectTab(t.id)}
              className={`relative inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11.5px] font-medium transition-colors cursor-pointer ${
                selected
                  ? 'bg-white/12 text-[var(--text)] font-semibold'
                  : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/5'
              }`}
            >
              <Icon
                className="w-3.5 h-3.5 shrink-0"
                style={selected || t.active ? { color: ACCENT } : undefined}
                aria-hidden="true"
              />
              <span>{t.label}</span>
              {t.active && (
                <span
                  className="w-1.5 h-1.5 rounded-full db-pulse shrink-0"
                  style={{ backgroundColor: ACCENT }}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="p-3.5 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0 flex flex-col gap-3">
        {activeTab === 'databot' ? (
          <DatabotPanel {...databotProps} />
        ) : activeTab === 'webcam' ? (
          <div className="flex flex-col gap-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="m-0 text-[13px] font-semibold text-[var(--text)]">
                  Webcam Hand Tracking
                </h2>
                <p className="m-0 mt-1 text-[11px] text-[var(--muted)] leading-relaxed">
                  Pet the Cryptid in mid-air to calm him, guide his gaze, or pinch near his nose to boop.
                </p>
              </div>
              <button
                type="button"
                disabled={webcamLoading}
                onClick={onToggleWebcam}
                aria-pressed={webcamEnabled}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55"
                style={
                  webcamEnabled
                    ? { backgroundColor: ACCENT, color: '#0a1004' }
                    : { backgroundColor: 'rgba(255,255,255,0.08)', color: 'var(--text)' }
                }
              >
                {webcamEnabled ? (
                  <>
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>On</span>
                  </>
                ) : (
                  <>
                    <VideoOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{webcamLoading ? 'Starting…' : 'Enable'}</span>
                  </>
                )}
              </button>
            </div>
            {webcamError && (
              <div
                role="alert"
                className="px-2.5 py-2 rounded-lg bg-amber-500/12 border border-amber-400/30 text-[11px] text-amber-100 leading-snug"
              >
                {webcamError}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="m-0 text-[13px] font-semibold text-[var(--text)]">
                  Voice &amp; Breath Input
                </h2>
                <p className="m-0 mt-1 text-[11px] text-[var(--muted)] leading-relaxed">
                  Hum softly to calm the Cryptid, or blow a sharp puff to trigger a wide-eyed recoil.
                </p>
              </div>
              <button
                type="button"
                disabled={voiceState.loading}
                onClick={onToggleVoice}
                aria-pressed={voiceState.active}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55"
                style={
                  voiceState.active
                    ? { backgroundColor: ACCENT, color: '#0a1004' }
                    : { backgroundColor: 'rgba(255,255,255,0.08)', color: 'var(--text)' }
                }
              >
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {voiceState.loading ? 'Starting…' : voiceState.active ? 'On' : 'Enable'}
                </span>
              </button>
            </div>

            {voiceState.error && (
              <div
                role="alert"
                className="px-2.5 py-2 rounded-lg bg-amber-500/12 border border-amber-400/30 text-[11px] text-amber-100 leading-snug"
              >
                {voiceState.error}
              </div>
            )}

            <div className="pt-3 border-t border-[var(--glass-border)] flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[var(--muted)]">Live Level</span>
                <span className="font-mono-nums text-[var(--text)]">
                  {voiceState.active ? `${Math.round(voiceFrame.level * 100)}%` : 'Off'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/8 overflow-hidden" aria-hidden="true">
                <div
                  className="h-full rounded-full transition-[width] duration-75"
                  style={{
                    backgroundColor: ACCENT,
                    width: `${voiceState.active ? Math.round(voiceFrame.level * 100) : 0}%`,
                  }}
                />
              </div>

              <label className="flex flex-col gap-1 pt-1">
                <span className="flex items-center justify-between text-[11px] text-[var(--muted)]">
                  <span>Mic Sensitivity</span>
                  <span className="font-mono-nums text-[var(--text)]">
                    {Math.round(voiceSensitivity * 100)}%
                  </span>
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={1.0}
                  step={0.05}
                  value={voiceSensitivity}
                  onChange={(e) => onVoiceSensitivityChange(Number.parseFloat(e.target.value))}
                  className="db-range"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
