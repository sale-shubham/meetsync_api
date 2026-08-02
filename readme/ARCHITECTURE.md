# Architecture

## Overview

MeetSync backend is two things bolted onto one NestJS app: a small REST API (auth + room creation), and a Socket.io signaling gateway that relays WebRTC offer/answer/ICE messages between browsers so they can establish a direct peer-to-peer media connection. The backend never touches audio/video bytes — it only relays signaling messages.

## Tech stack

| Layer | Technology |
|---|---|
| HTTP framework | NestJS 11 (Express under the hood) |
| ORM | Prisma 6 |
| Database | PostgreSQL (Supabase, session-mode pooler) |
| Real-time | Socket.io (`@nestjs/websockets` gateway) |
| Redis | Upstash — room presence (`PresenceService`) + Socket.io cross-instance adapter (`RedisIoAdapter`) |
| Auth | JWT (`@nestjs/jwt`), bcrypt password hashing |
| Validation | class-validator DTOs + global `ValidationPipe` |
| Rate limiting | `@nestjs/throttler` |
| Security headers | `helmet` |

## Request lifecycle (REST)

1. `helmet()` — security headers
2. `app.enableCors({ origin: FRONTEND_URL })`
3. Global `ValidationPipe({ whitelist: true, transform: true })` — strips unknown fields, coerces types per DTO
4. Global `ThrottlerModule` (60 req/min default; auth routes override to 5/min)
5. Route handler — `@UseGuards(JwtAuthGuard)` on protected routes, `req.user` populated from the JWT payload
6. Service layer talks to `PrismaService` (singleton)
7. Nest's default exception filter turns thrown `HttpException` subclasses into structured JSON

## Socket.io connection lifecycle

1. Client connects with `{ auth: { token: <jwt> } }`
2. `SignalingGateway.handleConnection` extracts and verifies the JWT manually (not a Nest guard — WS lifecycle hooks run before any guard would); invalid/missing token → immediate disconnect
3. Client emits `join-room` with a room code → gateway joins the Socket.io room, records presence in Redis, emits `room-peers` back to the joiner and `peer-joined` to everyone else already in the room
4. From here, all WebRTC negotiation (`signal` events carrying offer/answer/ICE) and chat (`chat-message`) flow through the gateway — see `readme/flows/signaling.md` for the full event table
5. On disconnect (`handleDisconnect`), presence is cleaned up and `peer-left` is broadcast

Horizontal scaling: `RedisIoAdapter` (installed in `main.ts` via `app.useWebSocketAdapter`) means `client.to(room).emit(...)` and `server.to(socketId).emit(...)` work correctly even if there are multiple Node processes behind a load balancer — Socket.io uses Redis pub/sub to route across instances.

## Env vars

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection — Supabase **session-mode pooler** (port 5432). The transaction-mode pooler (6543) breaks Prisma's prepared statements during `db push`/`migrate` and can also throw at runtime. |
| `REDIS_URL` | Upstash Redis (`rediss://`) — used by both `PresenceService` and `RedisIoAdapter` |
| `JWT_SECRET` | Signs both REST and Socket.io JWTs |
| `JWT_EXPIRES_IN` | Access token TTL (default `7d`) |
| `PORT` | API port (default `4000`) |
| `FRONTEND_URL` | CORS origin + Socket.io CORS origin |

---
*Last updated: 2026-08-02*
