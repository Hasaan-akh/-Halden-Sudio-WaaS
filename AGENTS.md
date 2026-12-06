# AGENTS.md — Coding Agent Guidelines

All AI coding agents and automated contributors working in **Halden Studio** (`halden-studio`) must follow these baseline rules.

## Mandatory Reading

Before taking any action in this repository, read:
1. [`GEMINI.md`](./GEMINI.md) (primary persistent workflow and safety rules)
2. [`README.md`](./README.md)
3. [`docs/CURRENT_STATUS.md`](./docs/CURRENT_STATUS.md)
4. [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
5. [`docs/ROADMAP.md`](./docs/ROADMAP.md)
6. [`docs/DECISIONS.md`](./docs/DECISIONS.md)
7. [`docs/DEVELOPMENT_LOG.md`](./docs/DEVELOPMENT_LOG.md)

## Operating Principles

- **Follow `GEMINI.md` strictly:** Work in small approved blocks, explain planned code and commands before implementation, never touch unrelated files, and never silently overwrite existing work.
- **Honor Architectural Boundaries:** Keep Core Framework, Industry Modules, and Client Configuration cleanly separated.
- **Respect Pending Decisions:** Clearly distinguish confirmed decisions from proposed/pending decisions in `docs/DECISIONS.md`. Do not lock in unapproved tooling or Phase 2 services prematurely.
- **Verify Changes:** Run all relevant typechecks, tests, and builds after making changes and report real results accurately.
- **Maintain Documentation:** Update `docs/CURRENT_STATUS.md` and `docs/DEVELOPMENT_LOG.md` at the completion of every block.
- **Approval Gate:** Stop after completing the current block and wait for explicit owner approval before beginning the next block.
