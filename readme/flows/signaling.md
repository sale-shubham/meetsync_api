# Signaling flow

`SignalingGateway` (`src/signaling/signaling.gateway.ts`) is a Socket.io gateway that relays WebRTC negotiation between browsers in the same room, and tracks who's currently connected via Redis. It never touches media — audio/video flows directly between browsers once negotiation completes (see `meetsync_app/readme/flows/video-call.md` for the client side).

## Connection auth

Not a Nest guard — WS lifecycle hooks (`handleConnection`) run outside the guard pipeline. `SignalingGateway.handleConnection` manually:
1. Extracts the JWT from `client.handshake.auth.token` (preferred) or an `Authorization: Bearer` header (fallback)
2. Verifies it with `JwtService.verify()`
3. On success: `client.data.userId`/`client.data.email` set
4. On failure (missing or invalid token): `client.disconnect(true)` immediately

## Event table

| Event (client → server) | Payload | Server behavior |
|---|---|---|
| `join-room` | `roomCode: string` | `client.join(roomCode)`; `PresenceService.addPeer`; emits `room-peers` back to the joiner, `peer-joined` to everyone else in the room |
| `request-peers` | `roomCode: string` | Re-emits `room-peers` to the requester only, **without** re-broadcasting `peer-joined`. Exists because the client's WebRTC hook attaches its listener only after the camera permission prompt resolves — by then the automatic `room-peers` push from `join-room` may already have fired and been silently dropped (no listener yet). The client explicitly re-requests once it's actually ready. See `meetsync_app/readme/flows/video-call.md` for the client-side race this fixes. |
| `leave-room` | `roomCode: string` | `client.leave(roomCode)`; `PresenceService.removePeer`; emits `peer-left` to the rest of the room |
| `signal` | `{ targetSocketId, payload }` | Pure relay — forwards `payload` to `targetSocketId` as `signal { fromSocketId, payload }`. `payload` is opaque to the server; the client defines its shape (`offer`/`answer`/`ice-candidate`) |
| `chat-message` | `{ roomCode, text }` | Broadcasts `chat-message { socketId, userId, text, sentAt }` to everyone in the room, **including the sender** (the sender doesn't optimistically append locally — it renders on receipt like everyone else) |

| Event (server → client) | Payload | When |
|---|---|---|
| `room-peers` | `{ peers: RoomPeer[] }` | Reply to `join-room` or `request-peers` |
| `peer-joined` | `{ socketId, userId }` | Broadcast to the room when someone else joins |
| `peer-left` | `{ socketId, peers }` | Broadcast to the room on `leave-room` or disconnect |
| `signal` | `{ fromSocketId, payload }` | Relayed from another peer's `signal` emit |
| `chat-message` | `{ socketId, userId, text, sentAt }` | Broadcast on `chat-message` |

`RoomPeer = { socketId, userId }`.

## Disconnect handling

`handleDisconnect` (any disconnect — clean `leave-room`, tab close, network drop) removes the peer from `PresenceService` and broadcasts `peer-left`. No separate `beforeunload` handling needed client-side — the socket close is what triggers this.

## Presence storage (`PresenceService`)

Redis hash per room: key `room:{code}:peers`, field `socketId` → value `userId`. `addPeer`/`removePeer` both return the full current peer list (`hGetAll`) so the caller never needs a second round-trip.

## Scaling (`RedisIoAdapter`)

Installed in `main.ts` via `app.useWebSocketAdapter(new RedisIoAdapter(...))`. Uses `@socket.io/redis-adapter` with a pub/sub client pair so `server.to(socketId).emit(...)` and `client.to(room).emit(...)` work correctly across multiple backend instances, not just within one process. Independent of `PresenceService` — this adapter is Socket.io's own cross-instance message routing, `PresenceService` is application-level "who's in this room" bookkeeping.

## Files

- `src/signaling/signaling.gateway.ts`
- `src/signaling/presence.service.ts`
- `src/signaling/redis-io.adapter.ts`
