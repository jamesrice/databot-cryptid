import { BookOpen, Compass, ExternalLink, Sliders, Sparkles, X } from 'lucide-react';
import { useState } from 'react';

type GuideCategory = 'all' | 'motion' | 'proximity' | 'light' | 'air';

interface SensorGuideItem {
  id: string;
  category: Exclude<GuideCategory, 'all'>;
  sensorName: string;
  hardwareTag: string;
  measures: string;
  tryThis: string;
  response: string;
  presetHint: string;
}

const CATEGORY_TABS: ReadonlyArray<{ id: GuideCategory; label: string }> = [
  { id: 'all', label: 'All 14 Experiments' },
  { id: 'motion', label: 'Motion & Axes' },
  { id: 'proximity', label: 'Proximity & Sound' },
  { id: 'light', label: 'Light & Optics' },
  { id: 'air', label: 'Air & Weather' },
];

const SENSOR_GUIDE_ITEMS: ReadonlyArray<SensorGuideItem> = [
  {
    id: 'roll-x',
    category: 'motion',
    sensorName: 'Accelerometer — X-Axis (Roll)',
    hardwareTag: 'accl · degrees (°)',
    measures: 'Gravity pull along the X-axis printed on the DATABOT case to detect left and right tilt.',
    tryThis: 'Hold DATABOT in Home Position (power port toward you) and slowly tilt left, then right.',
    response: 'The Cryptid leans his head left and right in sync with you and shifts his gaze to follow.',
    presetHint: 'Axes & Sky',
  },
  {
    id: 'pitch-y',
    category: 'motion',
    sensorName: 'Accelerometer — Y-Axis (Pitch)',
    hardwareTag: 'accl · degrees (°)',
    measures: 'Gravity pull along the Y-axis to measure whether the front edge is pitched up or down.',
    tryThis: 'From Home Position, lift the front edge toward the ceiling, then tip it down toward the desk.',
    response: 'He tilts his head up to look skyward or nods down toward the ground with matching eye tracking.',
    presetHint: 'Axes & Sky',
  },
  {
    id: 'gyro-spin',
    category: 'motion',
    sensorName: 'Gyroscope — Z-Axis Spin (360° Pirouette)',
    hardwareTag: 'gyro · cumulative °',
    measures: 'Angular rotation around the vertical Z-axis, tracking both direction (CW/CCW) and total angle turned.',
    tryThis: 'Spin DATABOT flat at least 180° (half a turn) clockwise or counter-clockwise. Keep spinning for non-stop twirls!',
    response: 'Launches a directional 360° ballet pirouette with flaring fur and swirling snow, landing cleanly facing you when you stop.',
    presetHint: 'Axes & Sky · Hop & Spin',
  },
  {
    id: 'shake-boop',
    category: 'motion',
    sensorName: 'Accelerometer — Shake Impulse (Playful Boop)',
    hardwareTag: 'accl · g-force (g)',
    measures: 'Sudden spikes in total acceleration away from 1.0 g (Earth’s normal resting gravity).',
    tryThis: 'Give DATABOT a brisk little shake or quick wrist flick back and forth.',
    response: 'Triggers a playful nose boop: he goes briefly cross-eyed, lets out a surprised huff, and shakes snow off his coat.',
    presetHint: 'Axes & Sky · Hop & Spin',
  },
  {
    id: 'tof-pet',
    category: 'proximity',
    sensorName: 'ToF Laser Distance (3D Fur Petting)',
    hardwareTag: 'Ldist · 4–55 cm',
    measures: 'Time-of-Flight infrared laser pulses bouncing off your hand to measure exact distance in centimeters.',
    tryThis: 'Hover your palm 10–45 cm above the top distance sensor. Tilt DATABOT X/Y while hovering to aim across his fur!',
    response: 'Visibly combs and parts his 3D fur coat in real time, calming him into half-lidded nurturing eyes, chin scritches, and soft purrs.',
    presetHint: 'Axes & Sky · All Sensors',
  },
  {
    id: 'sound-startle',
    category: 'proximity',
    sensorName: 'Sound Level Sensor (Acoustic Startle)',
    hardwareTag: 'noise · dB level',
    measures: 'Ambient sound pressure waves picked up by the onboard microphone.',
    tryThis: 'Set Recoil’s dropdown to Sound Level (or switch to the Voice tab) and give a sharp clap or quick shout.',
    response: 'A sudden noise startles him backward with wide eyes and contracted pupils before he relaxes again.',
    presetHint: 'Optional on Recoil',
  },
  {
    id: 'amb-light',
    category: 'light',
    sensorName: 'Ambient Light Sensor (Day ↔ Night Sky)',
    hardwareTag: 'ambLight · lux',
    measures: 'Visible light brightness hitting the top optical window on a logarithmic human-eye scale.',
    tryThis: 'Cover DATABOT with your cupped hand for total darkness, then move near a bright window or phone flashlight.',
    response: 'Shifts the entire alpine scene smoothly between starry midnight twilight and bright mountain midday.',
    presetHint: 'Axes & Sky · Weather & Heat',
  },
  {
    id: 'uva-glow',
    category: 'light',
    sensorName: 'UVa Ultraviolet Sensor (Neon Glow)',
    hardwareTag: 'UV · µW/cm²',
    measures: 'Invisible ultraviolet-A radiation (315–400 nm) found in sunlight and UV blacklight torches.',
    tryThis: 'Switch to UV & RGB (or All Sensors) and shine a UV flashlight or step into direct outdoor sunlight.',
    response: 'His entire fur coat fluoresces in electric neon green (#39ff14) like a glowing blacklight creature!',
    presetHint: 'UV & RGB · All Sensors',
  },
  {
    id: 'rgb-fur',
    category: 'light',
    sensorName: 'RGB Color Sensor (Live Fur Tint)',
    hardwareTag: 'rgbLight · R / G / B',
    measures: 'Separate red, green, and blue light intensities to identify the color of objects or screens nearby.',
    tryThis: 'Enable UV & RGB and hold a bright colored card, marker cap, or solid-color phone screen close to the optical window.',
    response: 'His entire 3D fur coat smoothly shifts color live to match the exact RGB hue you hold over DATABOT.',
    presetHint: 'UV & RGB · All Sensors',
  },
  {
    id: 'magnet-aurora',
    category: 'light',
    sensorName: 'Magnetometer (Aurora Borealis)',
    hardwareTag: 'magneto · microtesla (µT)',
    measures: 'Magnetic field strength around DATABOT in 3D (Earth’s normal field is ~35–65 µT).',
    tryThis: 'Tap Zero to Room, then slowly bring a fridge magnet, bar magnet, or phone speaker near DATABOT.',
    response: 'Shimmering emerald, teal, and violet Northern Lights unfurl across the alpine sky overhead!',
    presetHint: 'Axes & Sky · Weather & Heat',
  },
  {
    id: 'co2-recoil',
    category: 'air',
    sensorName: 'CO₂ Gas Sensor (Breath Recoil)',
    hardwareTag: 'co2 · ppm',
    measures: 'Equivalent carbon dioxide concentration in parts per million (room air is ~400–600 ppm; human breath is >1,500 ppm).',
    tryThis: 'Tap Zero to Room, then exhale one long, heavy breath directly toward DATABOT from about 15 cm away.',
    response: 'Startled wide-eyed recoil! His head pulls sharply back, pupils shrink, and he lets out a surprised gasp.',
    presetHint: 'Axes & Sky · Hop & Spin',
  },
  {
    id: 'hum-snow',
    category: 'air',
    sensorName: 'Humidity Sensor (Snowfall Blizzard)',
    hardwareTag: 'hum · % relative humidity',
    measures: 'Water vapor saturation in the surrounding air.',
    tryThis: 'Exhale warm, moist air gently across DATABOT or hold it just above a damp paper towel.',
    response: 'Gentle mountain flurries swell into a full swirling alpine blizzard with larger, faster-drifting snow.',
    presetHint: 'Axes & Sky · Weather & Heat',
  },
  {
    id: 'pressure-hop-duck',
    category: 'air',
    sensorName: 'Barometer — Air Pressure ΔP (Hop & Duck)',
    hardwareTag: 'pressure · hPa delta',
    measures: 'Tiny shifts in atmospheric pressure—even lifting DATABOT 1 meter drops pressure by ~0.12 hPa!',
    tryThis: 'Pick Hop & Spin (or All Sensors). Gently toss or lift DATABOT upward to drop pressure; swoop it downward to raise pressure.',
    response: 'Upward pressure drop makes him leap into a joyful Hop! Downward pressure rise makes him playfully Duck low.',
    presetHint: 'Hop & Spin · All Sensors',
  },
  {
    id: 'temp-sweat',
    category: 'air',
    sensorName: 'Temperature Sensor (Heavy Perspiration)',
    hardwareTag: 'Ptemp / Etemp1 · °C',
    measures: 'Air or probe temperature (automatically uses DATABOT’s onboard thermal sensor if the external probe isn’t plugged in).',
    tryThis: 'Pick Weather & Heat (or All Sensors), tap Zero to Room, and warm DATABOT between your hands or near a warm lamp.',
    response: 'Sunlight warms up and glossy 3D teardrop sweat beads form and roll down his brow and cheeks!',
    presetHint: 'Weather & Heat · All Sensors',
  },
];

