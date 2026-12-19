import { PlotterEngine } from '../internal/engine/engine';
import { listHardwareProfiles, resolveHardwareProfile } from '../internal/engine/profiles/registry';
import { formatOutput } from './format-output';
import {
  defaultLocalConfig,
  loadLocalConfig,
  mergeLocalConfig,
  parseOutputFormat,
  resolveLocalConfigPath,
  serializeLocalConfig,
  validateIp,
  validatePort,
  writeLocalConfig,
  type LocalConfig,
  type OutputFormat,
} from './local-config';
import { parseFlags } from './parse-flags';
import { printUsage } from './print-usage';

// #region Command Flags

const CONFIG_FLAGS = new Set([
  'board',
  'head',
  'plotter-ip',
  'plotter-port',
  'client-ip',
  'client-port',
  'format',
]);

const COMMAND_FLAGS = new Set([
  ...CONFIG_FLAGS,
  'host',
  'port',
  'base-hex',
  'apply',
]);

// #endregion Command Flags

// #region Command Execution

export async function execute(argv = Bun.argv.slice(2)): Promise<void> {
  const [subcommand, ...rest] = argv;
  if (!subcommand || subcommand === 'help' || subcommand === '-h' || rest.includes('--help')) {
    printUsage();
    return;
  }

  if (subcommand === 'config') {
    await executeConfig(rest);
    return;
  }
  if (subcommand !== 'profiles' && subcommand !== 'read' && subcommand !== 'set') {
    throw new Error(`Unknown subcommand "${subcommand}". Valid commands: config, profiles, read, set`);
  }

  const configPath = await resolveLocalConfigPath();
  const config = (await loadLocalConfig(configPath)) ?? defaultLocalConfig();
  const flags = parseFlags(rest);
  const format = getOutputFormat(flags, config);

  if (subcommand === 'profiles') {
    assertOnlyFlags(flags, new Set(['format']));
    console.log(formatOutput({ profiles: listHardwareProfiles() }, format));
    return;
  }

  if (subcommand === 'read') {
    assertOnlyFlags(flags, new Set([...CONFIG_FLAGS, 'host', 'port']));
  }

  const board = getHardwareSelection(flags, config, 'board');
  const head = getHardwareSelection(flags, config, 'head');
  resolveHardwareProfile(board, head);
  const connection = getConnectionSettings(flags, config);
  const engine = new PlotterEngine();

  if (subcommand === 'read') {
    const result = await engine.readInitial(board, head, connection);
    console.log(formatOutput(result, format));
    return;
  }

  if (subcommand === 'set') {
    if (flags.has('apply') && flags.get('apply') !== true) {
      throw new Error('Flag "--apply" does not accept a value.');
    }
    const result = await engine.applyConfig({
      board,
      head,
      connection,
      baseFrameHex : getStringFlag(flags, 'base-hex'),
      apply        : flags.has('apply'),
      patch        : getProtocolPatch(flags),
    });
    console.log(formatOutput(result, format));
    return;
  }
}

async function executeConfig(args: string[]): Promise<void> {
  const [action = 'show', ...rest] = args;
  const flags = parseFlags(rest);
  const configPath = await resolveLocalConfigPath();
  const current = await loadLocalConfig(configPath);

  if (action === 'show') {
    assertOnlyFlags(flags, new Set(['format']));
    if (!current) {
      throw new Error(`No local configuration found at ${configPath}. Initialize it with "config init".`);
    }
    const format = getOutputFormat(flags, current);
    console.log(formatOutput(serializeLocalConfig(current), format));
    return;
  }

  if (action !== 'init' && action !== 'set') {
    throw new Error(`Unknown config action "${action}". Valid actions: init, set, show`);
  }
  assertOnlyFlags(flags, CONFIG_FLAGS);

  if (action === 'init' && current) {
    throw new Error(`Configuration already exists at ${configPath}; use "config set" to update it.`);
  }
  if (action === 'set' && !current) {
    throw new Error(`No local configuration found at ${configPath}; use "config init" first.`);
  }

  const updates = getConfigUpdates(flags);
  const next = mergeLocalConfig(current ?? defaultLocalConfig(), updates);
  if (action === 'init' && (!next.hardware.board || !next.hardware.head)) {
    throw new Error('"config init" requires both --board and --head.');
  }
  if (Boolean(next.hardware.board) !== Boolean(next.hardware.head)) {
    throw new Error('Both board and head must be configured together.');
  }
  if (next.hardware.board && next.hardware.head) {
    resolveHardwareProfile(next.hardware.board, next.hardware.head);
  }

  await writeLocalConfig(configPath, next);
  console.log(formatOutput(serializeLocalConfig(next), next.console.format));
}

// #endregion Command Execution

