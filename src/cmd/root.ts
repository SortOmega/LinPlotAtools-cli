import { parseFlags } from './parse-flags';
import { printUsage } from './print-usage';
import { PlotterEngine } from '../internal/engine/engine';
import {
  DEFAULT_PLOTTER_HOST,
  DEFAULT_PLOTTER_PORT,
  // DEFAULT_WEB_HOST,
  // DEFAULT_WEB_PORT,
} from '../internal/utils/constants/protocol';
// import { ProtocolError } from '../internal/utils/classes/protocol-error';
// import type { SetOptions } from '../internal/utils/types/protocol';
import { formatJSON } from '../internal/parser/format-json';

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
