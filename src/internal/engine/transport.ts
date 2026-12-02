export interface Exchanger {
  exchange(host: string, port: number, payload: Uint8Array): Promise<Uint8Array>;
}

export class TCPExchanger implements Exchanger {
  constructor(
    private readonly timeoutMs = 1500,
    private readonly idleWindowMs = 120
  ) {}

  async exchange(host: string, port: number, payload: Uint8Array): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      const chunks: Uint8Array[] = [];
      let settled = false;
      let idleTimer: ReturnType<typeof setTimeout> | undefined;

      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        if (idleTimer) clearTimeout(idleTimer);
        try {
          socket?.end();
        } catch {}
        if (err) {
          reject(err);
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

      const hardTimer = setTimeout(() => {
        finish(new Error(`Timeout waiting for plotter response from ${host}:${port}`));
      }, this.timeoutMs + 1000);

      let socket: Awaited<ReturnType<typeof Bun.connect>> | undefined;
      Bun.connect({
        hostname: host,
        port,
        socket: {
          open(sock) {
            socket = sock;
            sock.write(payload);
            idleTimer = setTimeout(() => {
              clearTimeout(hardTimer);
              finish();
            }, 1500);
          },
          data(_sock, data) {
            chunks.push(new Uint8Array(data));
            if (idleTimer) clearTimeout(idleTimer);
            idleTimer = setTimeout(() => {
              clearTimeout(hardTimer);
              finish();
            }, 120);
          },
          close() {
            clearTimeout(hardTimer);
            finish();
          },
          error(_sock, err) {
            clearTimeout(hardTimer);
            finish(err instanceof Error ? err : new Error(String(err)));
          },
          connectError(_sock, err) {
            clearTimeout(hardTimer);
            finish(err instanceof Error ? err : new Error(String(err)));
          },
        },
      }).catch((err) => {
        clearTimeout(hardTimer);
        finish(err instanceof Error ? err : new Error(String(err)));
      });
    });
  }
}
