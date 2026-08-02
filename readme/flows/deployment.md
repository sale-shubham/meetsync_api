# Deployment flow

Full step-by-step lives in `DEPLOY.md` at the workspace root. Summary here for quick reference — keep both in sync if the deploy process changes.

## Why not Lambda

`SignalingGateway` holds live in-memory Socket.io connection state per room. Lambda is stateless/ephemeral — it can't host a long-lived Socket.io server without rearchitecting to API Gateway's WebSocket protocol (not Socket.io-compatible). coturn also needs a persistent process on fixed ports. Both need a real host.

## Target architecture

| Component | Where |
|---|---|
| `meetsync_app` | Vercel |
| `meetsync_api` | EC2 t3.small, PM2 (`ecosystem.config.js`) or the included `Dockerfile` |
| coturn | Same EC2 (or a separate small instance) |
| Postgres | Supabase (already in use for dev) |
| Redis | Upstash (already in use for dev) |

## Backend deploy (bare EC2 + PM2)

```bash
npm ci
npm run build
npx prisma generate
pm2 start ecosystem.config.js
pm2 save && pm2 startup
```

nginx (`../deploy/nginx.conf.example`) terminates TLS and proxies to `127.0.0.1:4000`, with `Upgrade`/`Connection` headers set for the Socket.io WebSocket upgrade and a long `proxy_read_timeout`/`proxy_send_timeout` (WS connections are long-lived).

## Database connection gotcha

Use Supabase's **session-mode pooler** (port 5432), not the transaction-mode pooler (6543) — the latter breaks Prisma's prepared statements (`prepared statement "sX" already exists`) during both `prisma db push`/`migrate` and, less predictably, at runtime. Same host, different port.

## Post-deploy checklist

- [ ] `JWT_SECRET` rotated to a real production value
- [ ] `FRONTEND_URL` matches the real deployed frontend domain (read by both CORS and Socket.io CORS)
- [ ] Test a call across two different networks, not just same-LAN — that's the one thing local dev can't verify (same-machine/LAN calls succeed via direct host candidates even if TURN is completely misconfigured)
