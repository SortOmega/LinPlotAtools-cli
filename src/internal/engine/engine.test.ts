import { describe, expect, test } from 'bun:test';
import { parseHex } from '../parser/hex-decodes';
import { PlotterEngine } from './engine';
import type { Exchanger } from './transport';
import { EXPECTED_ACK_HEX } from '../parser/protocols/senyang-xp600/byteframes';
import type { ConnectionSettings } from '../utils/types/protocol';

class MockExchanger implements Exchanger {
  public sent: Uint8Array[] = [];
  constructor(private readonly responses: Uint8Array[]) {}

  async exchange(_connection: ConnectionSettings, payload: Uint8Array): Promise<Uint8Array> {
    this.sent.push(new Uint8Array(payload));
    const idx = this.sent.length - 1;
    return this.responses[idx] ?? new Uint8Array(0);
  }
}

const connection: ConnectionSettings = {
  plotterIp   : '196.12.0.25',
  plotterPort : 4000,
  clientPort  : 0,
};

describe('PlotterEngine', () => {
  test('readInitial sends 3 probes and summarizes responses', async () => {
    const r765 = new Uint8Array(765);
    r765[7] = 0x0b;
    r765[72] = 0x09;
    r765.set([0x41, 0x52, 0x63], 80);

    const mock = new MockExchanger([r765, new Uint8Array(88), new Uint8Array(418)]);
    const engine = new PlotterEngine(mock, 0);

    const res = await engine.readInitial('senyang', 'xp600', connection);
    expect(mock.sent.length).toBe(3);
    expect(res.board).toBe('senyang');
    expect(res.head).toBe('xp600');
    expect(res.summary).toMatchObject({
      stream1_765B: {
        dirByteAt7   : 'Bidi.',
        softByteAt72 : 'Mid',
      },
    });
  });

  test('applyConfig transmits 64B frame and captures 16B ACK in live mode', async () => {
    const ack = parseHex(EXPECTED_ACK_HEX);
    const mock = new MockExchanger([ack]);
    const engine = new PlotterEngine(mock, 0);

    const res = await engine.applyConfig({
      board     : 'senyang',
      head      : 'xp600',
      connection,
      patch     : { direction: 'Bidi.', speed: 'Speed2' },
      apply     : true,
    });

    expect(res.mode).toBe('LIVE_SEND');
    expect(res.responseLength).toBe(16);
    expect(mock.sent[0]!.length).toBe(64);
  });

  test('rejects unsupported hardware pairs before sending a command', async () => {
    const mock = new MockExchanger([]);
    const engine = new PlotterEngine(mock, 0);

    await expect(engine.readInitial('senyang', 'i3200', connection)).rejects.toThrow(
      /Unsupported board\/head combination/,
    );
    expect(mock.sent).toHaveLength(0);
  });
});
