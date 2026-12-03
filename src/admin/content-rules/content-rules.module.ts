import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContentRule } from './entities/content-rule.entity.js';
import { ContentRulesService } from './content-rules.service.js';
import { ContentRulesController } from './content-rules.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([ContentRule])],
  controllers: [ContentRulesController],
  providers: [ContentRulesService],
  exports: [ContentRulesService],
})
export class ContentRulesModule {}
