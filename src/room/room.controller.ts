import { Body, Controller, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RoomService } from './room.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { JoinRoomDto } from './dto/join-room.dto';

@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomController {
  constructor(private readonly roomService: RoomService) {}

  @Post()
  create(@Request() req, @Body() dto: CreateRoomDto) {
    return this.roomService.create(req.user.userId, dto);
  }

  @Get(':code')
  findByCode(@Param('code') code: string) {
    return this.roomService.findByCode(code);
  }

  @Post('join')
  join(@Request() req, @Body() dto: JoinRoomDto) {
    return this.roomService.join(dto.code, req.user.userId);
  }
}
