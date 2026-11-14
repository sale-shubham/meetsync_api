# CLAUDE.md — Project Intelligence Hub

This file is the single source of truth for Claude Code in this project.
Whenever code, logic, or flow changes — update the relevant README(s) listed below **in the same operation**.

---
hello
## Project type

**Framework:** `nestjs` (TypeScript)
**Package manager:** `npm`

This is the **backend** for MeetSync — a real-time video-call app. REST API (auth, rooms) + a Socket.io signaling gateway that relays WebRTC offer/answer/ICE between browsers. Stack: NestJS 11 + Prisma 6 (PostgreSQL, hosted on Supabase) + Redis (hosted on Upstash — room presence + Socket.io cross-instance adapter) + JWT (`@nestjs/jwt` + `passport-jwt`).

---

## README registry

All READMEs live in the `readme/` directory at the project root.

### Core Documentation

| Path | Covers |
|---|---|
| `AGENTS.md` | Agent registry |
| `PROJECT_STRUCTURE.md` | Project structure |
| `readme/ARCHITECTURE.md` | High-level system architecture and request/socket lifecycle |
| `docs/DOC_SYNC.md` | **MANDATORY** — which docs to update when adding / modifying / removing code |

### Folder-based Documentation

| Folder | Covers | Naming convention |
|---|---|---|
| `readme/flows/` | End-to-end feature flows | `<feature>.md` |
| `readme/methods/` | Shared utility/infra reference | `<domain>.md` |

### Registered flow / method docs

| Path | Covers |
|---|---|
| `readme/flows/auth.md` | Register/login, JWT issuance, `JwtAuthGuard`, `JwtStrategy` |
| `readme/flows/rooms.md` | Room create/join REST endpoints, room code generation |
| `readme/flows/signaling.md` | Socket.io gateway — connection auth, `join-room`/`leave-room`/`request-peers`/`signal`/`chat-message` events, Redis-backed presence |
| `readme/flows/deployment.md` | EC2 + PM2 + nginx + coturn + Docker alternative |
| `readme/methods/prisma.md` | `PrismaService` singleton pattern |
| `readme/methods/security.md` | helmet, rate limiting, JWT guards, CORS, env var table |

---

## Sync rules for Claude

**Full additions / modifications / removals matrix lives in [`docs/DOC_SYNC.md`](./docs/DOC_SYNC.md). Read it before any code change.**

Quick reference:

1. **Before editing any file** — read the relevant doc in `readme/flows/` or `readme/methods/` covering that feature.
2. **After editing any file** — update the corresponding `readme/` file in the SAME commit.
3. **When adding a new feature or flow** — create `readme/flows/<feature>.md` AND register it in the README registry above.
4. **When adding a shared utility** — create or update `readme/methods/<domain>.md`.
5. **Never leave a README out of date** — stale README = bug.
6. **No per-directory READMEs** — flows and patterns only, in `readme/`.
7. **One feature per file** — never merge unrelated features.

---

## Skills

Enforced by hooks wired in `.claude/settings.json` — `PostToolUse` (`log-edit.sh`) logs every edit, `Stop` (`check-readme-sync.sh`) blocks turn-end if code changed without a matching `readme/` update, `SessionStart` clears the log.

| Skill file | Purpose |
|---|---|
| `.claude/skills/readme-sync/SKILL.md` | README update checklist — what the doc-sync Stop hook is enforcing |
| `.claude/skills/ticket/SKILL.md` | Creating and linking GitHub issues |

No vendored `.claude/plugins/` here (unlike some sibling projects) — nothing fabricated that isn't actually wired up in this repo.

---

## Hard rules (API-specific)

1. **Validation** — every mutable request body uses a class-validator DTO (`src/**/dto/*.dto.ts`) + the global `ValidationPipe({ whitelist: true, transform: true })` set in `main.ts`. class-validator only — no Joi, no zod.
2. **Auth (REST)** — protected routes use `@UseGuards(JwtAuthGuard)` (`src/auth/guards/jwt-auth.guard.ts`); the authenticated user is `req.user` (`{ userId, email }`, set by `JwtStrategy.validate`).
3. **Auth (WebSocket)** — the signaling gateway is NOT protected by a Nest guard. `SignalingGateway.handleConnection` manually extracts the JWT from `handshake.auth.token` (or an `Authorization` header) and verifies it with `JwtService`; invalid/missing token → `client.disconnect(true)`.
4. **Env vars** — read via `ConfigService`/`process.env`. Adding a new one = update `.env.example`.
5. **Rate limiting** — global `ThrottlerModule` default (60 req/min) from `app.module.ts`; auth `register`/`login` override to 5 req/min via `@Throttle()` in `auth.controller.ts`.
6. **Prisma client** — singleton `PrismaService` (`src/prisma/prisma.service.ts`), injected via the `@Global()` `PrismaModule`. Never `new PrismaClient()` elsewhere.
7. **Error handling** — throw Nest's built-in HTTP exceptions (`ConflictException`, `UnauthorizedException`, `NotFoundException`, etc.) from services; Nest's default exception filter turns them into structured JSON. No custom `AppError` wrapper in this project.
8. **Response shape** — controllers return the Prisma entity / DTO directly. No `ok()`/`paginated()` wrapper — this API has no paginated list endpoints yet.
9. **Redis has two distinct uses** — don't conflate them: `PresenceService` (room → connected-peer-ids, a `redis` hash per room) vs `RedisIoAdapter` (Socket.io's own pub/sub adapter, for scaling the gateway across multiple Node instances). Both read `REDIS_URL`.

---

## Rules reference

All standing instructions live in `.claude/RULES.md`.
Read it at the start of every session.