export interface TestingGuideModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSensors?: () => void;
}

export function TestingGuideModal({ open, onClose, onOpenSensors }: TestingGuideModalProps) {
  const [category, setCategory] = useState<GuideCategory>('all');

  if (!open) return null;

  const visibleItems =
    category === 'all'
      ? SENSOR_GUIDE_ITEMS
      : SENSOR_GUIDE_ITEMS.filter((item) => item.category === category);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="testing-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/72 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="db-glass relative w-full max-w-6xl max-h-[90dvh] rounded-2xl flex flex-col overflow-hidden border border-white/15 shadow-2xl">
        {/* Sticky Top Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/12 bg-[#090e15]/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] shrink-0">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="testing-guide-title"
                className="m-0 text-sm sm:text-base font-bold text-[var(--text)] tracking-tight leading-tight truncate"
              >
                <span className="hidden sm:inline">DATABOT Cryptid — </span>Sensor Testing Guide
              </h2>
              <p className="m-0 text-[11px] sm:text-xs text-[var(--muted)] mt-0.5 truncate">
                STEM Lab Guide · Turn invisible physics into live 3D reactions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://github.com/jamesrice/databot-cryptid"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 text-xs font-medium text-[var(--text)] transition-colors"
            >
              <span>GitHub Repo</span>
              <ExternalLink className="w-3 h-3 text-[var(--muted)]" aria-hidden="true" />
            </a>
            {onOpenSensors && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSensors();
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
                style={{ backgroundColor: '#d8e600', color: '#0a1004' }}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Sensors</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Testing Guide"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5">
          {/* Quick-Start + Home Position Visual */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 rounded-xl bg-white/[0.035] border border-white/10 p-4">
            <div className="lg:col-span-7 flex flex-col justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Quick-Start &amp; Home Position</span>
                </div>
                <h3 className="m-0 mt-1 text-base sm:text-lg font-bold text-[var(--text)]">
                  Hold DATABOT flat with the power port pointing toward your body
                </h3>
                <p className="m-0 mt-1.5 text-xs sm:text-[13px] text-[var(--muted)] leading-relaxed">
                  That is <strong className="text-[var(--text)]">Home Position</strong>—matching the{' '}
                  <strong className="text-[var(--text)]">X / Y axes</strong> printed on the case. From
                  here, tilting left or right rolls the Cryptid’s head left or right, tilting the front
                  edge up or down pitches his head up or down, and spinning flat triggers a 360°
                  pirouette.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11.5px]">
                <div className="rounded-lg bg-black/30 border border-white/8 px-3 py-2">
                  <div className="font-semibold text-[var(--accent)]">1. Pair Once</div>
                  <div className="text-[var(--muted)] mt-0.5 leading-snug">
                    Open <strong className="text-[var(--text)]">Sensors → Connect DATABOT</strong> (or
                    click <strong className="text-[var(--text)]">Simulate</strong> with no hardware).
                  </div>
                </div>
                <div className="rounded-lg bg-black/30 border border-white/8 px-3 py-2">
                  <div className="font-semibold text-[var(--accent)]">2. Zero to Room</div>
                  <div className="text-[var(--muted)] mt-0.5 leading-snug">
                    Tap <strong className="text-[var(--text)]">Zero to Room</strong> so CO₂, humidity,
                    magnet, and temp match your classroom baseline.
                  </div>
                </div>
                <div className="rounded-lg bg-black/30 border border-white/8 px-3 py-2">
                  <div className="font-semibold text-[var(--accent)]">3. Switch Presets</div>
                  <div className="text-[var(--muted)] mt-0.5 leading-snug">
                    Jump between lesson presets or toggle any sensor live—Bluetooth stays connected!
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Top-Down Home Position Axis Diagram */}
            <div className="lg:col-span-5 flex items-center justify-center rounded-xl bg-[#070b11]/85 border border-white/10 p-3">
              <svg
                viewBox="0 0 320 190"
                className="w-full max-w-[310px] h-auto"
                role="img"
                aria-label="Top-down diagram of DATABOT Home Position showing power port pointing toward your body, X-axis left and right roll, Y-axis front up and down pitch, and Z-axis clockwise and counter-clockwise spin"
              >
                {/* Y-axis arrow (Up / Down Pitch) */}
                <line x1="160" y1="22" x2="160" y2="152" stroke="#7cc6f0" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
                <polygon points="160,14 155,24 165,24" fill="#7cc6f0" />
                <text x="160" y="11" textAnchor="middle" fill="#7cc6f0" fontSize="10" fontWeight="600">
                  +Y Front (Tilt Up / Down)
                </text>

                {/* X-axis arrow (Left / Right Roll) */}
                <line x1="56" y1="92" x2="264" y2="92" stroke="#d8e600" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.75" />
                <polygon points="272,92 262,87 262,97" fill="#d8e600" />
                <polygon points="48,92 58,87 58,97" fill="#d8e600" />
                <text x="38" y="88" textAnchor="end" fill="#d8e600" fontSize="10" fontWeight="600">
                  −X
                </text>
                <text x="38" y="100" textAnchor="end" fill="#9fb0c4" fontSize="9">
                  Left
                </text>
                <text x="282" y="88" textAnchor="start" fill="#d8e600" fontSize="10" fontWeight="600">
                  +X
                </text>
                <text x="282" y="100" textAnchor="start" fill="#9fb0c4" fontSize="9">
                  Right
                </text>

                {/* Z-axis curved spin arrow */}
                <path
                  d="M 105 46 A 64 64 0 0 1 215 46"
                  fill="none"
                  stroke="#eef4fa"
                  strokeWidth="1.5"
                  opacity="0.75"
                />
                <polygon points="219,49 211,46 216,40" fill="#eef4fa" opacity="0.85" />
                <polygon points="101,49 109,46 104,40" fill="#eef4fa" opacity="0.85" />
                <text x="230" y="42" fill="#eef4fa" fontSize="9.5" opacity="0.85">
                  Z Spin ≥180°
                </text>

                {/* DATABOT Puck Case */}
                <rect
                  x="116"
                  y="52"
                  width="88"
                  height="80"
                  rx="14"
                  fill="#121a24"
                  stroke="#d8e600"
                  strokeWidth="2.2"
                />
                <circle cx="160" cy="76" r="7" fill="#1e2a38" stroke="#7cc6f0" strokeWidth="1.5" />
                <text x="160" y="99" textAnchor="middle" fill="#eef4fa" fontSize="10.5" fontWeight="700" letterSpacing="1.5">
                  DATABOT
                </text>
                <text x="160" y="113" textAnchor="middle" fill="#9fb0c4" fontSize="8.5">
                  ToF + Optical Top
                </text>

                {/* Power Port pointing toward body */}
                <rect x="148" y="128" width="24" height="8" rx="2" fill="#7cc6f0" />
                <text x="160" y="153" textAnchor="middle" fill="#eef4fa" fontSize="10" fontWeight="600">
                  Power Port
                </text>
                <text x="160" y="167" textAnchor="middle" fill="#d8e600" fontSize="9.5" fontWeight="600">
                  ↓ Point Toward Your Body ↓
                </text>
              </svg>
            </div>
          </section>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter sensors by category">
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'bg-white/6 text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-[var(--muted)]">
              Showing {visibleItems.length} sensor {visibleItems.length === 1 ? 'experiment' : 'experiments'}
            </span>
          </div>

          {/* Full-Width Responsive Sensor Experiment Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {visibleItems.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-2.5 rounded-xl bg-white/[0.035] hover:bg-white/[0.055] border border-white/10 p-3.5 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="m-0 text-[13px] font-bold text-[var(--text)] leading-snug">
                      {item.sensorName}
                    </h4>
                    <span className="px-1.5 py-0.5 rounded bg-white/8 text-[10px] font-mono-nums text-[#7cc6f0] whitespace-nowrap shrink-0">
                      {item.hardwareTag}
                    </span>
                  </div>

                  <p className="m-0 text-[11.5px] text-[var(--muted)] leading-relaxed">
                    <strong className="text-[var(--text)]/90 font-semibold">What it measures:</strong>{' '}
                    {item.measures}
                  </p>

                  <div className="rounded-lg bg-black/30 border border-white/8 px-2.5 py-2 text-[11.5px] leading-relaxed">
                    <span className="font-semibold text-[var(--accent)]">Try this: </span>
                    <span className="text-[var(--text)]/95">{item.tryThis}</span>
                  </div>

                  <p className="m-0 text-[11.5px] text-[var(--text)]/90 leading-relaxed">
                    <strong className="text-[#7cc6f0] font-semibold">Cryptid response:</strong>{' '}
                    {item.response}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/8 flex items-center justify-between text-[10.5px] text-[var(--muted)]">
                  <span>Preset:</span>
                  <span className="font-medium text-[var(--text)]/85">{item.presetHint}</span>
                </div>
              </article>
            ))}
          </div>

          {/* Lab Tuning Cheat Sheet */}
          <section className="rounded-xl bg-white/[0.03] border border-white/10 p-4">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7cc6f0] mb-2.5">
              <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tuning Sliders &amp; Lab Tips</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-[var(--muted)] leading-relaxed">
              <div>
                <strong className="text-[var(--text)]">Sensitivity Slider:</strong> Controls how strong
                a sensor’s effect is—or how big a motion is needed to trigger an action. For{' '}
                <strong className="text-[var(--text)]">360° Pirouette</strong>, 100% triggers right at
                180° (half turn) while 10% requires ~285°.
              </div>
              <div>
                <strong className="text-[var(--text)]">Smoothing Slider:</strong> Filters out hand
                jitter using an exponential average. Keep smoothing{' '}
                <strong className="text-[var(--text)]">low (0–25%)</strong> for snappy triggers like Hop
                or Spin, and <strong className="text-[var(--text)]">high (60–90%)</strong> for dreamy
                sky, Aurora, and RGB color blends.
              </div>
              <div>
                <strong className="text-[var(--text)]">Mix &amp; Match Any Sensor:</strong> Every
                Cryptid behavior has a sensor dropdown—try wiring{' '}
                <strong className="text-[var(--text)]">Sound Level</strong> to Aurora Borealis, or{' '}
                <strong className="text-[var(--text)]">Ambient Light</strong> to Fur Petting to invent
                your own experiment!
              </div>
            </div>
          </section>

          {/* Open-Source Repo Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 pb-1 text-xs text-[var(--muted)]">
            <span>
              Want to inspect the sensor math, customize reactions, or build your own DATABOT experiment?
            </span>
            <a
              href="https://github.com/jamesrice/databot-cryptid"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:underline underline-offset-2"
            >
              <span>github.com/jamesrice/databot-cryptid</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
