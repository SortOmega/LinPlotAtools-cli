import { AppName, AppVersion } from '../internal/engine/appinfo';
export function printUsage(): void {
  console.log(`${AppName} ${AppVersion} — CLI Control for BYHX / Wellprint XP600 Plotter

Usage:
  ${AppName} read  [--host 196.12.0.25] [--port 4000]
  ${AppName} set   [--dir "Bidi."|"One-way"] [--soft Close|Open|Mid|High] [--speed Speed1|Speed2] [--align 0..255] [--base-hex <64B_hex>] [--host 196.12.0.25] [--port 4000] [--apply]

Examples:
  ${AppName} read
  ${AppName} set --dir "Bidi." --soft Mid --speed Speed2
  ${AppName} set --dir "Bidi." --soft Mid --speed Speed2 --apply`);
}
