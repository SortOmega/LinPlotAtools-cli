import { dirname, extname, join, resolve } from 'node:path';
import { isIP } from 'node:net';

// #region Types and Defaults

export type OutputFormat = 'json' | 'toml' | 'text';

export interface LocalConfig {
  hardware : {
    board? : string;
    head?  : string;
  };
  network  : {
    plotterIp   : string;
    plotterPort : number;
    clientIp    ?: string;
    clientPort  : number;
  };
  console  : {
    format : OutputFormat;
  };
}

export const DEFAULT_PLOTTER_IP     = '196.12.0.25';
export const DEFAULT_PLOTTER_PORT   = 4000;
export const LOCAL_CONFIG_FILENAME  = 'linplotatools.toml';

export function defaultLocalConfig(): LocalConfig {
  return {
    hardware : {},
    network  : {
      plotterIp   : DEFAULT_PLOTTER_IP,
      plotterPort : DEFAULT_PLOTTER_PORT,
      clientPort : 0,
    },
    console  : {
      format : 'json',
    },
  };
}

export function mergeLocalConfig(
  current: LocalConfig,
  updates: {
    board?       : string;
    head?        : string;
    plotterIp?   : string;
    plotterPort? : number;
    clientIp?    : string;
    clientPort?  : number;
    format?      : OutputFormat;
  },
): LocalConfig {
  const board = updates.board ?? current.hardware.board;
  const head = updates.head ?? current.hardware.head;
  const clientIp = updates.clientIp ?? current.network.clientIp;

  return {
    hardware : {
      ...(board ? { board } : {}),
      ...(head ? { head } : {}),
    },
    network  : {
      plotterIp   : updates.plotterIp ?? current.network.plotterIp,
      plotterPort : updates.plotterPort ?? current.network.plotterPort,
      ...(clientIp ? { clientIp } : {}),
      clientPort  : updates.clientPort ?? current.network.clientPort,
    },
    console  : {
      format : updates.format ?? current.console.format,
    },
  };
}

// #endregion Types and Defaults

// #region Configuration

export async function resolveLocalConfigPath(): Promise<string> {
  const entrypoint = process.argv[1];
  if (
    entrypoint !== undefined &&
    /\.(?:[cm]?[jt]sx?)$/i.test(extname(entrypoint)) &&
    (await Bun.file(entrypoint).exists())
  ) {
    return join(dirname(resolve(entrypoint)), LOCAL_CONFIG_FILENAME);
  }

  return join(dirname(resolve(process.execPath)), LOCAL_CONFIG_FILENAME);
}

export async function loadLocalConfig(path: string): Promise<LocalConfig | undefined> {
  const file = Bun.file(path);
  if (!(await file.exists())) return undefined;

  let parsed: object;
  try {
    parsed = Bun.TOML.parse(await file.text());
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid TOML in ${path}: ${error.message}`);
    }
    throw error;
  }

  return parseLocalConfig(parsed, path);
}

export async function writeLocalConfig(path: string, config: LocalConfig): Promise<void> {
  const toml = Bun.TOML.stringify(serializeLocalConfig(config));

  await Bun.write(path, toml);
}

export function serializeLocalConfig(config: LocalConfig) {
  return {
    hardware : {
      ...(config.hardware.board ? { board : config.hardware.board } : {}),
      ...(config.hardware.head ? { head  : config.hardware.head } : {}),
    },
    network  : {
      plotter_ip   : config.network.plotterIp,
      plotter_port : config.network.plotterPort,
      client_ip    : config.network.clientIp ?? '',
      client_port  : config.network.clientPort,
    },
    console  : {
      format : config.console.format,
    },
  };
}

// #endregion Configuration

// #region Validation and Parsing

export function validateIp(value: string, field: string, allowEmpty = false): string {
  if (allowEmpty && value === '') return value;
  if (isIP(value) === 0) {
    throw new Error(`${field} must be a valid IPv4 or IPv6 address`);
  }
  return value;
}

export function validatePort(value: number, field: string, allowZero = false): number {
  const min = allowZero ? 0 : 1;
  if (!Number.isInteger(value) || value < min || value > 65535) {
    throw new Error(`${field} must be an integer from ${min} to 65535`);
  }
  return value;
}

export function parseOutputFormat(value: string): OutputFormat {
  if (value === 'json' || value === 'toml' || value === 'text') return value;
  throw new Error(`Invalid output format "${value}". Valid formats: json, toml, text`);
}

function parseLocalConfig(value: object, path: string): LocalConfig {
  const root = asRecord(value, 'root', path);
  const hardware = asRecord(root.hardware ?? {}, 'hardware', path);
  const network = asRecord(root.network ?? {}, 'network', path);
  const output = asRecord(root.console ?? {}, 'console', path);

  const board = optionalString(hardware.board, 'hardware.board', path);
  const head = optionalString(hardware.head, 'hardware.head', path);
  const plotterIp = stringValue(
    network.plotter_ip,
    DEFAULT_PLOTTER_IP,
    'network.plotter_ip',
    path,
  );
  const plotterPort = numberValue(
    network.plotter_port,
    DEFAULT_PLOTTER_PORT,
    'network.plotter_port',
    path,
  );
  const clientIp = stringValue(network.client_ip, '', 'network.client_ip', path);
  const clientPort = numberValue(network.client_port, 0, 'network.client_port', path);
  const format = stringValue(output.format, 'json', 'console.format', path);

  validateIp(plotterIp, 'network.plotter_ip');
  validatePort(plotterPort, 'network.plotter_port');
  validateIp(clientIp, 'network.client_ip', true);
  validatePort(clientPort, 'network.client_port', true);

  return {
    hardware : {
      ...(board ? { board : board } : {}),
      ...(head ? { head  : head } : {}),
    },
    network  : {
      plotterIp   : plotterIp,
      plotterPort : plotterPort,
      ...(clientIp ? { clientIp : clientIp } : {}),
      clientPort  : clientPort,
    },
    console  : {
      format : parseOutputFormat(format),
    },
  };
}

function asRecord(value: unknown, field: string, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${field} in ${path} must be a TOML table`);
  }
  return Object.fromEntries(Object.entries(value));
}

function optionalString(value: unknown, field: string, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new Error(`${field} in ${path} must be a string`);
  return value;
}

function stringValue(value: unknown, fallback: string, field: string, path: string): string {
  if (value === undefined) return fallback;
  if (typeof value !== 'string') throw new Error(`${field} in ${path} must be a string`);
  return value;
}

function numberValue(value: unknown, fallback: number, field: string, path: string): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'number') throw new Error(`${field} in ${path} must be a number`);
  return value;
}

// #endregion Validation and Parsing
