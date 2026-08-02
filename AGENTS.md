# AGENTS.md — Claude Agent Registry

This file defines the agent-style workflows available in this project.

---

## readme-sync-agent

**Purpose:** Keeps flow-specific and method documentation in sync with code changes.

**Trigger:** Any code change in `src/`, including dependency updates.

**Source of truth:** `docs/DOC_SYNC.md` — the additions / modifications / removals matrix.

**Instructions:**
1. Read the changed file(s).
2. Open `docs/DOC_SYNC.md` and look up the change category — it lists exactly which `readme/*` files MUST be updated.
3. Read the named `readme/*` doc(s) + `PROJECT_STRUCTURE.md`.
4. Update all listed docs in the SAME commit. New feature → create `readme/flows/<feature>.md` AND register a row in `CLAUDE.md`'s README registry.
5. **Sync ignore files:** if `.gitignore` is modified, update `.claudeignore` to match.
6. **Version sync:** if a dependency version changes in `package.json`, update `PROJECT_STRUCTURE.md`.
7. Report which files were updated.

---

## package-manager-agent

**Purpose:** Manages dependency installation.

**Trigger:** When told to "run npm install" or "npm i".

**Instructions:**
1. Run `npm install`.
2. If vulnerabilities reported: summarize each, suggest specific fixes, ask user permission before fixing.
3. If versions in `package.json` change, trigger `readme-sync-agent` to update `PROJECT_STRUCTURE.md`.
4. Watch for a running `npm run start:dev` (watch mode) writing to `dist/` at the same time — running a separate `npm run build` concurrently can corrupt the incremental output (has happened before in this repo). Stop the watch process first, or wait for it to be idle.

---

## feature-scaffold-agent

**Purpose:** Scaffolds a new REST module or a new signaling event.

**Trigger:** When told "add a new module/endpoint called X" or "add a new socket event X".

**Instructions (REST module):**
1. Create `src/<feature>/` with `<feature>.module.ts`, `<feature>.controller.ts`, `<feature>.service.ts`, `dto/*.dto.ts`.
2. Register the module in `app.module.ts` imports.
3. Add `@UseGuards(JwtAuthGuard)` if the route needs auth.
4. Create `readme/flows/<feature>.md`, register it in `CLAUDE.md`.

**Instructions (signaling event):**
1. Add a `@SubscribeMessage('<event>')` handler in `signaling.gateway.ts`.
2. Update `readme/flows/signaling.md`'s event table.
3. Update the frontend's `meetsync_app/readme/flows/video-call.md` or `chat.md` if the event has a client-side counterpart (cross-repo — flag it, don't silently edit the other repo without being asked).

---

## pr-agent

**Purpose:** Manages PR creation and review summaries.

**Trigger:** When told "create a PR" or "review this PR".

**Instructions for creation:**
1. Collect all commits on the current branch since branching from `main`.
2. Pre-commit checks: run `npm run build` (only when the dev watch server is NOT also running — see package-manager-agent note above).
3. Draft PR title and description.
4. Output PR body for human confirmation before submitting.
5. Never merge.

**Instructions for review:**
1. Run `/code-review` and, for security-sensitive changes (auth, JWT, Redis presence), `/security-review`.
2. Add project gates the skills might miss: missing DTO validation, missing `JwtAuthGuard`, `new PrismaClient()` outside the singleton, stale `readme/` docs.

---

## Deployment Information

**Backend:**
- Framework: NestJS 11 (TypeScript)
- Platform: EC2 (t3.small) + PM2, nginx reverse proxy (TLS + WebSocket upgrade) — see `readme/flows/deployment.md`
- Alternative: `Dockerfile` provided for an ECS/container-based deploy
- DB: Supabase PostgreSQL (session-mode pooler, port 5432 — the transaction-mode pooler on 6543 breaks Prisma's prepared statements)
- Redis: Upstash (TLS, `rediss://`)
