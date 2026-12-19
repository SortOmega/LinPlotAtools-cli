import { ProtocolError } from '../../../utils/errors/protocol-error';
import { EXPECTED_ACK_HEX } from './byteframes';
import { SAVE_FRAME_LEN, SAVE_OFFSETS } from './protocol';
import {
  DirectionByte,
  VALID_DIRECTIONS,
  SoftByte,
  VALID_SOFTS,
  SpeedByte,
  VALID_SPEEDS,
} from './config-printsetup';
import type {
  DecodedSaveFrame,
  PatchOptions,
} from '../../../utils/types/protocol';
import { decodeDirection, decodeSoft, decodeSpeed } from './config-printsetup-decodes';
import { formatHex } from '../../hex-decodes';

export function decodeSaveFrame(frame: Uint8Array): DecodedSaveFrame {
  if (frame.length !== SAVE_FRAME_LEN) {
    throw new ProtocolError(
      `Invalid frame length: expected ${SAVE_FRAME_LEN} bytes, got ${frame.length}`,
    );
  }
  return {
    direction           : decodeDirection(frame[SAVE_OFFSETS.direction]),
    soft                : decodeSoft(frame[SAVE_OFFSETS.soft]),
    speed               : decodeSpeed(frame[SAVE_OFFSETS.speed]),
    customizableValues  : SAVE_OFFSETS.customizable.map((off) => frame[off]),
    rawHex              : formatHex(frame, false),
  };
}

export function buildSaveFrame(baseFrame: Uint8Array, patch: PatchOptions): Uint8Array {
  if (baseFrame.length !== SAVE_FRAME_LEN) {
    throw new ProtocolError(`Base frame must be ${SAVE_FRAME_LEN} bytes, got ${baseFrame.length}`);
  }
  const supportedOptions = new Set(['direction', 'soft', 'speed']);
  const unsupportedOption = Object.keys(patch).find((key) => !supportedOptions.has(key));
  if (unsupportedOption) {
    throw new ProtocolError(`Unsupported option "--${unsupportedOption}" for SenYang XP600`);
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
  }

  return next;
}

function hasARcMarker(buf: Uint8Array): boolean {
  for (let i = 0; i + 2 < buf.length; i++) {
    if (buf[i] === 0x41 && buf[i + 1] === 0x52 && buf[i + 2] === 0x63) {
      return true;
    }
  }
  return false;
}

export function summarizeResponses(responses: Uint8Array[]): Record<string, unknown> {
  const summary: Record<string, unknown> = {};
  for (const r of responses) {
    if (r.length === 765) {
      summary.stream1_765B = {
        length       : r.length,
        hasARcMarker : hasARcMarker(r),
        dirByteAt7   : decodeDirection(r[7]),
        softByteAt72 : decodeSoft(r[72]),
        hexPreview   : formatHex(r.slice(0, 32)),
      };
    } else if (r.length === 88) {
      summary.stream2_88B = {
        length       : r.length,
        hasARcMarker : hasARcMarker(r),
        hexPreview   : formatHex(r),
      };
    } else if (r.length === 418) {
      summary.stream3_418B = {
        length     : r.length,
        hexPreview : formatHex(r.slice(0, 32)),
      };
    } else if (r.length === 16) {
      summary.stream4_16B = {
        length        : r.length,
        isExpectedAck : formatHex(r, false) === EXPECTED_ACK_HEX,
        hexPreview    : formatHex(r),
      };
    }
  }
  return summary;
}
