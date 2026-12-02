import { summarizeResponses, buildSaveFrame, decodeSaveFrame, diffFrames } from '../parser/codec';
import { parseHex, formatHex } from '../parser/hex-decodes';
import { INITIAL_PROBE_HEXES, BASE_SAVE_FRAME_HEX } from '../utils/constants/byteframes';
import { DEFAULT_PLOTTER_HOST, DEFAULT_PLOTTER_PORT } from '../utils/constants/protocol';
import type { ReadResult, SetOptions, SetResult } from '../utils/types/protocol';
import { TCPExchanger, type Exchanger } from './transport';

export class PlotterEngine {
  private readonly client: Exchanger;
  private readonly probeWaitMs: number;

  constructor(client: Exchanger = new TCPExchanger(), probeWaitMs = 60) {
    this.client = client;
    this.probeWaitMs = probeWaitMs;
  }

  async readInitial(host = DEFAULT_PLOTTER_HOST, port = DEFAULT_PLOTTER_PORT): Promise<ReadResult> {
    const responses: Uint8Array[] = [];
    for (let i = 0; i < INITIAL_PROBE_HEXES.length; i++) {
      const frame = parseHex(INITIAL_PROBE_HEXES[i]!);
      const resp = await this.client.exchange(host, port, frame);
      responses.push(resp);
      if (i < INITIAL_PROBE_HEXES.length - 1 && this.probeWaitMs > 0) {
        await Bun.sleep(this.probeWaitMs);
      }
    }

    return {
      target: `${host}:${port}`,
      summary: summarizeResponses(responses),
    };
  }

  async applyConfig(options: SetOptions): Promise<SetResult> {
    const host = options.host || DEFAULT_PLOTTER_HOST;
    const port = options.port || DEFAULT_PLOTTER_PORT;
    const baseHex = options.baseFrameHex || BASE_SAVE_FRAME_HEX;

    const baseFrame = parseHex(baseHex);
    const nextFrame = buildSaveFrame(baseFrame, options.patch);

    const result: SetResult = {
      mode: options.apply ? 'LIVE_SEND' : 'DRY_RUN',
      target: `${host}:${port}`,
      decodedBefore: decodeSaveFrame(baseFrame),
      decodedAfter: decodeSaveFrame(nextFrame),
      byteChanges: diffFrames(baseFrame, nextFrame),
      payloadHex: formatHex(nextFrame, true),
      responseHex: null,
      responseLength: 0,
    };

    if (options.apply) {
      const resp = await this.client.exchange(host, port, nextFrame);
      result.responseLength = resp.length;
      result.responseHex = formatHex(resp, true);
    }

    return result;
  }
}
