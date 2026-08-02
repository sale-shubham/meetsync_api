import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { PresenceService } from './presence.service';

interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
    email: string;
    roomCode?: string;
  };
}

@WebSocketGateway({
  cors: { origin: process.env.FRONTEND_URL ?? 'http://localhost:3000' },
})
export class SignalingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(SignalingGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly presenceService: PresenceService,
  ) {}

  handleConnection(client: AuthenticatedSocket) {
    const token = this.extractToken(client);
    if (!token) {
      this.logger.warn(`Socket ${client.id} rejected: no token`);
      client.disconnect(true);
      return;
    }

    try {
      const payload = this.jwtService.verify<{ sub: string; email: string }>(token);
      client.data.userId = payload.sub;
      client.data.email = payload.email;
    } catch {
      this.logger.warn(`Socket ${client.id} rejected: invalid token`);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    if (!client.data?.roomCode) return;
    const peers = await this.presenceService.removePeer(client.data.roomCode, client.id);
    client.to(client.data.roomCode).emit('peer-left', { socketId: client.id, peers });
  }

  @SubscribeMessage('join-room')
  async handleJoinRoom(
    @MessageBody() roomCode: string,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    client.join(roomCode);
    client.data.roomCode = roomCode;

    const peers = await this.presenceService.addPeer(roomCode, client.id, client.data.userId);
    client.emit('room-peers', { peers });
    client.to(roomCode).emit('peer-joined', { socketId: client.id, userId: client.data.userId });
  }

  @SubscribeMessage('request-peers')
  async handleRequestPeers(
    @MessageBody() roomCode: string,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const peers = await this.presenceService.getPeers(roomCode);
    client.emit('room-peers', { peers });
  }

  @SubscribeMessage('leave-room')
  async handleLeaveRoom(
    @MessageBody() roomCode: string,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    client.leave(roomCode);
    const peers = await this.presenceService.removePeer(roomCode, client.id);
    client.to(roomCode).emit('peer-left', { socketId: client.id, peers });
  }

  @SubscribeMessage('signal')
  handleSignal(
    @MessageBody() data: { targetSocketId: string; payload: unknown },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    this.server.to(data.targetSocketId).emit('signal', {
      fromSocketId: client.id,
      payload: data.payload,
    });
  }

  @SubscribeMessage('chat-message')
  handleChatMessage(
    @MessageBody() data: { roomCode: string; text: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    this.server.to(data.roomCode).emit('chat-message', {
      socketId: client.id,
      userId: client.data.userId,
      text: data.text,
      sentAt: Date.now(),
    });
  }

  private extractToken(client: Socket): string | undefined {
    const authToken = client.handshake.auth?.token as string | undefined;
    if (authToken) return authToken;

    const header = client.handshake.headers.authorization;
    return header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  }
}
