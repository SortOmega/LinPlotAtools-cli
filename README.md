# LinPlotAtools CLI

**LinPlotAtools CLI** is a command-line tool for reading and updating configuration
on supported plotter hardware over TCP.

[Read this README in Spanish](README.es.md).

## What it is for

The tool makes plotter status and configuration operations available from a
terminal, so they can be inspected and scripted without relying exclusively on
a vendor graphical application. Configuration changes can first be prepared
and reviewed as a dry run; sending them to the plotter requires the explicit
`--apply` flag.

It is intended for plotter operators and technicians who need to inspect or
adjust plotter settings, as well as developers working on plotter protocols
and command-line tooling.

The project was created to provide a transparent, scriptable way to inspect
and control plotter settings. Protocol details that have not been verified are
intentionally not treated as supported features.

## Supported profiles

- **SenYang** (`senyang`)
  - **Print head:** XP600 (`xp600`)
    - **Protocol:** `driver_SYA_v4.4`

## Tools and technologies

- **Bun** — JavaScript/TypeScript runtime, package manager, test runner, and
  compiler. The project was initialized with Bun v1.5.0.
- **TypeScript** — application language, configured in strict mode.
- **Wireshark** and **tshark** — used for protocol capture and TCP payload
  analysis, as described in the
  [XP600 protocol notes](docs/protocols/TCP_PROTOCOL_senyang_xp600.md).

The CLI can print output as JSON (the default), TOML, or plain text. The
repository currently has no dedicated formatting script configured in
`package.json`.

## How it works

1. The CLI reads options and, when present, the local `linplotatools.toml`
   configuration. Command-line connection settings override saved settings.
2. The selected board/head pair resolves to a statically registered hardware
   profile. The profile supplies the protocol commands and decoder.
3. The shared engine exchanges protocol frames with the plotter over TCP and
   returns decoded results. For configuration writes, it builds the frame and
   reports the decoded values and changed bytes.
4. `set` defaults to a dry run. Add `--apply` to send the generated frame to
   the plotter.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for extension boundaries and
the [protocol specification](docs/protocols/TCP_PROTOCOL_senyang_xp600.md) for
documented frame details.

## Requirements

- [Bun](https://bun.com) installed.
- A network-reachable plotter using a supported board/head combination for
  `read` and live `set` operations.

## Install and run from source

Install dependencies:

```bash
bun install
```

List supported hardware profiles:

```bash
bun run main.ts profiles
```

Initialize local configuration (the default plotter address is
`196.12.0.25:4000`):

```bash
bun run main.ts config init --board senyang --head xp600
```

Read the configured plotter:

```bash
bun run main.ts read
```

Prepare a configuration change without sending it:

```bash
bun run main.ts set --dir "Bidi." --soft Mid --speed Speed2
```

Review the dry-run output before applying changes. To send the configuration
to the plotter, explicitly add `--apply`:

```bash
bun run main.ts set --dir "Bidi." --soft Mid --speed Speed2 --apply
```

Use `bun run main.ts help` to see the available commands and connection
options. The `config` command supports `init`, `set`, and `show`; the local
configuration file is stored next to the TypeScript entry point when run from
source, or next to the compiled executable.

## Test and type-check

```bash
bun test
bun run typecheck
```

## Compile a standalone executable

The repository defines separate Bun AOT build targets:

```bash
bun run build:linux
bun run build:windows
bun run build:macos
```

The targets produce Linux x64, Windows x64, and macOS ARM64 executables under
`dist/release/`. Run the target that matches the platform you want to build
for.

## Contributing

Contributions are welcome. For a focused change:

1. Open an issue first for a new feature or a change that affects protocol
   behavior.
2. Keep changes within the
   [documented architecture boundaries](docs/ARCHITECTURE.md). New hardware
   support needs a verified profile and protocol implementation; do not infer
   undocumented fields or overwrite unknown frame bytes.
3. Include or update focused tests for behavior changes. Before submitting,
   run `bun test`, `bun run typecheck`, and the relevant `bun run build:*`
   target.
4. Update both `README.md` and `README.es.md` when changing user-facing
   instructions. Keep protocol documentation tied to observed or otherwise
   verified behavior.
5. Submit a pull request describing the motivation, behavior change, and
   validation performed.

### AI-assisted contributions

If you use an AI assistant, use the relevant skills from
[robert-hoffmann/uncle-bob](https://github.com/robert-hoffmann/uncle-bob) while
working on the contribution. Review and test generated changes yourself, and
do not accept invented or unverified hardware-protocol details.
