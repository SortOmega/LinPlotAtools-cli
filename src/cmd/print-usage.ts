import { AppName, AppVersion } from '../internal/engine/appinfo';
export function printUsage(): void {
  console.log(`${AppName}-CLI ${AppVersion} — TCP Control for Configurable Plotter Hardware

Usage:
  ${AppName} profiles [--format json|toml|text]
  ${AppName} config init --board senyang --head xp600 [connection options] [--format json|toml|text]
  ${AppName} config set  [connection options] [--format json|toml|text]
  ${AppName} config show [--format json|toml|text]
  ${AppName} read  [--board senyang --head xp600] [connection options] [--format json|toml|text]
  ${AppName} set   [--board senyang --head xp600] [--dir "Bidi."|"One-way"] [--soft Close|Open|Mid|High] [--speed Speed1|Speed2] [--base-hex <64B_hex>] [connection options] [--format json|toml|text] [--apply]

Connection options:
  --plotter-ip <IPv4|IPv6>   Plotter address (also accepts legacy --host)
  --plotter-port <1..65535>  Plotter TCP port (also accepts legacy --port)
  --client-ip <IPv4|IPv6>    Local source address
  --client-port <0..65535>   Local source port; 0 selects an ephemeral port

Examples:
  ${AppName} profiles
  ${AppName} config init --board senyang --head xp600
  ${AppName} read
  ${AppName} set --dir "Bidi." --soft Mid --speed Speed2 --apply
  ${AppName} read --board senyang --head xp600 --format text`);
}
