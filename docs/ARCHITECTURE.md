# Bun / TypeScript Project Architecture

## Directory Structure
```text
LinPlotAtools/
├── docs/
│   └── **.md             # Protocol specs, architecture & conventions.
├── src/
│   ├── cmd/              # CLI & Web Server orchestration. Translates flags/HTTP → options → engine.
│   │   └── root.ts       # Command entry point (read, set, serve).
│   └── internal/         # Private logic.
│       ├── engine/       # Engine (TCP transport & business logic).
│       ├── types/        # Shared data structures, protocol enums & constants.
│       ├── parser/       # Logic parsing, hex codecs & validation.
│       └── output/       # Data formatting (JSON & embedded Web UI HTML).
├── AGENTS.md             # Agent design and implementation notes.
├── package.json          # Bun scripts & AOT build targets.
├── tsconfig.json         # Strict TypeScript config.
└── main.ts               # Minimal: only calls execute().
```
