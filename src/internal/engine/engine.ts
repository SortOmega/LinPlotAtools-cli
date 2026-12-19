import { diffFrames } from '../parser/frame-diff';
import { formatHex, parseHex } from '../parser/hex-decodes';
import { ProtocolError } from '../utils/errors/protocol-error';
import type { ReadResult, SetOptions, SetResult } from '../utils/types/protocol';
import { resolveHardwareProfile } from './profiles/registry';
import { TCPExchanger, type Exchanger } from './transport';

export class PlotterEngine {
  private readonly client: Exchanger;
  private readonly probeWaitMsOverride: number | undefined;

  constructor(client: Exchanger = new TCPExchanger(), probeWaitMs?: number) {
    this.client = client;
    this.probeWaitMsOverride = probeWaitMs;
  }

  async readInitial(
    board: string,
    head: string,
    connection: SetOptions['connection'],
  ): Promise<ReadResult> {
    const profile = resolveHardwareProfile(board, head);
    const responses: Uint8Array[] = [];
    for (let i = 0; i < profile.protocol.readCommands.length; i++) {
      const command = profile.protocol.readCommands[i];
      if (command === undefined) {
        throw new ProtocolError(`Missing read command at index ${i} for ${board}/${head}`);
      }

      const frame = parseHex(command);
      const resp = await this.client.exchange(connection, frame);
      responses.push(resp);
      const delay = this.probeWaitMsOverride ?? profile.protocol.probeDelayMs;
      if (i < profile.protocol.readCommands.length - 1 && delay > 0) {
        await Bun.sleep(delay);
      }
    }

    return {
      board   : profile.board.id,
      head    : profile.head.id,
      target  : `${connection.plotterIp}:${connection.plotterPort}`,
      summary : profile.protocol.summarizeResponses(responses),
    };
  }

  async applyConfig(options: SetOptions): Promise<SetResult> {
    const profile = resolveHardwareProfile(options.board, options.head);
    const baseHex = options.baseFrameHex || profile.protocol.baseSaveFrameHex;

    const baseFrame = parseHex(baseHex);
    const nextFrame = profile.protocol.buildSaveFrame(baseFrame, options.patch);

    const result: SetResult = {
      mode           : options.apply ? 'LIVE_SEND' : 'DRY_RUN',
      board          : profile.board.id,
      head           : profile.head.id,
      target         : `${options.connection.plotterIp}:${options.connection.plotterPort}`,
      decodedBefore  : profile.protocol.decodeSaveFrame(baseFrame),
      decodedAfter   : profile.protocol.decodeSaveFrame(nextFrame),
      byteChanges    : diffFrames(baseFrame, nextFrame),
      payloadHex     : formatHex(nextFrame, true),
      responseHex    : null,
      responseLength : 0,
    };

    if (options.apply) {
      const resp = await this.client.exchange(options.connection, nextFrame);
      result.responseLength = resp.length;
      result.responseHex = formatHex(resp, true);
    }

    return result;
  }
}