// #region Settings and Validation

function getHardwareSelection(
  flags: Map<string, string | boolean>,
  config: LocalConfig,
  key: 'board' | 'head',
): string {
  const boardFlag = getStringFlag(flags, 'board');
  const headFlag = getStringFlag(flags, 'head');
  if (Boolean(boardFlag) !== Boolean(headFlag)) {
    throw new Error('Specify both --board and --head, or configure both with "config init".');
  }

  const selected = key === 'board' ? boardFlag : headFlag;
  const configured = key === 'board' ? config.hardware.board : config.hardware.head;
  const value = selected ?? configured;
  if (!value) {
    throw new Error(`No ${key} selected. Specify --board and --head or initialize local config.`);
  }
  return value;
}

function getConnectionSettings(
  flags: Map<string, string | boolean>,
  config: LocalConfig,
): {
  plotterIp: string;
  plotterPort: number;
  clientIp?: string;
  clientPort: number;
} {
  const plotterIp =
    getStringFlag(flags, 'plotter-ip') ??
    getStringFlag(flags, 'host') ??
    config.network.plotterIp;
  const plotterPort =
    getPortFlag(flags, 'plotter-port', false) ??
    getPortFlag(flags, 'port', false) ??
    config.network.plotterPort;
  const clientIp =
    getStringFlag(flags, 'client-ip') ?? config.network.clientIp ?? '';
  const clientPort =
    getPortFlag(flags, 'client-port', true) ?? config.network.clientPort;

  validateIp(plotterIp, '--plotter-ip');
  validateIp(clientIp, '--client-ip', true);
  validatePort(plotterPort, '--plotter-port');
  validatePort(clientPort, '--client-port', true);

  return {
    plotterIp   : plotterIp,
    plotterPort : plotterPort,
    ...(clientIp ? { clientIp } : {}),
    clientPort  : clientPort,
  };
}

function getConfigUpdates(
  flags: Map<string, string | boolean>,
): Parameters<typeof mergeLocalConfig>[1] {
  const plotterIp = getStringFlag(flags, 'plotter-ip');
  const plotterPort = getPortFlag(flags, 'plotter-port', false);
  const clientIp = getStringFlag(flags, 'client-ip');
  const clientPort = getPortFlag(flags, 'client-port', true);
  const formatRaw = getStringFlag(flags, 'format');

  if (plotterIp !== undefined) validateIp(plotterIp, '--plotter-ip');
  if (clientIp !== undefined) validateIp(clientIp, '--client-ip', true);

  return {
    board      : getStringFlag(flags, 'board'),
    head       : getStringFlag(flags, 'head'),
    plotterIp  : plotterIp,
    plotterPort: plotterPort,
    clientIp   : clientIp,
    clientPort : clientPort,
    ...(formatRaw !== undefined ? { format: parseOutputFormat(formatRaw) } : {}),
  };
}

function getOutputFormat(
  flags: Map<string, string | boolean>,
  config: LocalConfig,
): OutputFormat {
  const format = getStringFlag(flags, 'format');
  return format === undefined ? config.console.format : parseOutputFormat(format);
}

function getProtocolPatch(flags: Map<string, string | boolean>): Readonly<Record<string, string>> {
  const patch: Record<string, string> = {};
  for (const [key, value] of flags) {
    if (COMMAND_FLAGS.has(key)) continue;
    if (key === 'dir') {
      patch.direction = requiredString(value, '--dir');
    } else if (typeof value === 'string') {
      patch[key] = value;
    } else {
      throw new Error(`Flag "--${key}" requires a value.`);
    }
  }
  return patch;
}

function getPortFlag(
  flags: Map<string, string | boolean>,
  key: string,
  allowZero: boolean,
): number | undefined {
  const value = flags.get(key);
  if (value === undefined) return undefined;
  const text = requiredString(value, `--${key}`);
  if (!/^\d+$/.test(text)) throw new Error(`Flag "--${key}" must be a whole number.`);
  const port = Number(text);
  return validatePort(port, `--${key}`, allowZero);
}

function getStringFlag(
  flags: Map<string, string | boolean>,
  key: string,
): string | undefined {
  const value = flags.get(key);
  if (value === undefined) return undefined;
  return requiredString(value, `--${key}`);
}

function requiredString(value: string | boolean, flag: string): string {
  if (typeof value !== 'string') throw new Error(`Flag "${flag}" requires a value.`);
  return value;
}

function assertOnlyFlags(
  flags: Map<string, string | boolean>,
  allowed: ReadonlySet<string>,
): void {
  for (const key of flags.keys()) {
    if (!allowed.has(key)) throw new Error(`Unknown option "--${key}".`);
  }
}

// #endregion Settings and Validation
