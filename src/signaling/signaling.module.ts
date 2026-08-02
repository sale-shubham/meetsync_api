import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SignalingGateway } from './signaling.gateway';
import { PresenceService } from './presence.service';

@Module({
  imports: [AuthModule],
  providers: [SignalingGateway, PresenceService],
})
export class SignalingModule {}
