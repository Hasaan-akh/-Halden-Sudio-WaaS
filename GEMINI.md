# GEMINI.md — Persistent Development Instructions

These instructions govern all future Gemini development sessions on **Halden Studio**. Follow them strictly on every task.

---

## 1. Required Pre-Work Reading

Before proposing or making any file changes, you MUST read:
1. `README.md`
2. `AGENTS.md`
3. `docs/CURRENT_STATUS.md`
4. `docs/ARCHITECTURE.md`
5. `docs/ROADMAP.md`
6. `docs/DECISIONS.md`
7. `docs/DEVELOPMENT_LOG.md`

---

## 2. Architectural Compliance

- Respect the three-layer architecture defined in `docs/ARCHITECTURE.md`:
  1. **Core Framework**
  2. **Industry Modules**
  3. **Client Configuration**
- Do not mix client-specific data or copy into the Core Framework or Industry Modules.
- Do not treat `[PROPOSED]` or `[PENDING]` items in `docs/DECISIONS.md` as finalized unless explicitly approved by the project owner.
- Do not introduce unapproved frameworks, databases, infrastructure providers, or third-party services without proposing them first and recording them in `docs/DECISIONS.md`.

---

## 3. Block-Based Workflow

- Work in **small, focused development blocks** aligned with `docs/ROADMAP.md`.
- Complete only the active, approved block.
- **Before implementing code or running setup commands:** explain clearly what files you plan to create/modify, what commands you plan to run, and why.
- **Stop at the end of every block** and request explicit user approval before starting the next block.

---

## 4. File & Workspace Safety

- **Never modify unrelated files.** Touch only files required for the active block.
- **Never silently overwrite existing work.** Always inspect existing files before editing and explicitly describe any overwrites or replacements.
- **Never fabricate completion.** Do not claim tests passed, deployments succeeded, or blocks are complete unless actually executed and verified.
- **Never commit or expose secrets.** Keep `.env.example` free of real tokens, keys, or credentials.

---

## 5. Verification & Testing

- After code or configuration changes, run the appropriate verification commands for the active block (e.g., TypeScript typecheck, schema validation tests, unit/integration tests, linter, and build).
- Report exact outcomes—including any failures, skipped checks, or environment limitations.

---

## 6. End-of-Block Documentation Updates

At the end of every completed block, before requesting approval for the next block:
1. Update `docs/CURRENT_STATUS.md` with completed work, outstanding work, blockers, and the exact next action.
2. Append an entry to `docs/DEVELOPMENT_LOG.md` recording the block, files changed, tests/checks performed, and commit reference (once committed).
3. Update `docs/DECISIONS.md` and `docs/ARCHITECTURE.md` if any decisions were confirmed, proposed, or refined during the block.
