import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatformCredential } from './entities/platform-credential.entity.js';
import { PlatformCredentialsService } from './platform-credentials.service.js';
import { PlatformCredentialsController } from './platform-credentials.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([PlatformCredential])],
  controllers: [PlatformCredentialsController],
  providers: [PlatformCredentialsService],
  exports: [PlatformCredentialsService],
})
export class PlatformCredentialsModule {}
