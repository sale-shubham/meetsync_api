# Documentation sync rules (meetsync_api)

> **NON-NEGOTIABLE.** Any code change MUST land with its docs update in the same commit. Stale docs are treated as a bug.

This file extends `.claude/RULES.md §1` with a concrete additions / modifications / removals matrix.

## Before editing

| Change area | Read first |
|---|---|
| `src/auth/**` | `readme/flows/auth.md` |
| `src/room/**` | `readme/flows/rooms.md` |
| `src/signaling/**` | `readme/flows/signaling.md` |
| Boot sequence, middleware order, env vars | `readme/ARCHITECTURE.md` |
| Deployment / nginx / PM2 / Docker / coturn | `readme/flows/deployment.md` |
| `src/prisma/**` | `readme/methods/prisma.md` |
| helmet / throttler / guards / CORS | `readme/methods/security.md` |

## Additions trigger

| You added | You MUST also update |
|---|---|
| New REST endpoint | Endpoints table in the relevant `readme/flows/<feature>.md` |
| New Socket.io event | Event table in `readme/flows/signaling.md` |
| New feature module (routes + service + DTOs) | **Create `readme/flows/<feature>.md`** + register row in `CLAUDE.md` README registry |
| New class-validator DTO | The relevant flow doc's request-shape section |
| New env var | `.env.example` + `readme/ARCHITECTURE.md` env table |
| New Prisma model | `prisma/schema.prisma` + the relevant flow doc's schema section |
| New rate-limit override | `app.module.ts` / controller `@Throttle()` + `readme/methods/security.md` |
| New deployment step | `readme/flows/deployment.md` |
| New / changed agent behavior | `AGENTS.md` |

## Modifications trigger

| You changed | You MUST also update |
|---|---|
| Behavior of an existing flow | `readme/flows/<feature>.md` |
| JWT payload shape or token TTL | `readme/flows/auth.md` |
| Signaling event payload shape | `readme/flows/signaling.md` |
| `PrismaService` connection setup | `readme/methods/prisma.md` |

## Removals trigger

| You removed | You MUST also do |
|---|---|
| Endpoint / event / feature | Delete the section / row in the flow doc; if whole feature → delete file + remove from `CLAUDE.md` registry |
| Env var | Remove from `.env.example`, `readme/ARCHITECTURE.md` env table |

## Hard rules

- **No per-directory or per-module READMEs.** All documentation in `readme/`.
- **One feature per file.** Never merge two features into one doc.
- **Register before merge.** New doc files must appear in `CLAUDE.md` README registry in the same commit.
