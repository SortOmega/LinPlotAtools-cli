# Bun / TypeScript Project Architecture

## Architecture Overview

The CLI delegates hardware operations to a shared engine. The engine selects a
registered hardware profile by the pair `board/head`; each profile binds the
board and head identities to the protocol driver that defines probe commands,
response decoding, and save-frame handling.

The profile registry is static and uses regular imports so the compiled Bun AOT
binary contains every supported protocol. A board/head pair without a registered
profile fails explicitly. Only SenYang with XP600 is currently implemented;
F1080, i3200, and other combinations remain unsupported until their protocol is
documented and implemented.

## Directory Structure

```text
LinPlotAtools/
├── docs/
│   ├── protocols/                  # Hardware-specific protocol specifications.
│   └── ARCHITECTURE.md             # Layer boundaries and extension points.
├── src/
│   ├── cmd/                        # CLI parsing, local config, and output formats.
│   │   ├── format-output.ts        # JSON, TOML, and text rendering.
│   │   ├── local-config.ts         # TOML config loading and validation.
│   │   └── root.ts                 # Command entry point.
│   └── internal/
│       ├── engine/                 # Hardware-neutral orchestration and TCP transport.
│       │   └── profiles/           # Board/head descriptors and static registry.
│       ├── parser/                 # Shared codecs, frame diffing, and parsing helpers.
│       │   └── protocols/
│       │       └── senyang-xp600/  # SenYang XP600 commands, byte maps, and codecs.
│       └── utils/
│           └── types/              # Shared engine, connection, and protocol contracts.
├── package.json                    # Bun scripts and AOT build targets.
├── tsconfig.json                   # Strict TypeScript config.
└── main.ts                         # Minimal CLI entry point.
```

## Extension Rules

- Add each supported board/head combination as a profile in
  `src/internal/engine/profiles/` and register it in `registry.ts`.
- Keep protocol-specific commands, byte offsets, decoders, and save-frame
  patching under `src/internal/parser/protocols/<board>-<head>/`.
- Implement the shared `ProtocolDriver` contract; keep socket management and
  orchestration in the generic engine.
- Preserve unknown frame bytes when patching. Do not infer undocumented fields
  or add placeholder profiles for hardware that has not been verified.
- Keep protocol modules statically imported for compatibility with the AOT
  executable.

## Configuration and CLI

The local `linplotatools.toml` file is stored next to the executable, or next to
the TypeScript entry point when run as a script. It selects a board/head pair
and provides plotter and local-client IP/port settings plus the default output
format. Hardware is never selected implicitly: users must initialize a
supported pair or pass both `--board` and `--head`.

`--format` supports `json`, `toml`, and `text`; JSON remains the default. A
per-command format flag overrides the configured format for that invocation.
Connection flags can also override the values from the local configuration.
