import type { DatabotChannelId, DatabotHardwareKey } from './databotProtocol';
import { getChannelSpec } from './databotProtocol';

export type BehaviorTargetKind = 'continuous' | 'bipolar' | 'trigger';

export interface CryptidBehaviorTarget {
  id: string;
  label: string;
  description: string;
  kind: BehaviorTargetKind;
  min: number;
  max: number;
  neutral: number;
  unit?: string;
}

export interface SensorBinding {
  id: string;
  targetId: string;
  sensorId: DatabotChannelId;
  enabled: boolean;
  influence: number;
  smoothing: number;
  invert: boolean;
  useRoomZero: boolean;
}

export interface DatabotModulationPacket {
  type: 'lc:databot-mod';
  active: boolean;
  sceneId: 'yeti';
  values: Record<string, number>;
  normalized: Record<string, number>;
  triggers: string[];
  spinDir?: 1 | -1;
  /** Signed continuous spin momentum (-1..+1) while Databot keeps rotating */
  spinMomentum?: number;
  rgbColor?: [number, number, number];
  rgbStrength?: number;
}

export interface CryptidDatabotPreset {
  id: 'core' | 'action' | 'weather' | 'optics' | 'all';
  label: string;
  enabledTargets: ReadonlyArray<string>;
}

export const CRYPTID_TARGETS: ReadonlyArray<CryptidBehaviorTarget> = [
  { id: 'gazeX', label: 'Tilt Left ↔ Right (X)', description: 'Home position X-axis leans head & gaze left/right', kind: 'bipolar', min: -1.0, max: 1.0, neutral: 0.0 },
  { id: 'gazeY', label: 'Head Up ↔ Down (Y)', description: 'Home position Y-axis tilts head & gaze up/down', kind: 'bipolar', min: -1.0, max: 1.0, neutral: 0.0 },
  { id: 'recoil', label: 'Recoil Wide Eyes', description: 'Heavy CO₂ breath or loud sound startles him back', kind: 'trigger', min: 0, max: 1, neutral: 0 },
  { id: 'envLight', label: 'Day ↔ Night Sky', description: 'Ambient light brightens or darkens the environment', kind: 'continuous', min: 0.0, max: 1.0, neutral: 0.45 },
  { id: 'snowfall', label: 'Snowfall Blizzard', description: 'Humidity intensifies drifting alpine snowfall', kind: 'continuous', min: 0.0, max: 1.0, neutral: 0.2 },
  { id: 'hop', label: 'Hop Up (ΔP Drop)', description: 'Toss or lift Databot up (air pressure drops) to hop', kind: 'trigger', min: 0, max: 1, neutral: 0 },
  { id: 'duck', label: 'Duck Down (ΔP Rise)', description: 'Swoop Databot down (air pressure rises) to duck', kind: 'trigger', min: 0, max: 1, neutral: 0 },
  { id: 'sweat', label: 'Heavy Perspiration', description: 'Rising temperature warms light & makes him sweat', kind: 'continuous', min: 0.0, max: 1.0, neutral: 0.0 },
  { id: 'pirouette', label: '360° Pirouette', description: 'Rotate Databot ≥180° around Z-axis for a joyful full-body twirl', kind: 'trigger', min: 0, max: 1, neutral: 0 },
  { id: 'aurora', label: 'Aurora Borealis', description: 'Magnetic field unfurls polar northern lights', kind: 'continuous', min: 0.0, max: 1.0, neutral: 0.0 },
  { id: 'uvGlow', label: 'Neon Green UVa Glow', description: 'UVa light triggers fluorescent neon-green fur', kind: 'continuous', min: 0.0, max: 1.0, neutral: 0.0 },
  { id: 'furColor', label: 'RGB Fur Color', description: 'RGB light sensor tints his entire fur coat live', kind: 'continuous', min: 0.0, max: 1.0, neutral: 0.0 },
  { id: 'calm', label: 'Fur Petting & Calm', description: 'Hover hand over ToF distance sensor to comb & pet fur (tilt X/Y to aim)', kind: 'continuous', min: 0.0, max: 1.0, neutral: 0.0 },
  { id: 'boop', label: 'Playful Boop', description: 'Shake for a joyful nose boop & fur shake', kind: 'trigger', min: 0, max: 1, neutral: 0 },
];

export const CRYPTID_TARGET_MAP: Record<string, CryptidBehaviorTarget> = Object.fromEntries(
  CRYPTID_TARGETS.map((t) => [t.id, t])
);

