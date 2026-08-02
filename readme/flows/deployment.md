# Deployment flow

Full step-by-step (and the actual live values — instance ID, IP, domains) lives in `DEPLOY.md` at the workspace root. Summary here for quick reference — keep both in sync if the deploy process changes. Status: **live in production**, verified with a real cross-network call.

## Why not Lambda

`SignalingGateway` holds live in-memory Socket.io connection state per room. Lambda is stateless/ephemeral — it can't host a long-lived Socket.io server without rearchitecting to API Gateway's WebSocket protocol (not Socket.io-compatible). coturn also needs a persistent process on fixed ports. Both need a real host.

## Target architecture

| Component | Where |
|---|---|
| `meetsync_app` | AWS Amplify Hosting (SSR/"Web compute"), custom domain via Route53 |
| `meetsync_api` | EC2 `t4g.micro` (ARM, cheapest option), PM2 (`ecosystem.config.js`) or the included `Dockerfile` |
| coturn | Same EC2 instance |
| Postgres | Supabase (already in use for dev) |
| Redis | Upstash (already in use for dev) |

## Backend deploy (bare EC2 + PM2)

```bash
npm ci
npx prisma generate
npm run build
pm2 start ecosystem.config.js
pm2 save && pm2 startup
```

nginx (`../deploy/nginx.conf.example`) terminates TLS and proxies to `127.0.0.1:4000`, with `Upgrade`/`Connection` headers set for the Socket.io WebSocket upgrade and a long `proxy_read_timeout`/`proxy_send_timeout` (WS connections are long-lived).

## Database connection gotcha

Use Supabase's **session-mode pooler** (port 5432), not the transaction-mode pooler (6543) — the latter breaks Prisma's prepared statements (`prepared statement "sX" already exists`) during both `prisma db push`/`migrate` and, less predictably, at runtime. Same host, different port.

## Memory gotcha: OOM crash loop on small instances (hit in production)

`t4g.micro`/`t3.micro` have ~911MB RAM and **no swap by default**. `npm ci`
(full reinstall, deletes `node_modules` first) running back-to-back with
`nest build` (tsc + webpack) exceeded available memory during the first CI
deploy — the OOM killer repeatedly killed the Node process mid-install, PM2
repeatedly restarted it (44 restarts in a few minutes), and the interrupted
install left `.prisma/client` half-generated (`@prisma/client did not
initialize yet` at runtime, even though `prisma generate` had "succeeded"
moments earlier in a different, killed process).

Permanent fix, done once per instance: a 2GB swapfile, persisted via
`/etc/fstab`:
```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo "/swapfile swap swap defaults 0 0" | sudo tee -a /etc/fstab
sudo sysctl vm.swappiness=10 && echo "vm.swappiness=10" | sudo tee -a /etc/sysctl.conf
```
If a deploy hangs/crashes again, check `free -h` during the build — if
`available` is near zero, check `swapon --show` first before assuming
something else broke.

## CI/CD

`.github/workflows/deploy.yml` — on push to `main` (or manual
`workflow_dispatch`), SSHes in via `appleboy/ssh-action` and runs the build
steps above, then `pm2 reload --update-env`. Needs `EC2_HOST`, `EC2_USER`,
`EC2_SSH_KEY` repo secrets. Two gotchas hit setting this up:
- `EC2_SSH_KEY` must be the **full** `.pem` contents including the
  `-----BEGIN...`/`-----END...` lines — a partial paste fails with
  `ssh: no key found`, not a more obvious error.
- GitHub-hosted runners use rotating IPs across a huge range — a security
  group scoped to a home IP CIDR will time out on every CI run. SSH is open
  to `0.0.0.0/0` on this instance; safe because password login is disabled
  and only key auth is accepted.

## Post-deploy checklist

- [x] `JWT_SECRET` rotated to a real production value
- [x] `FRONTEND_URL` matches the real deployed frontend domain (read by both CORS and Socket.io CORS)
- [x] Tested a call across two different networks, not just same-LAN — that's the one thing local dev can't verify (same-machine/LAN calls succeed via direct host candidates even if TURN is completely misconfigured). Confirmed working both directions.
- [x] CI/CD confirmed working end to end (manual `workflow_dispatch` test run — clean single PM2 reload)
