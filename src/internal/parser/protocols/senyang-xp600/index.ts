import { BASE_SAVE_FRAME_HEX, INITIAL_PROBE_HEXES } from './byteframes';
import { buildSaveFrame, decodeSaveFrame, summarizeResponses } from './codec';
import type { ProtocolDriver } from '../../../utils/types/protocol';

export const senyangXp600Protocol = {
  readCommands: INITIAL_PROBE_HEXES,
  probeDelayMs: 60,
  baseSaveFrameHex: BASE_SAVE_FRAME_HEX,
  summarizeResponses,
  decodeSaveFrame,
  buildSaveFrame,
} satisfies ProtocolDriver;
