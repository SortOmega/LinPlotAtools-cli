import { createServer } from 'node:net';
import { describe, expect, test } from 'bun:test';
import { TCPExchanger } from './transport';

describe('TCPExchanger', () => {
  test('binds the configured local address and exchanges the response', async () => {
    const server = createServer((socket) => {
      socket.on('data', () => {
        expect(socket.remoteAddress).toBe('127.0.0.1');
        expect(socket.remotePort).toBeGreaterThan(0);
        socket.end(Uint8Array.of(0x07, 0x00));
      });
    });

    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });

    const address = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('Expected the test server to listen on a TCP port');
    }

    try {
      const response = await new TCPExchanger(500, 10).exchange(
        {
          plotterIp   : '127.0.0.1',
          plotterPort : address.port,
          clientIp    : '127.0.0.1',
          clientPort  : 0,
        },
        Uint8Array.of(0x03, 0x4b),
      );

      expect(response).toEqual(Uint8Array.of(0x07, 0x00));
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });
});
