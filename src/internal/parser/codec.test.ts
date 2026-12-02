import { describe, expect, test } from 'bun:test';
import { ProtocolError } from '../utils/classes/protocol-error';
import { BASE_SAVE_FRAME_HEX } from '../utils/constants/byteframes';
import { SAVE_OFFSETS } from '../utils/constants/protocol';
import { AlignPreset } from '../utils/types/config-alignment';
import { DirectionByte, SoftByte, SpeedByte } from '../utils/types/config-printsetup';
import { decodeSaveFrame, buildSaveFrame } from './codec';
import { parseHex } from './hex-decodes';

describe('codec', () => {
  test('decodes base 64-byte save frame', () => {
    const frame = parseHex(BASE_SAVE_FRAME_HEX);
    const decoded = decodeSaveFrame(frame);
    expect(decoded.direction).toBe('One-way');
    expect(decoded.soft).toBe('High');
    expect(decoded.speed).toBe('Speed1');
    expect(decoded.alignLinkedValues).toEqual([0, 0, 0, 0, 0]);
  });

  test('patches direction, soft, speed and auto-align', () => {
    const base = parseHex(BASE_SAVE_FRAME_HEX);
    const next = buildSaveFrame(base, {
      direction: 'Bidi.',
      soft: 'Mid',
      speed: 'Speed2',
    });
    expect(next[SAVE_OFFSETS.direction]).toBe(DirectionByte.Bidi);
    expect(next[SAVE_OFFSETS.soft]).toBe(SoftByte.Mid);
    expect(next[SAVE_OFFSETS.speed]).toBe(SpeedByte.Speed2);
    for (const off of SAVE_OFFSETS.alignLinked) {
      expect(next[off]).toBe(AlignPreset.Speed2);
    }
  });

  test('throws explicit flag error with valid options', () => {
    const base = parseHex(BASE_SAVE_FRAME_HEX);
    expect(() => buildSaveFrame(base, { direction: 'Diagonal' })).toThrow(ProtocolError);
    expect(() => buildSaveFrame(base, { direction: 'Diagonal' })).toThrow(
      /for --dir \(valid options: One-way, Bidi\.\)/,
    );
    expect(() => buildSaveFrame(base, { soft: 'Ultra' })).toThrow(
      /for --soft \(valid options: Close, Open, Mid, High\)/,
    );
    expect(() => buildSaveFrame(base, { speed: 'Turbo' })).toThrow(
      /for --speed \(valid options: Speed1, Speed2\)/,
    );
    expect(() => buildSaveFrame(base, { alignValue: 300 })).toThrow(
      /for --align \(valid range: integer 0\.\.255\)/,
    );
  });
});
