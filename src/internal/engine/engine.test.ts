import { describe, expect, test } from 'bun:test';
import { parseHex } from '../parser/hex-decodes';
import { PlotterEngine } from './engine';
import type { Exchanger } from './transport';
import { EXPECTED_ACK_HEX } from '../utils/constants/byteframes';
import { DirectionByte, SoftByte } from '../utils/types/config-printsetup';

class MockExchanger implements Exchanger {
  public sent: Uint8Array[] = [];
  constructor(private readonly responses: Uint8Array[]) {}

  async exchange(_host: string, _port: number, payload: Uint8Array): Promise<Uint8Array> {
    this.sent.push(new Uint8Array(payload));
    const idx = this.sent.length - 1;
    return this.responses[idx] ?? new Uint8Array(0);
  }
}

describe('PlotterEngine', () => {
  test('readInitial sends 3 probes and summarizes responses', async () => {
    const r765 = new Uint8Array(765);
    r765[7] = DirectionByte.Bidi;
    r765[72] = SoftByte.Mid;
    r765.set([0x41, 0x52, 0x63], 80);

    const mock = new MockExchanger([r765, new Uint8Array(88), new Uint8Array(418)]);
    const engine = new PlotterEngine(mock, 0);

    const res = await engine.readInitial('196.12.0.25', 4000);
    expect(mock.sent.length).toBe(3);
    expect(res.summary.stream1_765B?.dirByteAt7).toBe('Bidi.');
    expect(res.summary.stream1_765B?.softByteAt72).toBe('Mid');
  });

  test('applyConfig transmits 64B frame and captures 16B ACK in live mode', async () => {
    const ack = parseHex(EXPECTED_ACK_HEX);
    const mock = new MockExchanger([ack]);
    const engine = new PlotterEngine(mock, 0);

    const res = await engine.applyConfig({
      patch: { direction: 'Bidi.', speed: 'Speed2' },
      apply: true,
    });

    expect(res.mode).toBe('LIVE_SEND');
    expect(res.responseLength).toBe(16);
    expect(mock.sent[0]!.length).toBe(64);
  });
});
