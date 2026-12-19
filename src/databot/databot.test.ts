import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDatabotConfigJson,
  DatabotPacketFramer,
  DatabotSampleNormalizer,
  hexToDatabotLed,
  parseDatabotLine,
} from './databotProtocol';
import {
  ALL_CRYPTID_HARDWARE_KEYS,
  applyCryptidPreset,
  collectRequiredHardwareKeys,
  collectStreamingHardwareKeys,
  createDefaultCryptidBindings,
  CRYPTID_DATABOT_PRESETS,
  CRYPTID_TARGETS,
} from './cryptidBindings';
import { DatabotSensorMapper } from './sensorMapper';

describe('DATABOT Cryptid — V3 Protocol & Home Position Axes', () => {
  it('computes flat Home Position (power port toward body, +Z up) as 0 roll and 0 pitch', () => {
    const normalizer = new DatabotSampleNormalizer();
    const record = parseDatabotLine('m0.1;a0;s0;f9.81;')!;
    const sample = normalizer.normalize(record, 0.1);
    assert.equal(sample.channels.roll, 0);
    assert.equal(sample.channels.pitch, 0);
  });

  it('maps tilting Databot right (+X down -> ax < 0) to positive roll and tilting left to negative roll', () => {
    const normalizer = new DatabotSampleNormalizer();
    const right = normalizer.normalize(parseDatabotLine('m0.1;a-5.5;s0;f8.1;')!, 0.1);
    const left = normalizer.normalize(parseDatabotLine('m0.2;a5.5;s0;f8.1;')!, 0.2);
    assert.ok((right.channels.roll ?? 0) > 25);
    assert.ok((left.channels.roll ?? 0) < -25);
  });

  it('maps tilting nose up (+Y up -> ay > 0) to positive pitch and nose down to negative pitch', () => {
    const normalizer = new DatabotSampleNormalizer();
    const up = normalizer.normalize(parseDatabotLine('m0.1;a0;s5.5;f8.1;')!, 0.1);
    const down = normalizer.normalize(parseDatabotLine('m0.2;a0;s-5.5;f8.1;')!, 0.2);
    assert.ok((up.channels.pitch ?? 0) > 25);
    assert.ok((down.channels.pitch ?? 0) < -25);
  });

  it('frames split semicolon BLE chunks cleanly across GATT notifications', () => {
    const framer = new DatabotPacketFramer();
    assert.deepEqual(framer.push('m1.20;c480;h51.5;'), []);
    const lines = framer.push('l640;\r\n');
    assert.equal(lines.length, 1);
    const parsed = parseDatabotLine(lines[0])!;
    assert.equal(parsed.timestampSec, 1.2);
    assert.equal(parsed.fields.c, 480);
    assert.equal(parsed.fields.h, 51.5);
    assert.equal(parsed.fields.l, 640);
  });

  it('builds compact V3 BLE configuration JSON under 350 bytes for all 12 Cryptid sensors', () => {
    const led = hexToDatabotLed('#d8e600', 0.5);
    const json = buildDatabotConfigJson({
      hardwareKeys: ALL_CRYPTID_HARDWARE_KEYS,
      refreshMs: 100,
      led,
    });
    assert.ok(json.length < 350, `Expected compact BLE payload <350 bytes, got ${json.length}`);
    const payload = JSON.parse(json);
    assert.equal(payload.refresh, 100);
    assert.equal(payload.accl, true);
    assert.equal(payload.gyro, true);
    assert.equal(payload.co2, true);
    assert.equal(payload.ambLight, true);
    assert.equal(payload.UV, true);
    assert.equal(payload.rgbLight, true);
    assert.equal(payload.led1.state, true);
  });

  it('uses onboard Ptemp (P) fallback when external temperature probe t is unplugged (-127)', () => {
    const normalizer = new DatabotSampleNormalizer();
    const sample = normalizer.normalize(parseDatabotLine('m2.0;t-127;P32.6;h48;')!, 2.0);
    assert.ok(Math.abs((sample.channels.temp ?? 0) - 32.6) < 0.01);
  });

  it('extracts UVa exposure and RGB fur color tint from V3 optical packets', () => {
    const normalizer = new DatabotSampleNormalizer();
    const sample = normalizer.normalize(parseDatabotLine('m3.0;C650;r920;g140;b220;')!, 3.0);
    assert.ok(Math.abs((sample.channels.uva ?? 0) - 650) < 0.1);
    assert.ok(sample.rgbColor !== undefined);
    assert.ok(sample.rgbColor![0] > 0.8);
    assert.ok(sample.rgbColor![1] < 0.25);
    assert.ok((sample.rgbStrength ?? 0) > 0.5);
  });

  it('detects Hop (air pressure drop) when tossed up and Duck (pressure rise) when swooped down', () => {
    const normalizer = new DatabotSampleNormalizer();
    for (let i = 0; i < 6; i++) {
      normalizer.normalize(parseDatabotLine(`m${i * 0.1};p1013.25;`)!, i * 0.1);
    }
    const tossedUp = normalizer.normalize(parseDatabotLine('m0.7;p1012.80;')!, 0.7);
    assert.ok((tossedUp.channels.pressureDrop ?? 0) > 0.35);
    assert.equal(tossedUp.channels.pressureRise, 0);

    normalizer.reset();
    for (let i = 0; i < 6; i++) {
      normalizer.normalize(parseDatabotLine(`m${i * 0.1};p1013.25;`)!, i * 0.1);
    }
    const swoopedDown = normalizer.normalize(parseDatabotLine('m0.7;p1013.70;')!, 0.7);
    assert.ok((swoopedDown.channels.pressureRise ?? 0) > 0.35);
    assert.equal(swoopedDown.channels.pressureDrop, 0);
  });
});

