import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModelEntity } from './entities/ai-model.entity.js';
import { AiModelsService } from './ai-models.service.js';
import { AiModelsController } from './ai-models.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([AiModelEntity])],
  controllers: [AiModelsController],
  providers: [AiModelsService],
  exports: [AiModelsService],
})
export class AiModelsModule {}
