import { describe, expect, test } from 'bun:test';
import { ProtocolError } from '../../../utils/errors/protocol-error';
import { BASE_SAVE_FRAME_HEX } from './byteframes';
import { SAVE_OFFSETS } from './protocol';
import { DirectionByte, SoftByte, SpeedByte } from './config-printsetup';
import { decodeSaveFrame, buildSaveFrame } from './codec';
import { parseHex } from '../../hex-decodes';

describe('codec', () => {
  test('decodes base 64-byte save frame', () => {
    const frame = parseHex(BASE_SAVE_FRAME_HEX);
    const decoded = decodeSaveFrame(frame);
    expect(decoded.direction).toBe('One-way');
    expect(decoded.soft).toBe('High');
    expect(decoded.speed).toBe('Speed1');
    expect(decoded.customizableValues).toEqual([0, 0, 0, 0, 0]);
  });

  test('patches direction, soft and speed without changing customizable bytes', () => {
    const base = parseHex(BASE_SAVE_FRAME_HEX);
    for (const off of SAVE_OFFSETS.customizable) {
      base[off] = 0x35;
    }
    const next = buildSaveFrame(base, {
      direction: 'Bidi.',
      soft: 'Mid',
      speed: 'Speed2',
    });
    expect(next[SAVE_OFFSETS.direction]).toBe(DirectionByte.Bidi);
    expect(next[SAVE_OFFSETS.soft]).toBe(SoftByte.Mid);
    expect(next[SAVE_OFFSETS.speed]).toBe(SpeedByte.Speed2);
    for (const off of SAVE_OFFSETS.customizable) {
      expect(next[off]).toBe(0x35);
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
  });

  test('rejects options that are not implemented by this protocol', () => {
    const base = parseHex(BASE_SAVE_FRAME_HEX);
    expect(() => buildSaveFrame(base, { passes: '4' })).toThrow(
      /Unsupported option "--passes" for SenYang XP600/,
    );
  });
});
