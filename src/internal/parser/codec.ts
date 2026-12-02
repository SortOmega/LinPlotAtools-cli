import { ProtocolError } from '../utils/classes/protocol-error';
import { EXPECTED_ACK_HEX } from '../utils/constants/byteframes';
import { SAVE_FRAME_LEN, SAVE_OFFSETS } from '../utils/constants/protocol';
import { AlignPreset } from '../utils/types/config-alignment';
import {
  DirectionByte,
  VALID_DIRECTIONS,
  SoftByte,
  VALID_SOFTS,
  SpeedByte,
  VALID_SPEEDS,
} from '../utils/types/config-printsetup';
import type {
  DecodedSaveFrame,
  PatchOptions,
  ByteDiff,
  InitialPollSummary,
} from '../utils/types/protocol';
import { decodeDirection, decodeSoft, decodeSpeed } from './config-printsetup-decodes';
import { formatHex } from './hex-decodes';

export function decodeSaveFrame(frame: Uint8Array): DecodedSaveFrame {
  if (frame.length !== SAVE_FRAME_LEN) {
    throw new ProtocolError(
      `Invalid frame length: expected ${SAVE_FRAME_LEN} bytes, got ${frame.length}`,
    );
  }
  return {
    direction: decodeDirection(frame[SAVE_OFFSETS.direction]!),
    soft: decodeSoft(frame[SAVE_OFFSETS.soft]!),
    speed: decodeSpeed(frame[SAVE_OFFSETS.speed]!),
    alignLinkedValues: SAVE_OFFSETS.alignLinked.map((off) => frame[off]!),
    rawHex: formatHex(frame, false),
  };
}

export function buildSaveFrame(baseFrame: Uint8Array, patch: PatchOptions): Uint8Array {
  if (baseFrame.length !== SAVE_FRAME_LEN) {
    throw new ProtocolError(`Base frame must be ${SAVE_FRAME_LEN} bytes, got ${baseFrame.length}`);
  }
  const next = new Uint8Array(baseFrame);

  if (patch.direction !== undefined && patch.direction !== '') {
    if (patch.direction === 'One-way') {
      next[SAVE_OFFSETS.direction] = DirectionByte.OneWay;
    } else if (patch.direction === 'Bidi.') {
      next[SAVE_OFFSETS.direction] = DirectionByte.Bidi;
    } else {
      throw new ProtocolError(
        `Invalid value "${patch.direction}" for --dir (valid options: ${VALID_DIRECTIONS.join(', ')})`,
      );
    }
  }

  if (patch.soft !== undefined && patch.soft !== '') {
    if (patch.soft === 'Close') {
      next[SAVE_OFFSETS.soft] = SoftByte.Close;
    } else if (patch.soft === 'Open') {
      next[SAVE_OFFSETS.soft] = SoftByte.Open;
    } else if (patch.soft === 'Mid') {
      next[SAVE_OFFSETS.soft] = SoftByte.Mid;
    } else if (patch.soft === 'High') {
      next[SAVE_OFFSETS.soft] = SoftByte.High;
    } else {
      throw new ProtocolError(
        `Invalid value "${patch.soft}" for --soft (valid options: ${VALID_SOFTS.join(', ')})`,
      );
    }
  }

  if (patch.speed !== undefined && patch.speed !== '') {
    if (patch.speed === 'Speed1') {
      next[SAVE_OFFSETS.speed] = SpeedByte.Speed1;
    } else if (patch.speed === 'Speed2') {
      next[SAVE_OFFSETS.speed] = SpeedByte.Speed2;
    } else {
      throw new ProtocolError(
        `Invalid value "${patch.speed}" for --speed (valid options: ${VALID_SPEEDS.join(', ')})`,
      );
    }

    if (patch.alignValue === undefined) {
      const autoAlign = patch.speed === 'Speed2' ? AlignPreset.Speed2 : AlignPreset.Speed1;
      for (const off of SAVE_OFFSETS.alignLinked) {
        next[off] = autoAlign;
      }
    }
  }

  if (patch.alignValue !== undefined) {
    if (!Number.isInteger(patch.alignValue) || patch.alignValue < 0 || patch.alignValue > 255) {
      throw new ProtocolError(
        `Invalid value "${patch.alignValue}" for --align (valid range: integer 0..255)`,
      );
    }
    for (const off of SAVE_OFFSETS.alignLinked) {
      next[off] = patch.alignValue;
    }
  }

  return next;
}

export function diffFrames(before: Uint8Array, after: Uint8Array): ByteDiff[] {
  const len = Math.min(before.length, after.length);
  const changes: ByteDiff[] = [];
  for (let i = 0; i < len; i++) {
    if (before[i] !== after[i]) {
      changes.push({
        offset: i,
        hexOffset: `0x${i.toString(16).padStart(2, '0')}`,
        before: before[i]!,
        after: after[i]!,
      });
    }
  }
  return changes;
}

function hasARcMarker(buf: Uint8Array): boolean {
  for (let i = 0; i + 2 < buf.length; i++) {
    if (buf[i] === 0x41 && buf[i + 1] === 0x52 && buf[i + 2] === 0x63) {
      return true;
    }
  }
  return false;
}

export function summarizeResponses(responses: Uint8Array[]): InitialPollSummary {
  const summary: InitialPollSummary = {};
  for (const r of responses) {
    if (r.length === 765) {
      summary.stream1_765B = {
        length: r.length,
        hasARcMarker: hasARcMarker(r),
        dirByteAt7: decodeDirection(r[7]!),
        softByteAt72: decodeSoft(r[72]!),
        hexPreview: formatHex(r.slice(0, 32)),
      };
    } else if (r.length === 88) {
      summary.stream2_88B = {
        length: r.length,
        hasARcMarker: hasARcMarker(r),
        hexPreview: formatHex(r),
      };
    } else if (r.length === 418) {
      summary.stream3_418B = {
        length: r.length,
        hexPreview: formatHex(r.slice(0, 32)),
      };
    } else if (r.length === 16) {
      summary.stream4_16B = {
        length: r.length,
        isExpectedAck: formatHex(r, false) === EXPECTED_ACK_HEX,
        hexPreview: formatHex(r),
      };
    }
  }
  return summary;
}
