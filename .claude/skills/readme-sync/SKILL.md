---
name: readme-sync
description: Checklist for keeping readme/ docs in sync with code after any change. Enforced automatically by the doc-sync Stop hook.
---

# Skill: readme-sync

Use after any code change to ensure READMEs are in sync.

> **Enforced.** A `Stop` hook (`.claude/hooks/check-readme-sync.sh`) blocks turn-end when source code was edited in a session but no `readme/` doc was touched. The `PostToolUse` hook `.claude/hooks/log-edit.sh` records edits; the log is cleared at `SessionStart`. See `.claude/RULES.md` §1 and `docs/DOC_SYNC.md`. This checklist is what you run when that hook fires.

## Checklist

- [ ] Read the relevant doc in the matching `readme/` subfolder for every flow/method change made:
  - Logic or data flow changed (auth, rooms, signaling, deployment) → `readme/flows/<feature>.md`
  - Shared service/helper changed (Prisma, security/guards) → `readme/methods/<domain>.md`
- [ ] For each doc touched, verify:
  - Does the content reflect the current data pathway / event table / gotcha, not a stale one?
  - Are new dependencies or env vars documented?
  - Are stale steps or logic removed?
- [ ] If a new feature or flow is added → create `readme/flows/<feature>.md`. Do NOT append to another feature's file.
- [ ] If a new shared-service domain is added → create `readme/methods/<domain>.md`.
- [ ] Register any new doc file in `CLAUDE.md`'s README registry table.

## File naming rules

- `readme/flows/` — one file per feature: `auth.md`, `rooms.md`, `signaling.md`, `deployment.md`
- `readme/methods/` — one file per shared-service domain: `prisma.md`, `security.md`

Never put two unrelated features in the same file.

## Flow README template (for `readme/flows/` directory)

```markdown
# <Feature name>

## Purpose
<!-- What this flow/process is responsible for -->

## Steps
<!-- Sequence of operations and logic -->

## Data Pathways
<!-- How data enters and exits this flow -->

## Dependencies
<!-- Major packages or modules this flow relies on -->

## Notes
<!-- Edge cases, known limitations, gotchas -->
```

## Method README template (for `readme/methods/` directory)

```markdown
# <Domain name> Methods

## Purpose
<!-- What this shared service/domain covers -->

## Methods

### `methodName(params)`
<!-- Description, params, return value -->

## Notes
<!-- Edge cases, known limitations -->
```

### Rule: No per-directory or per-module READMEs
Never create `README.md` files in inner folders or for individual modules. All documentation must stay in the `readme/` subfolders and focus on flows and shared-service patterns.
