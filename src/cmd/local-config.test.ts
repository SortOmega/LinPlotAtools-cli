import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';
import {
  defaultLocalConfig,
  loadLocalConfig,
  mergeLocalConfig,
  validateIp,
  validatePort,
  writeLocalConfig,
} from './local-config';

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true })));
});

describe('local configuration', () => {
  test('round-trips hardware, network, and output settings through TOML', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'linplotatools-'));
    temporaryDirectories.push(directory);
    const path = join(directory, 'linplotatools.toml');
    const config = mergeLocalConfig(defaultLocalConfig(), {
      board      : 'senyang',
      head       : 'xp600',
      plotterIp  : '192.0.2.1',
      plotterPort: 4020,
      clientIp   : '192.0.2.2',
      clientPort : 0,
      format     : 'text',
    });

    await writeLocalConfig(path, config);

    expect(Bun.TOML.parse(await Bun.file(path).text())).toEqual({
      hardware : {
        board : 'senyang',
        head  : 'xp600',
      },
      network  : {
        plotter_ip   : '192.0.2.1',
        plotter_port : 4020,
        client_ip    : '192.0.2.2',
        client_port  : 0,
      },
      console  : {
        format : 'text',
      },
    });
    expect(await loadLocalConfig(path)).toEqual(config);
  });

  test('uses defaults for omitted optional TOML fields', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'linplotatools-'));
    temporaryDirectories.push(directory);
    const path = join(directory, 'linplotatools.toml');
    await Bun.write(path, '[hardware]\nboard = "senyang"\nhead = "xp600"\n');

    expect(await loadLocalConfig(path)).toEqual({
      ...defaultLocalConfig(),
      hardware : {
        board : 'senyang',
        head  : 'xp600',
      },
    });
  });

  test('validates IP addresses and allows ephemeral local ports only', () => {
    expect(() => validateIp('not-an-ip', '--client-ip')).toThrow(/valid IPv4 or IPv6/);
    expect(validateIp('', '--client-ip', true)).toBe('');
    expect(validatePort(0, '--client-port', true)).toBe(0);
    expect(() => validatePort(0, '--plotter-port')).toThrow(/integer from 1 to 65535/);
  });
});
