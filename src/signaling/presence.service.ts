import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, RedisClientType } from 'redis';

export interface RoomPeer {
  socketId: string;
  userId: string;
}

@Injectable()
export class PresenceService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PresenceService.name);
  private client: RedisClientType;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    this.client = createClient({ url: this.configService.get<string>('REDIS_URL') });
    this.client.on('error', (err) => this.logger.error('Redis error', err));
    await this.client.connect();
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  async addPeer(roomCode: string, socketId: string, userId: string): Promise<RoomPeer[]> {
    await this.client.hSet(this.roomKey(roomCode), socketId, userId);
    return this.getPeers(roomCode);
  }

  async removePeer(roomCode: string, socketId: string): Promise<RoomPeer[]> {
    await this.client.hDel(this.roomKey(roomCode), socketId);
    return this.getPeers(roomCode);
  }

  async getPeers(roomCode: string): Promise<RoomPeer[]> {
    const peers = await this.client.hGetAll(this.roomKey(roomCode));
    return Object.entries(peers).map(([socketId, userId]) => ({ socketId, userId }));
  }

  private roomKey(roomCode: string): string {
    return `room:${roomCode}:peers`;
  }
}
