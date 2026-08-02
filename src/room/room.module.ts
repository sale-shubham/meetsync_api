import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RoomService } from './room.service';
import { RoomController } from './room.controller';

@Module({
  imports: [AuthModule],
  controllers: [RoomController],
  providers: [RoomService],
  exports: [RoomService],
})
export class RoomModule {}
