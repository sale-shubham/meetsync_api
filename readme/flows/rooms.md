# Rooms flow

REST endpoints for creating and joining a call room. Room membership/presence for the *active call* (who's connected right now) is tracked separately, in Redis — see `readme/flows/signaling.md`. These REST endpoints only deal with the Postgres `Room`/`RoomParticipant` history.

## Endpoints (all require `JwtAuthGuard`)

| Method | Path | Body (DTO) | Returns |
|---|---|---|---|
| POST | `/rooms` | `CreateRoomDto { name? }` | The created `Room` (includes generated `code`) |
| GET | `/rooms/:code` | — | The `Room` for that code, `NotFoundException` if missing/inactive |
| POST | `/rooms/join` | `JoinRoomDto { code }` | The `Room`, and records a `RoomParticipant` row |

## Flow

1. `RoomService.create(hostId, dto)`: generates an 8-hex-char room code (`randomBytes(4).toString('hex')`), creates the `Room` row with `hostId = req.user.userId`.
2. `RoomService.findByCode(code)`: looks up by unique `code`; throws `NotFoundException` if not found or `isActive: false`.
3. `RoomService.join(code, userId)`: calls `findByCode`, then creates a `RoomParticipant` row (join-time audit trail — this does NOT gate WebSocket access; the frontend joins the Socket.io room independently by emitting `join-room` with the code).

## Schema (`prisma/schema.prisma`)

- `Room { id, code (unique), name?, hostId, isActive, createdAt }`
- `RoomParticipant { id, roomId, userId, joinedAt, leftAt? }` — `leftAt` is defined in the schema but not currently written by any code path (nothing calls `update` on it yet; presence/leave tracking lives in Redis via `PresenceService`, not here).

## Files

- `src/room/room.controller.ts`, `room.service.ts`
- `src/room/dto/create-room.dto.ts`, `join-room.dto.ts`