const DEFAULT_CRYPTID_BINDINGS: ReadonlyArray<Omit<SensorBinding, 'id'>> = [
  { targetId: 'gazeX', sensorId: 'roll', enabled: true, influence: 0.9, smoothing: 0.62, invert: false, useRoomZero: false },
  { targetId: 'gazeY', sensorId: 'pitch', enabled: true, influence: 0.9, smoothing: 0.62, invert: false, useRoomZero: false },
  { targetId: 'recoil', sensorId: 'co2', enabled: true, influence: 0.8, smoothing: 0.35, invert: false, useRoomZero: true },
  { targetId: 'envLight', sensorId: 'light', enabled: true, influence: 0.85, smoothing: 0.72, invert: false, useRoomZero: false },
  { targetId: 'snowfall', sensorId: 'humidity', enabled: true, influence: 0.9, smoothing: 0.65, invert: false, useRoomZero: true },
  { targetId: 'pirouette', sensorId: 'spin', enabled: true, influence: 0.95, smoothing: 0.0, invert: false, useRoomZero: false },
  { targetId: 'aurora', sensorId: 'magnet', enabled: true, influence: 0.9, smoothing: 0.65, invert: false, useRoomZero: true },
  { targetId: 'hop', sensorId: 'pressureDrop', enabled: false, influence: 0.8, smoothing: 0.2, invert: false, useRoomZero: false },
  { targetId: 'duck', sensorId: 'pressureRise', enabled: false, influence: 0.8, smoothing: 0.2, invert: false, useRoomZero: false },
  { targetId: 'sweat', sensorId: 'temp', enabled: false, influence: 0.9, smoothing: 0.7, invert: false, useRoomZero: true },
  { targetId: 'uvGlow', sensorId: 'uva', enabled: false, influence: 0.95, smoothing: 0.55, invert: false, useRoomZero: false },
  { targetId: 'furColor', sensorId: 'rgbHue', enabled: false, influence: 0.95, smoothing: 0.6, invert: false, useRoomZero: false },
  { targetId: 'calm', sensorId: 'distance', enabled: true, influence: 0.9, smoothing: 0.45, invert: true, useRoomZero: false },
  { targetId: 'boop', sensorId: 'shake', enabled: true, influence: 0.65, smoothing: 0.22, invert: false, useRoomZero: false },
];

export const CRYPTID_DATABOT_PRESETS: ReadonlyArray<CryptidDatabotPreset> = [
  {
    id: 'core',
    label: 'Axes & Sky',
    enabledTargets: ['gazeX', 'gazeY', 'calm', 'recoil', 'envLight', 'snowfall', 'pirouette', 'aurora', 'boop'],
  },
  {
    id: 'action',
    label: 'Hop & Spin',
    enabledTargets: ['gazeX', 'gazeY', 'hop', 'duck', 'pirouette', 'recoil', 'boop'],
  },
  {
    id: 'weather',
    label: 'Weather & Heat',
    enabledTargets: ['envLight', 'snowfall', 'sweat', 'aurora', 'gazeX', 'gazeY'],
  },
  {
    id: 'optics',
    label: 'UV & RGB',
    enabledTargets: ['uvGlow', 'furColor', 'envLight', 'aurora', 'gazeX', 'gazeY'],
  },
  {
    id: 'all',
    label: 'All Sensors',
    enabledTargets: [
      'gazeX',
      'gazeY',
      'recoil',
      'envLight',
      'snowfall',
      'hop',
      'duck',
      'sweat',
      'pirouette',
      'aurora',
      'uvGlow',
      'furColor',
      'calm',
      'boop',
    ],
  },
];

export function createDefaultCryptidBindings(): SensorBinding[] {
  return DEFAULT_CRYPTID_BINDINGS.map((b, idx) => ({
    ...b,
    id: `cryptid-${b.targetId}-${idx}`,
  }));
}

export function applyCryptidPreset(
  currentBindings: ReadonlyArray<SensorBinding>,
  presetId: CryptidDatabotPreset['id']
): SensorBinding[] {
  const preset = CRYPTID_DATABOT_PRESETS.find((p) => p.id === presetId);
  if (!preset) return [...currentBindings];
  const enabledSet = new Set(preset.enabledTargets);
  return currentBindings.map((b) => ({
    ...b,
    enabled: enabledSet.has(b.targetId),
  }));
}

/**
 * Full set of onboard Databot V3 hardware keys used across all Cryptid presets.
 * Streaming all 12 from initial connect lets users toggle any preset or individual
 * sensor instantly in software without ever disconnecting the BLE link.
 */
export const ALL_CRYPTID_HARDWARE_KEYS: ReadonlyArray<DatabotHardwareKey> = [
  'accl',
  'gyro',
  'magneto',
  'co2',
  'hum',
  'ambLight',
  'pressure',
  'Ptemp',
  'UV',
  'rgbLight',
  'Ldist',
  'noise',
];

export function collectRequiredHardwareKeys(
  bindings: ReadonlyArray<SensorBinding>
): DatabotHardwareKey[] {
  const keys = new Set<DatabotHardwareKey>();
  for (const b of bindings) {
    if (!b.enabled) continue;
    keys.add(getChannelSpec(b.sensorId).hardwareKey);
  }
  if (keys.size === 0) {
    keys.add('accl');
  }
  return Array.from(keys).sort();
}

export function collectStreamingHardwareKeys(
  bindings: ReadonlyArray<SensorBinding>
): DatabotHardwareKey[] {
  const keys = new Set<DatabotHardwareKey>(ALL_CRYPTID_HARDWARE_KEYS);
  for (const b of bindings) {
    if (!b.enabled) continue;
    keys.add(getChannelSpec(b.sensorId).hardwareKey);
  }
  return Array.from(keys).sort();
}