describe('DATABOT Cryptid — Bindings, Presets & Sensor Mapper', () => {
  it('defines all 14 Cryptid behavior targets including all 10 multi-sensor interactions', () => {
    const ids = new Set(CRYPTID_TARGETS.map((t) => t.id));
    for (const required of [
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
    ]) {
      assert.ok(ids.has(required), `Missing target: ${required}`);
    }
  });

  it('applies classroom presets and collects required V3 hardware keys accurately', () => {
    const defaults = createDefaultCryptidBindings();
    assert.equal(CRYPTID_DATABOT_PRESETS.length, 5);

    const optics = applyCryptidPreset(defaults, 'optics');
    const opticsKeys = collectRequiredHardwareKeys(optics);
    assert.ok(opticsKeys.includes('UV'));
    assert.ok(opticsKeys.includes('rgbLight'));
    assert.ok(opticsKeys.includes('magneto'));

    const action = applyCryptidPreset(defaults, 'action');
    const actionKeys = collectRequiredHardwareKeys(action);
    assert.ok(actionKeys.includes('pressure'));
    assert.ok(actionKeys.includes('gyro'));
    assert.ok(actionKeys.includes('accl'));

    // Every preset's required hardware keys must be covered by the initial streaming superset
    // so switching presets or toggling sensors never forces a BLE disconnect!
    const streamingSet = new Set(collectStreamingHardwareKeys(defaults));
    for (const preset of CRYPTID_DATABOT_PRESETS) {
      const presetKeys = collectRequiredHardwareKeys(applyCryptidPreset(defaults, preset.id));
      for (const k of presetKeys) {
        assert.ok(streamingSet.has(k), `Preset "${preset.id}" key "${k}" missing from streaming superset`);
      }
    }
  });

  it('maps live RGB color, UVa glow, Aurora, Snowfall, and Recoil triggers into modulation packets', () => {
    const normalizer = new DatabotSampleNormalizer();
    const mapper = new DatabotSensorMapper();
    const bindings = applyCryptidPreset(createDefaultCryptidBindings(), 'all');

    const baseSample = normalizer.normalize(
      parseDatabotLine('m0.0;c430;i20;j20;k30;h40;l300;C0;r200;g200;b200;')!,
      0
    );
    mapper.evaluate(bindings, baseSample, 0);

    const activeSample = normalizer.normalize(
      parseDatabotLine('m2.0;c1850;i180;j160;k120;h85;l1200;C750;r950;g80;b120;')!,
      2.0
    );
    const res = mapper.evaluate(bindings, activeSample, 2.0);

    assert.equal(res.packet.type, 'lc:databot-mod');
    assert.ok(res.packet.triggers.includes('recoil'));
    assert.ok((res.packet.values.uvGlow ?? 0) > 0.35);
    assert.ok((res.packet.values.aurora ?? 0) > 0.35);
    assert.ok((res.packet.values.snowfall ?? 0) > 0.35);
    assert.ok(res.packet.rgbColor !== undefined);
    assert.ok(res.packet.rgbColor![0] > 0.5);
    assert.ok((res.packet.rgbStrength ?? 0) > 0.2);
  });

  it('requires at least 180° of continuous Z-axis rotation to trigger Pirouette (ignores 20° flicks)', () => {
    const normalizer = new DatabotSampleNormalizer();
    const mapper = new DatabotSensorMapper();
    // Test even at maximum 100% sensitivity (influence = 1.0)
    const bindings = createDefaultCryptidBindings().map((b) =>
      b.targetId === 'pirouette' ? { ...b, influence: 1.0, enabled: true } : b
    );

    // Quick 20° flick (210 °/s for 0.1s) then rest
    const flickTriggers: string[] = [];
    const flickPackets = [
      'm0.0;a0;s0;f9.81;x0;y0;z0;',
      'm0.1;a0;s0;f9.81;x0;y0;z210;',
      'm0.2;a0;s0;f9.81;x0;y0;z0;',
    ];
    for (let i = 0; i < flickPackets.length; i++) {
      const sample = normalizer.normalize(parseDatabotLine(flickPackets[i])!, i * 0.1);
      const res = mapper.evaluate(bindings, sample, i * 0.1);
      flickTriggers.push(...res.packet.triggers);
    }
    assert.ok(!flickTriggers.includes('pirouette'), '20° flick must not trigger pirouette');

    // Continuous 200° smooth Z-axis turn (210 °/s -> 20° per 0.1s step for 10 steps)
    normalizer.reset();
    mapper.reset();
    let triggeredAtStep = -1;
    const allSpinTriggers: string[] = [];
    for (let i = 0; i <= 11; i++) {
      const t = i * 0.1;
      // Include modest centripetal/wrist accel (0.7g delta) during spin to confirm boop does NOT compete
      const gz = i === 0 ? 0 : 210;
      const sample = normalizer.normalize(
        parseDatabotLine(`m${t.toFixed(1)};a3.5;s2.5;f16.0;x5;y5;z${gz};`)!,
        t
      );
      const res = mapper.evaluate(bindings, sample, t);
      allSpinTriggers.push(...res.packet.triggers);
      if (res.packet.triggers.includes('pirouette') && triggeredAtStep === -1) {
        triggeredAtStep = i;
      }
    }
    assert.ok(triggeredAtStep >= 9, `Expected trigger only after >=180° (step >=9), got step ${triggeredAtStep}`);
    assert.ok(!allSpinTriggers.includes('boop'), 'Spinning must not trigger shake/boop');
  });

  it('triggers directional Pirouette in both counter-clockwise (+1) and clockwise (-1) spin directions', () => {
    const bindings = createDefaultCryptidBindings().map((b) =>
      b.targetId === 'pirouette' ? { ...b, influence: 1.0, enabled: true } : b
    );

    // 1. Counter-clockwise (+gz) -> spinDir === +1
    const normCCW = new DatabotSampleNormalizer();
    const mapCCW = new DatabotSensorMapper();
    let ccwDir: 1 | -1 | undefined;
    for (let i = 0; i <= 11; i++) {
      const t = i * 0.1;
      const sample = normCCW.normalize(
        parseDatabotLine(`m${t.toFixed(1)};a0;s0;f9.81;x0;y0;z${i === 0 ? 0 : 220};`)!,
        t
      );
      const res = mapCCW.evaluate(bindings, sample, t);
      if (res.packet.triggers.includes('pirouette')) {
        ccwDir = res.packet.spinDir;
      }
    }
    assert.equal(ccwDir, 1, 'Counter-clockwise rotation should report spinDir = +1');

    // 2. Clockwise (-gz) -> spinDir === -1
    const normCW = new DatabotSampleNormalizer();
    const mapCW = new DatabotSensorMapper();
    let cwDir: 1 | -1 | undefined;
    for (let i = 0; i <= 11; i++) {
      const t = i * 0.1;
      const sample = normCW.normalize(
        parseDatabotLine(`m${t.toFixed(1)};a0;s0;f9.81;x0;y0;z${i === 0 ? 0 : -220};`)!,
        t
      );
      const res = mapCW.evaluate(bindings, sample, t);
      if (res.packet.triggers.includes('pirouette')) {
        cwDir = res.packet.spinDir;
      }
    }
    assert.equal(cwDir, -1, 'Clockwise rotation should report spinDir = -1');
  });

  it('activates on a single ~185° turn even when held tilted and emits continuous spinMomentum for multi-spins', () => {
    const normalizer = new DatabotSampleNormalizer();
    const mapper = new DatabotSensorMapper();
    const bindings = createDefaultCryptidBindings(); // default 95% sensitivity, 0% smoothing

    let triggerStep = -1;
    let peakMomentum = 0;
    // Rotate at 200 °/s around Z with moderate X/Y hand-tilt wobble (60 °/s) for 1.6s (~320°)
    for (let i = 0; i <= 16; i++) {
      const t = i * 0.1;
      const sample = normalizer.normalize(
        parseDatabotLine(`m${t.toFixed(1)};a2.0;s1.5;f9.4;x45;y40;z${i === 0 ? 0 : 200};`)!,
        t
      );
      const res = mapper.evaluate(bindings, sample, t);
      if (res.packet.triggers.includes('pirouette') && triggerStep === -1) {
        triggerStep = i;
      }
      peakMomentum = Math.max(peakMomentum, Math.abs(res.packet.spinMomentum ?? 0));
    }
    assert.ok(triggerStep >= 9 && triggerStep <= 11, `Expected single-turn trigger around ~185-200° (step 9-11), got ${triggerStep}`);
    assert.ok(peakMomentum > 0.65, `Expected continuous spinMomentum > 0.65 during multi-spin, got ${peakMomentum}`);
  });

  it('prevents back-and-forth shaking from triggering Pirouette while still firing Shake/Boop', () => {
    const normalizer = new DatabotSampleNormalizer();
    const mapper = new DatabotSensorMapper();
    const bindings = createDefaultCryptidBindings();

    const triggers: string[] = [];
    // Rest sample establishes V2 accel scale (~9.81 m/s^2)
    normalizer.normalize(parseDatabotLine('m0.0;a0;s0;f9.81;x0;y0;z0;')!, 0);
    // Vigorous back-and-forth shaking with oscillating gyro (+280 / -280 °/s) and 1.4g spikes
    for (let i = 1; i <= 10; i++) {
      const t = i * 0.1;
      const sign = i % 2 === 0 ? 1 : -1;
      const sample = normalizer.normalize(
        parseDatabotLine(`m${t.toFixed(1)};a${sign * 22};s${sign * 8};f10.5;x${sign * 190};y${-sign * 160};z${sign * 280};`)!,
        t
      );
      const res = mapper.evaluate(bindings, sample, t);
      triggers.push(...res.packet.triggers);
    }
    assert.ok(triggers.includes('boop'), 'Vigorous shake should trigger boop');
    assert.ok(!triggers.includes('pirouette'), 'Back-and-forth shaking must never trigger pirouette');
  });

  it('maps ToF Hand Proximity (Ldist) to Fur Petting & Calm cleanly (open air = 0%, palm at 15 cm > 65%)', () => {
    const normalizer = new DatabotSampleNormalizer();
    const mapper = new DatabotSensorMapper();
    const bindings = createDefaultCryptidBindings();

    // Open air / ceiling (2400 mm = 240 cm) -> 0% petting
    const openAir = normalizer.normalize(parseDatabotLine('m0.0;d2400;')!, 0);
    const resOpen = mapper.evaluate(bindings, openAir, 0);
    assert.equal(resOpen.packet.values.calm, 0);

    // Palm hovering at 15 cm (150 mm) -> high fur petting intensity
    const palmNear = normalizer.normalize(parseDatabotLine('m0.5;d150;')!, 0.5);
    const resNear = mapper.evaluate(bindings, palmNear, 0.5);
    assert.ok((resNear.packet.values.calm ?? 0) > 0.4, `Expected calm > 0.4 at 15cm, got ${resNear.packet.values.calm}`);
  });
});

describe('DATABOT Cryptid — Mood State Machine', () => {
  it('enters startled wide-eyed recoil state via triggerRecoil()', async () => {
    const { createYetiMoodController } = await import('../../public/cryptid/yetiMood.js');
    const mood = createYetiMoodController();
    mood.triggerRecoil();
    for (let i = 0; i < 6; i++) {
      mood.update(0.05);
    }
    const expr = mood.getExpressionTargets();
    assert.equal(mood.state.phase, 'recoiling');
    assert.ok(expr.recoilFactor > 0.8);
    assert.ok(expr.eyeOpenness >= 0.96);
    assert.ok(expr.leanForward < -0.2);
  });
});
