# Prisma

## Singleton pattern

`PrismaService` (`src/prisma/prisma.service.ts`) extends `PrismaClient`, implements `OnModuleInit`/`OnModuleDestroy` to connect/disconnect with the Nest app lifecycle. `PrismaModule` (`src/prisma/prisma.module.ts`) is decorated `@Global()` and exports it — so any module can inject `PrismaService` without importing `PrismaModule` explicitly.

**Never** `new PrismaClient()` anywhere else in the codebase — always inject `PrismaService`.

```ts
constructor(private readonly prisma: PrismaService) {}
```

## Schema

`prisma/schema.prisma` — three models: `User`, `Room`, `RoomParticipant`. See `readme/flows/rooms.md` and `readme/flows/auth.md` for what each is used for.

## Commands

```bash
npm run db:generate       # prisma generate
npx prisma db push        # sync schema.prisma to the DB directly, no migration files
```

No `prisma/migrations/` directory yet — schema changes go straight via `db push`. If this project ever needs real migration history (multiple environments diverging), switch to `prisma migrate dev` and document that change here.

## Connection string gotcha (Supabase)

Must use the **session-mode pooler** (port `5432`), not the transaction-mode pooler (`6543`). The transaction pooler doesn't support the prepared statements Prisma's schema/migration engine issues — `db push`/`migrate` fail outright, and even the Prisma Client at runtime can intermittently throw `prepared statement "sX" already exists` under load. Session mode avoids this entirely; no `pgbouncer=true` param needed on port 5432.
