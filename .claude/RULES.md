# .claude/RULES.md — Standing Instructions

Read this file at the start of every session.
These rules apply to every task in this repository without exception.

---

## 1. Documentation sync (mandatory)

- All documentation lives in the `readme/` directory at the project root.
- Before touching a file in any directory, read the corresponding flow-specific README in `readme/`.
- After any code change, update the corresponding flow-specific README in `readme/`.
- After adding a new feature or flow, update `readme/flows/<feature>.md` or create a new flow-specific document and register it in `CLAUDE.md`.
- `CLAUDE.md` must be updated whenever a new flow README is added.
- **No per-directory or per-module READMEs**: do not create `README.md` files in inner folders. All documentation in `readme/`.
- Full matrix: `docs/DOC_SYNC.md`.

---

## 2. Package hygiene

- Never add two packages that solve the same problem.
  - Validation: **class-validator** + **class-transformer** only (not Joi, not zod).
  - ORM: **Prisma** only.
  - Real-time: **Socket.io** only (not raw `ws`, not a second WS library).
  - Date/time: native `Date` only.
- Do not modify `package.json` without explicit instruction.

---

## 3. Git workflow

### Default branch
- `main` — the only long-lived branch on this small project. Feature branches (`feature/<name>`) are optional for anything non-trivial; direct commits to `main` are acceptable for a solo MVP.

### Committing
- **Never commit on behalf of the user.** Stop and let the user review the diff before committing, unless explicitly told to commit.
- Write conventional commit messages: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `test:`.
- Include a short body describing *why*, not just *what*, for anything non-obvious.

---

## 4. PR / diff review instructions

1. Use the `/code-review` or `/security-review` Claude Code skills for any PR or working-tree diff.
2. **Project-specific gates (always check):**
   - Missing class-validator DTO on a new/changed request body.
   - A route that should be behind `JwtAuthGuard` but isn't.
   - `new PrismaClient()` anywhere outside `PrismaService`.
   - A raw `throw new Error()` instead of a Nest HTTP exception.
   - Missing README/doc updates per the doc-sync policy (§1).

---

## 5. Code style

- Follow the existing pattern in the file you are editing.
- TypeScript: no `any` unless unavoidable; use explicit types.
- No commented-out code left in commits.
- No per-file docstrings or multi-line comment blocks — one short line max, only when the WHY isn't obvious from the code.
- **Reuse before creating.** Before writing a new guard, DTO, or service method, check `src/auth/`, `src/prisma/`, and sibling modules for one that already does the job. Only write a new one if nothing fits.

---

## 6. Environment and config

- Never hard-code secrets or API keys.
- New env vars must be added to `.env.example` (not just `.env`, which is gitignored).
- `JWT_SECRET`, `DATABASE_URL`, `REDIS_URL` are the three secrets that must never be logged or echoed back in full.

---

## 7. API-specific hard rules

- **Validation** — every mutable request body uses a class-validator DTO from the module's `dto/` folder, enforced by the global `ValidationPipe`.
- **Auth (REST)** — protected routes use `@UseGuards(JwtAuthGuard)`.
- **Auth (WebSocket)** — verified manually in `SignalingGateway.handleConnection` (see `readme/flows/signaling.md`) — there is no Nest WS guard here, don't add one without updating that flow doc.
- **Error handling** — throw Nest's built-in HTTP exceptions. No custom `AppError` class.
- **Prisma client** — singleton from `src/prisma/prisma.service.ts`. Never `new PrismaClient()` elsewhere.
- **Redis** — `PresenceService` (room presence) and `RedisIoAdapter` (Socket.io scaling adapter) are separate concerns — don't merge their responsibilities.

---

## 8. Reuse audit (grep before writing new code)

```bash
grep -rn "export class\|export function\|export const" src/prisma/ src/auth/
```

If something close already exists, extend it instead of adding a near-duplicate.

---

## 9. Session bootstrap

This file is read at the start of every session working in this repo. The `SessionStart` hook (`.claude/settings.json`) clears the per-session edit log used by the doc-sync enforcement in §1 — see `.claude/skills/readme-sync/SKILL.md`.

---

*Last updated: 2026-08-02*
