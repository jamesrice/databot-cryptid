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
  applyCryptidPreset,
  collectRequiredHardwareKeys,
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

  it('builds compact V3 BLE configuration JSON with UV/RGB aliases and brand LED color', () => {
    const led = hexToDatabotLed('#d8e600', 0.5);
    const payload = JSON.parse(
      buildDatabotConfigJson({
        hardwareKeys: ['accl', 'co2', 'ambLight', 'UV', 'rgbLight'],
        refreshMs: 80,
        led,
      })
    );
    assert.equal(payload.refresh, 80);
    assert.equal(payload.accl, true);
    assert.equal(payload.co2, true);
    assert.equal(payload.ambLight, true);
    assert.equal(payload.UV, true);
    assert.equal(payload.uv, true);
    assert.equal(payload.rgbLight, true);
    assert.equal(payload.rgb, true);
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
