import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomDto } from './dto/create-room.dto';

@Injectable()
export class RoomService {
  constructor(private readonly prisma: PrismaService) {}

  async create(hostId: string, dto: CreateRoomDto) {
    const code = this.generateRoomCode();
    return this.prisma.room.create({
      data: { code, name: dto.name, hostId },
    });
  }

  async findByCode(code: string) {
    const room = await this.prisma.room.findUnique({ where: { code } });
    if (!room || !room.isActive) {
      throw new NotFoundException('Room not found or has ended');
    }
    return room;
  }

  async join(code: string, userId: string) {
    const room = await this.findByCode(code);
    await this.prisma.roomParticipant.create({
      data: { roomId: room.id, userId },
    });
    return room;
  }

  private generateRoomCode(): string {
    return randomBytes(4).toString('hex');
  }
}
