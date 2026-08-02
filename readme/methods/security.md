# Security

## Headers

`helmet()` applied globally in `main.ts` (before CORS) — default helmet header set, no custom CSP.

## CORS

`app.enableCors({ origin: process.env.FRONTEND_URL })` in `main.ts`, and the Socket.io gateway sets the same origin independently in its `@WebSocketGateway({ cors: { origin: ... } })` decorator — these are two separate CORS configs (HTTP vs WS) and both must be updated together if the frontend origin changes.

## Rate limiting

`ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }])` registered globally in `app.module.ts`, applied via `APP_GUARD` → `ThrottlerGuard`. That's 60 requests/minute per IP by default.

`AuthController.register`/`login` override with `@Throttle({ default: { ttl: 60_000, limit: 5 } })` — 5/min, brute-force protection on the two unauthenticated, credential-guessable endpoints.

## Auth guards

- REST: `@UseGuards(JwtAuthGuard)` — see `readme/flows/auth.md`
- WebSocket: manual JWT verification in `SignalingGateway.handleConnection` — see `readme/flows/signaling.md`. There is deliberately no Nest WS guard; don't add `@UseGuards` to the gateway without checking how Nest WS guards actually run relative to `handleConnection` first (they don't gate the initial connection the same way HTTP guards gate a request).

## Validation

Global `ValidationPipe({ whitelist: true, transform: true })` in `main.ts` — `whitelist` strips any request body field not declared on the DTO (defense against mass-assignment), `transform` coerces primitives to the DTO's declared types.

## Env vars that are secrets

| Variable | Never do this |
|---|---|
| `JWT_SECRET` | Log it, echo it back in an error message, commit it (even in `.env.example` — that file only has placeholder values) |
| `DATABASE_URL` | Same — contains the Supabase password |
| `REDIS_URL` | Same — contains the Upstash token |

All three are gitignored via `.env` in `.gitignore`/`.claudeignore`. `.env.example` documents the shape with placeholder values only.
