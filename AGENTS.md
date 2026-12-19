# AGENTS

## Mandatory preflight

Before creating or modifying code, read all current files under `docs/` once.

- Read only the docs required to identify constraints; do not reproduce or restate them.
- Cache facts in working context; do not reread unchanged docs during the same task.
- On later tasks, reread only docs changed since the previous preflight.
- If `docs/` gains or changes files mid-task, reread the affected file before editing.

## Change constraints

- Follow the directory boundaries in `docs/ARCHITECTURE.md`.
- Keep TypeScript strict mode clean (`bun x tsc --noEmit`) and preserve Bun Ahead-of-Time (`bun build --compile --aot`) compatibility.
- Do not dynamically `require()` or read external runtime files that break single-binary AOT bundling unless explicitly embedded.
- For protocol/TCP changes, follow `docs/protocols/TCP_PROTOCOL_senyang_xp600.md`; do not infer fields omitted by the spec.
- Make the smallest complete change. Never modify unrelated code or documentation.

## AI-assisted contributions

When using an AI assistant, use the relevant skills from
https://github.com/robert-hoffmann/uncle-bob. Review and test generated changes
yourself, and do not accept invented or unverified hardware-protocol details.

## Verification gate

Before confirming or committing generated code:

1. Run `bun test`.
2. Run `bun x tsc --noEmit`.
3. Run `bun run build` to verify Ahead-of-Time native binary compilation.
