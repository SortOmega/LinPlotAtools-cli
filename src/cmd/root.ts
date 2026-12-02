import { PlotterEngine } from '../internal/engine/engine';
import { AppName, AppVersion } from '../internal/engine/appinfo';
import {
  DEFAULT_PLOTTER_HOST,
  DEFAULT_PLOTTER_PORT,
  // DEFAULT_WEB_HOST,
  // DEFAULT_WEB_PORT,
} from '../internal/utils/constants/protocol';
// import { ProtocolError } from '../internal/utils/classes/protocol-error';
// import type { SetOptions } from '../internal/utils/types/protocol';
import { formatJSON } from '../internal/parser/format-json';

function parseFlags(argv: string[]): Map<string, string | boolean> {
  const flags = new Map<string, string | boolean>();
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags.set(key, true);
      } else {
        flags.set(key, next);
        i++;
      }
    }
  }
  return flags;
}

function printUsage(): void {
  console.log(`${AppName} ${AppVersion} — CLI Control for BYHX / Wellprint XP600 Plotter

Usage:
  ${AppName} read  [--host 196.12.0.25] [--port 4000]
  ${AppName} set   [--dir "Bidi."|"One-way"] [--soft Close|Open|Mid|High] [--speed Speed1|Speed2] [--align 0..255] [--base-hex <64B_hex>] [--host 196.12.0.25] [--port 4000] [--apply]

Examples:
  ${AppName} read
  ${AppName} set --dir "Bidi." --soft Mid --speed Speed2
  ${AppName} set --dir "Bidi." --soft Mid --speed Speed2 --apply`);
}

export async function execute(argv = Bun.argv.slice(2)): Promise<void> {
  const [subcommand, ...rest] = argv;
  const flags = parseFlags(rest);

  if (!subcommand || flags.has('help') || subcommand === 'help' || subcommand === '-h') {
    printUsage();
    return;
  }

  const engine = new PlotterEngine();

  const host =
    typeof flags.get('host') === 'string' ? (flags.get('host') as string) : DEFAULT_PLOTTER_HOST;
  const port =
    typeof flags.get('port') === 'string' ? Number(flags.get('port')) : DEFAULT_PLOTTER_PORT;

  if (subcommand === 'read') {
    const res = await engine.readInitial(host, port);
    console.log(formatJSON(res));
    return;
  }

  if (subcommand === 'set') {
    const alignRaw = flags.get('align');
    const alignValue = typeof alignRaw === 'string' ? Number(alignRaw) : undefined;

    const res = await engine.applyConfig({
      host,
      port,
      baseFrameHex:
        typeof flags.get('base-hex') === 'string' ? (flags.get('base-hex') as string) : undefined,
      apply: Boolean(flags.get('apply')),
      patch: {
        direction: typeof flags.get('dir') === 'string' ? (flags.get('dir') as string) : undefined,
        soft: typeof flags.get('soft') === 'string' ? (flags.get('soft') as string) : undefined,
        speed: typeof flags.get('speed') === 'string' ? (flags.get('speed') as string) : undefined,
        alignValue,
      },
    });
    console.log(formatJSON(res));
    return;
  }

  throw new Error(`Unknown subcommand "${subcommand}". Valid commands: serve, read, set`);
}
