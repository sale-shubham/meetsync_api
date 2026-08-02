# Auth flow

Email + password, JWT bearer token. One token authenticates both REST calls and the Socket.io handshake — see `readme/flows/signaling.md` for the WS side.

## Endpoints

| Method | Path | Body (DTO) | Auth | Returns |
|---|---|---|---|---|
| POST | `/auth/register` | `RegisterDto { email, password, name }` | none (throttled 5/min) | `{ accessToken }` |
| POST | `/auth/login` | `LoginDto { email, password }` | none (throttled 5/min) | `{ accessToken }` |

## Flow

1. `AuthController.register` → `AuthService.register`: check email uniqueness (`ConflictException` if taken), `bcrypt.hash(password, 10)`, `prisma.user.create`, sign JWT.
2. `AuthController.login` → `AuthService.login`: look up by email, `bcrypt.compare`, sign JWT (`UnauthorizedException` on any mismatch — same message for "no such user" and "wrong password", don't leak which).
3. JWT payload: `{ sub: userId, email }`. Signed with `JWT_SECRET`, expires per `JWT_EXPIRES_IN` (default `7d`).

## Guarding a route

```ts
@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomController {
  @Post()
  create(@Request() req, @Body() dto: CreateRoomDto) {
    return this.roomService.create(req.user.userId, dto); // req.user set by JwtStrategy.validate
  }
}
```

`JwtStrategy.validate(payload)` returns `{ userId: payload.sub, email: payload.email }` — that becomes `req.user`.

## Files

- `src/auth/auth.controller.ts`, `auth.service.ts`
- `src/auth/dto/register.dto.ts`, `login.dto.ts`
- `src/auth/guards/jwt-auth.guard.ts` — thin wrapper: `class JwtAuthGuard extends AuthGuard('jwt') {}`
- `src/auth/strategies/jwt.strategy.ts` — pulls the token from the `Authorization: Bearer` header
