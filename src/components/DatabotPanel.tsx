import {
  Activity,
  Battery,
  Bluetooth,
  BluetoothOff,
  ChevronDown,
  Crosshair,
  Hand,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import type { DatabotClientState } from '../databot/databotClient';
import {
  DATABOT_CHANNELS,
  DATABOT_FAMILY_LABELS,
  getChannelSpec,
  type DatabotChannelId,
  type DatabotSensorFamily,
} from '../databot/databotProtocol';
import {
  CRYPTID_DATABOT_PRESETS,
  CRYPTID_TARGET_MAP,
  type CryptidBehaviorTarget,
  type CryptidDatabotPreset,
  type SensorBinding,
} from '../databot/cryptidBindings';
import type { BindingRuntimeTelemetry } from '../databot/sensorMapper';

export interface DatabotPanelProps {
  clientState: DatabotClientState;
  bindings: ReadonlyArray<SensorBinding>;
  telemetry: Record<string, BindingRuntimeTelemetry>;
  paused: boolean;
  ledSyncEnabled: boolean;
  onConnectBluetooth: (showAllDevices?: boolean) => void;
  onReconnectBluetooth: () => void;
  onStartSimulator: () => void;
  onDisconnect: () => void;
  onTogglePaused: () => void;
  onCaptureRoomZero: () => void;
  onResetBindings: () => void;
  onUpdateBinding: (bindingId: string, patch: Partial<SensorBinding>) => void;
  onToggleLedSync: () => void;
  onPulseSimShake: () => void;
  onPulseSimBreath: () => void;
  onPulseSimAction: (
    action: 'hop' | 'duck' | 'spin' | 'recoil' | 'aurora' | 'uva' | 'rgb' | 'heat' | 'pet'
  ) => void;
  onApplyPreset: (presetId: CryptidDatabotPreset['id']) => void;
}

const FAMILIES: ReadonlyArray<DatabotSensorFamily> = ['motion', 'proximity', 'light', 'air'];
const ACCENT = '#d8e600';

function formatSensorValue(channelId: DatabotChannelId, val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '—';
  const spec = getChannelSpec(channelId);
  const formatted = val.toFixed(spec.decimals);
  return spec.unit
    ? `${formatted}${spec.unit === '°' || spec.unit === '%' ? '' : ' '}${spec.unit}`
    : formatted;
}

function formatTargetOutput(target: CryptidBehaviorTarget, val: number, triggered: boolean): string {
  if (target.kind === 'trigger') return triggered ? 'PULSE' : 'Ready';
  if (target.unit === 'x') return `${val.toFixed(2)}x`;
  if (target.kind === 'bipolar') {
    const sign = val > 0.01 ? '+' : '';
    return `${sign}${Math.round(val * 100)}%`;
  }
  if (target.max <= 1.05 && target.min >= 0) return `${Math.round(val * 100)}%`;
  return val.toFixed(2);
}

export function DatabotPanel({
  clientState,
  bindings,
  telemetry,
  paused,
  ledSyncEnabled,
  onConnectBluetooth,
  onReconnectBluetooth,
  onStartSimulator,
  onDisconnect,
  onTogglePaused,
  onCaptureRoomZero,
  onResetBindings,
  onUpdateBinding,
  onToggleLedSync,
  onPulseSimShake,
  onPulseSimBreath,
  onPulseSimAction,
  onApplyPreset,
}: DatabotPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [zeroedFlash, setZeroedFlash] = useState(false);

  const isConnected = clientState.status === 'connected';
  const isBusy = clientState.status === 'connecting' || clientState.status === 'reconfiguring';
  const isSim = clientState.mode === 'simulator' && isConnected;
  const isBle = clientState.mode === 'bluetooth';

  const handleRoomZeroClick = () => {
    onCaptureRoomZero();
    setZeroedFlash(true);
    window.setTimeout(() => setZeroedFlash(false), 1400);
  };

  return (
    <div id="databot-controls-panel" className="flex flex-col gap-3 text-xs">
      {/* Header & Live Status */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
              isConnected && !paused
                ? 'db-pulse'
                : isBusy
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-white/25'
            }`}
            style={
              isConnected && !paused
                ? { backgroundColor: ACCENT, boxShadow: `0 0 10px ${ACCENT}` }
                : undefined
            }
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="font-semibold text-[12px] text-[var(--text)] leading-tight truncate">
              {isConnected
                ? clientState.deviceName || 'DATABOT'
                : isBusy
                  ? clientState.status === 'reconfiguring'
                    ? 'Switching sensors…'
                    : 'Connecting DATABOT…'
                  : 'DATABOT Sensor Control'}
            </div>
            <div className="text-[10.5px] text-[var(--muted)] leading-tight mt-0.5 truncate">
              {isSim
                ? 'Virtual simulator · test all 10+ sensors'
                : isConnected
                  ? paused
                    ? 'Streaming paused · touch & mouse active'
                    : 'Live BLE sensor stream active'
                  : 'Power port toward body = Home Position (X/Y)'}
            </div>
          </div>
        </div>

        {isConnected && clientState.batteryPercent !== null && (
          <span
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/6 text-[10.5px] font-mono-nums text-[var(--muted)] shrink-0"
            title={`DATABOT battery: ${clientState.batteryPercent}%`}
          >
            <Battery className="w-3 h-3" aria-hidden="true" />
            {clientState.batteryPercent}%
          </span>
        )}
      </div>

      {/* Connection Controls */}
      {!isConnected ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                isBle && clientState.deviceName ? onReconnectBluetooth() : onConnectBluetooth(false)
              }
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer disabled:opacity-55"
              style={{ backgroundColor: ACCENT, color: '#0a1004' }}
            >
              <Bluetooth className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isBusy
                  ? 'Pairing…'
                  : isBle && clientState.deviceName
                    ? 'Reconnect'
                    : 'Connect DATABOT'}
              </span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={onStartSimulator}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[var(--glass-border)] bg-white/5 hover:bg-white/10 text-[var(--text)] font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-55"
              title="Preview all sensor reactions with virtual signals"
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Simulate</span>
            </button>
          </div>

          {!clientState.webBluetoothSupported ? (
            <p className="m-0 text-[10.5px] text-[var(--muted)] leading-snug">
              Web Bluetooth requires Chrome or Edge on desktop/Android. Click{' '}
              <strong className="text-[var(--text)]">Simulate</strong> to preview all sensors now.
            </p>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onConnectBluetooth(true)}
                className="text-[10.5px] text-[var(--muted)] hover:text-[var(--text)] underline underline-offset-2 cursor-pointer bg-transparent border-0 p-0"
              >
                My DATABOT isn’t listed (show all BLE)
              </button>
              {isBle && clientState.deviceName && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onConnectBluetooth(false)}
                  className="text-[10.5px] text-[var(--accent)] hover:opacity-85 underline underline-offset-2 cursor-pointer bg-transparent border-0 p-0"
                >
                  Fresh scan
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRoomZeroClick}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-[var(--glass-border)] bg-white/5 hover:bg-white/10 text-[var(--text)] font-medium transition-colors whitespace-nowrap cursor-pointer"
              title="Capture current room air, light, temperature, and resting tilt as zero"
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{zeroedFlash ? 'Room Zeroed ✓' : 'Zero to Room'}</span>
            </button>
            <button
              type="button"
              onClick={onTogglePaused}
              aria-pressed={paused}
              className={`inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                paused
                  ? 'border-amber-400/40 bg-amber-400/15 text-amber-200'
                  : 'border-[var(--glass-border)] bg-white/5 hover:bg-white/10 text-[var(--text)]'
              }`}
            >
              {paused ? (
                <>
                  <Play className="w-3 h-3" aria-hidden="true" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3 h-3" aria-hidden="true" />
                  <span>Pause</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onDisconnect}
              aria-label="Disconnect DATABOT"
              title="Disconnect DATABOT"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--glass-border)] bg-white/5 hover:bg-red-500/15 hover:border-red-400/40 text-[var(--muted)] hover:text-red-200 transition-colors shrink-0 cursor-pointer"
            >
              <BluetoothOff className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {isSim && (
            <div className="flex flex-col gap-1.5 p-1.5 rounded-lg bg-black/30 border border-white/8">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] px-1">
                  Sim Cue
                </span>
                <button
                  type="button"
                  onClick={onPulseSimShake}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1 px-2 rounded-md bg-white/7 hover:bg-white/14 text-[11px] text-[var(--text)] font-medium transition-colors cursor-pointer"
                >
                  <Zap className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                  <span>Shake</span>
                </button>
                <button
                  type="button"
                  onClick={onPulseSimBreath}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1 px-2 rounded-md bg-white/7 hover:bg-white/14 text-[11px] text-[var(--text)] font-medium transition-colors cursor-pointer"
                >
                  <Wind className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                  <span>Breath</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPulseSimAction('pet')}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1 px-2 rounded-md bg-white/7 hover:bg-white/14 text-[11px] text-[var(--text)] font-medium transition-colors cursor-pointer"
                >
                  <Hand className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                  <span>Pet</span>
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['hop', 'Hop'],
                    ['duck', 'Duck'],
                    ['spin', 'Spin'],
                    ['recoil', 'Recoil'],
                    ['aurora', 'Aurora'],
                    ['uva', 'UVa'],
                    ['rgb', 'RGB'],
                    ['heat', 'Sweat'],
                  ] as const
                ).map(([act, lbl]) => (
                  <button
                    key={act}
                    type="button"
                    onClick={() => onPulseSimAction(act)}
                    className="py-1 px-1.5 rounded-md bg-white/6 hover:bg-white/14 text-[10.5px] text-[var(--text)] font-medium transition-colors cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {clientState.errorMessage && (
        <div
          role="alert"
          className="px-2.5 py-2 rounded-lg bg-amber-500/12 border border-amber-400/30 text-[11px] text-amber-100 leading-snug"
        >
          {clientState.errorMessage}
        </div>
      )}

      {/* Lesson Preset Picker */}
      <div className="flex flex-col gap-2 pt-2 border-t border-[var(--glass-border)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text)]">
            <Sparkles className="w-3 h-3 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span>Sensor Presets</span>
          </div>
          <button
            type="button"
            onClick={onResetBindings}
            title="Restore default sensor links"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/8 transition-colors shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1">
          {CRYPTID_DATABOT_PRESETS.map((preset) => {
            const enabledSet = new Set(preset.enabledTargets);
            const active =
              bindings.length > 0 &&
              bindings.every((b) => b.enabled === enabledSet.has(b.targetId));
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={`px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer border ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-white/10 bg-white/4 text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/8'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sensor Patchbay */}
      <div className="flex flex-col divide-y divide-white/8 border-t border-[var(--glass-border)]">
        {bindings.map((binding) => {
          const target = CRYPTID_TARGET_MAP[binding.targetId];
          if (!target) return null;

          const runtime = telemetry[binding.id];
          const spec = getChannelSpec(binding.sensorId);
          const norm = runtime?.normalized ?? (target.kind === 'bipolar' ? 0.5 : 0);
          const mappedVal = runtime?.mappedValue ?? target.neutral;
          const triggered = Boolean(runtime?.triggered);
          const expanded = expandedId === binding.id;

          return (
            <div
              key={binding.id}
              className={`py-2.5 flex flex-col gap-2 transition-opacity ${
                binding.enabled ? '' : 'opacity-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={binding.enabled}
                    onChange={(e) => onUpdateBinding(binding.id, { enabled: e.target.checked })}
                    className="w-3.5 h-3.5 rounded accent-[var(--accent)] cursor-pointer shrink-0"
                  />
                  <span className="font-medium text-[11.5px] text-[var(--text)] truncate">
                    {target.label}
                  </span>
                </label>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`font-mono-nums text-[10.5px] px-1.5 py-0.5 rounded ${
                      triggered
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                        : 'bg-white/5 text-[var(--muted)]'
                    }`}
                  >
                    {isConnected && binding.enabled
                      ? formatTargetOutput(target, mappedVal, triggered)
                      : target.kind === 'trigger'
                        ? 'Cue'
                        : 'Idle'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : binding.id)}
                    aria-expanded={expanded}
                    aria-label={`Tune ${target.label} sensor response`}
                    className="inline-flex items-center justify-center w-5 h-5 rounded text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/8 transition-colors cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        expanded ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label={`Sensor for ${target.label}`}
                  value={binding.sensorId}
                  onChange={(e) => {
                    const nextId = e.target.value as DatabotChannelId;
                    const nextSpec = getChannelSpec(nextId);
                    onUpdateBinding(binding.id, {
                      sensorId: nextId,
                      useRoomZero:
                        nextSpec.id === 'co2' ||
                        nextSpec.id === 'humidity' ||
                        nextSpec.id === 'voc' ||
                        nextSpec.id === 'temp' ||
                        nextSpec.id === 'magnet' ||
                        nextSpec.id === 'altitude',
                    });
                  }}
                  className="db-select flex-1 min-w-0"
                >
                  {FAMILIES.map((fam) => (
                    <optgroup key={fam} label={DATABOT_FAMILY_LABELS[fam]}>
                      {DATABOT_CHANNELS.filter((c) => c.family === fam).map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>

                <span
                  className="font-mono-nums text-[10.5px] text-[var(--muted)] text-right min-w-[56px] shrink-0"
                  title={spec.hint}
                >
                  {isConnected && binding.enabled
                    ? formatSensorValue(binding.sensorId, runtime?.rawValue ?? null)
                    : spec.shortLabel}
                </span>
              </div>

              <div className="relative h-1 rounded-full bg-white/8 overflow-hidden" aria-hidden="true">
                {target.kind === 'bipolar' ? (
                  <>
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/25" />
                    <div
                      className="absolute top-0 bottom-0 rounded-full transition-[left,width] duration-75"
                      style={{
                        backgroundColor: ACCENT,
                        left: `${Math.min(50, norm * 100)}%`,
                        width: `${Math.abs(norm - 0.5) * 100}%`,
                        opacity: binding.enabled && isConnected ? 0.9 : 0.2,
                      }}
                    />
                  </>
                ) : (
                  <div
                    className="h-full rounded-full transition-[width] duration-75"
                    style={{
                      backgroundColor: ACCENT,
                      width: `${Math.max(0, Math.min(100, norm * 100))}%`,
                      opacity: binding.enabled && isConnected ? 0.9 : 0.2,
                    }}
                  />
                )}
              </div>

              {expanded && (
                <div className="pt-1.5 flex flex-col gap-2 text-[11px] text-[var(--muted)]">
                  <p className="m-0 leading-snug text-[10.5px]">
                    {target.description}. <span className="text-[var(--text)]/80">{spec.hint}.</span>
                  </p>
                  <label className="flex flex-col gap-1">
                    <span className="flex items-center justify-between">
                      <span>{target.kind === 'trigger' ? 'Sensitivity' : 'Influence'}</span>
                      <span className="font-mono-nums text-[var(--text)]">
                        {Math.round(binding.influence * 100)}%
                      </span>
                    </span>
                    <input
                      type="range"
                      min={0.1}
                      max={1.0}
                      step={0.05}
                      value={binding.influence}
                      onChange={(e) =>
                        onUpdateBinding(binding.id, { influence: Number.parseFloat(e.target.value) })
                      }
                      className="db-range"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="flex items-center justify-between">
                      <span>Smoothing</span>
                      <span className="font-mono-nums text-[var(--text)]">
                        {Math.round(binding.smoothing * 100)}%
                      </span>
                    </span>
                    <input
                      type="range"
                      min={0.05}
                      max={0.95}
                      step={0.05}
                      value={binding.smoothing}
                      onChange={(e) =>
                        onUpdateBinding(binding.id, { smoothing: Number.parseFloat(e.target.value) })
                      }
                      className="db-range"
                    />
                  </label>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={binding.invert}
                        onChange={(e) => onUpdateBinding(binding.id, { invert: e.target.checked })}
                        className="w-3.5 h-3.5 rounded accent-[var(--accent)] cursor-pointer"
                      />
                      <span>Invert</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={binding.useRoomZero}
                        onChange={(e) =>
                          onUpdateBinding(binding.id, { useRoomZero: e.target.checked })
                        }
                        className="w-3.5 h-3.5 rounded accent-[var(--accent)] cursor-pointer"
                      />
                      <span>Relative to Room Zero</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--glass-border)] text-[10.5px] text-[var(--muted)]">
        {isBle ? (
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={ledSyncEnabled}
              onChange={onToggleLedSync}
              className="w-3 h-3 rounded accent-[var(--accent)] cursor-pointer"
            />
            <span>Sync puck LED</span>
          </label>
        ) : (
          <span>Touch &amp; mouse always active</span>
        )}
        <span className="font-mono-nums opacity-75">
          {isConnected ? `${clientState.packetsReceived} pkts` : 'Esc to close'}
        </span>
      </div>
    </div>
  );
}
