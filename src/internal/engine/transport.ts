import { createConnection } from 'node:net';
import type { ConnectionSettings } from '../utils/types/protocol';

export interface Exchanger {
  exchange(connection: ConnectionSettings, payload: Uint8Array): Promise<Uint8Array>;
}

export class TCPExchanger implements Exchanger {
  constructor(
    private readonly timeoutMs = 2500,
    private readonly idleWindowMs = 120,
  ) {}

  async exchange(connection: ConnectionSettings, payload: Uint8Array): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      let settled = false;
      let idleTimer: ReturnType<typeof setTimeout> | undefined;
      const socketOptions = {
        host : connection.plotterIp,
        port : connection.plotterPort,
        ...(connection.clientIp ? { localAddress: connection.clientIp } : {}),
        ...(connection.clientPort !== undefined ? { localPort: connection.clientPort } : {}),
      };
      const socket = createConnection(socketOptions);
      let hardTimer: ReturnType<typeof setTimeout>;

      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        if (idleTimer) clearTimeout(idleTimer);
        clearTimeout(hardTimer);
        socket.destroy();

        if (err) {
          reject(err);
          return;
        }

        if (chunks.length === 0) {
          reject(new Error(`No response received from ${connection.plotterIp}:${connection.plotterPort}`));
          return;
        }

        const total = chunks.reduce((acc, c) => acc + c.length, 0);
        const merged = new Uint8Array(total);
        let offset = 0;
        for (const c of chunks) {
          merged.set(c, offset);
          offset += c.length;
        }
        resolve(merged);
      };

      hardTimer = setTimeout(() => {
        finish(
          new Error(
            `Timeout waiting for plotter response from ${connection.plotterIp}:${connection.plotterPort}`,
          ),
        );
      }, this.timeoutMs);

      socket.on('connect', () => {
        socket.write(payload);
      });
      socket.on('data', (data) => {
        chunks.push(typeof data === 'string' ? Buffer.from(data) : data);
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => finish(), this.idleWindowMs);
      });
      socket.on('end', () => finish());
      socket.on('close', () => finish());
      socket.on('error', (err) => finish(err));
    });
  }
}
