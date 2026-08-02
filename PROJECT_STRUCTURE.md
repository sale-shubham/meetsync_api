# Node.js project structure — meetsync_api

REST API + Socket.io signaling gateway for MeetSync (real-time video calls). NestJS 11 + TypeScript + Prisma 6 + PostgreSQL (Supabase) + Redis (Upstash) + JWT auth.

```
meetsync_api/
├── CLAUDE.md                            # Root intelligence hub
├── AGENTS.md                            # Agent registry
├── .claude/
│   └── RULES.md                         # Standing instructions
├── readme/
│   ├── ARCHITECTURE.md
│   ├── flows/
│   │   ├── auth.md
│   │   ├── rooms.md
│   │   ├── signaling.md
│   │   └── deployment.md
│   └── methods/
│       ├── prisma.md
│       └── security.md
├── docs/
│   └── DOC_SYNC.md
├── prisma/
│   └── schema.prisma                    # User, Room, RoomParticipant
├── src/
│   ├── main.ts                          # bootstrap: helmet, CORS, ValidationPipe, Redis WS adapter
│   ├── app.module.ts                    # root module: Config, Throttler, Prisma, Auth, Room, Signaling
│   ├── app.controller.ts / app.service.ts
│   ├── prisma/
│   │   ├── prisma.module.ts             # @Global()
│   │   └── prisma.service.ts            # singleton PrismaClient
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── auth.controller.ts           # POST /auth/register, /auth/login
│   │   ├── auth.service.ts
│   │   ├── dto/register.dto.ts / login.dto.ts
│   │   ├── guards/jwt-auth.guard.ts
│   │   └── strategies/jwt.strategy.ts
│   ├── room/
│   │   ├── room.module.ts
│   │   ├── room.controller.ts           # POST /rooms, GET /rooms/:code, POST /rooms/join
│   │   ├── room.service.ts
│   │   └── dto/create-room.dto.ts / join-room.dto.ts
│   └── signaling/
│       ├── signaling.module.ts
│       ├── signaling.gateway.ts         # Socket.io gateway — see readme/flows/signaling.md
│       ├── presence.service.ts          # Redis-backed room presence
│       └── redis-io.adapter.ts          # Socket.io Redis pub/sub adapter
├── test/
├── Dockerfile                           # multi-stage, for ECS/container deploy
├── ecosystem.config.js                  # PM2 config for bare-EC2 deploy
├── package.json
├── tsconfig.json
├── .env / .env.example
├── .gitignore
└── .claudeignore
```

## Package conventions

| Concern | Package |
|---|---|
| Web framework | `@nestjs/core` / `@nestjs/common` `^11` |
| ORM | `@prisma/client` + `prisma` `^6.19` |
| Validation | `class-validator` + `class-transformer` |
| Auth | `@nestjs/jwt` + `@nestjs/passport` + `passport-jwt` + `bcrypt` |
| Real-time | `@nestjs/websockets` + `@nestjs/platform-socket.io` + `socket.io` + `@socket.io/redis-adapter` |
| Redis client | `redis` (both `PresenceService` and `RedisIoAdapter`) |
| Rate limiting | `@nestjs/throttler` |
| Security headers | `helmet` |

## Framework versions

- Node.js: v24.18.0
- npm: 11.16.0
- TypeScript: 5+
- NestJS: 11
- Prisma: 6.19.3

## Default branch

- `main` — solo-project MVP, no `dev` branch split.
