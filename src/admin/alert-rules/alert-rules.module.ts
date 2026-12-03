import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule } from './entities/alert-rule.entity.js';
import { AlertRulesService } from './alert-rules.service.js';
import { AlertRulesController } from './alert-rules.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([AlertRule])],
  controllers: [AlertRulesController],
  providers: [AlertRulesService],
  exports: [AlertRulesService],
})
export class AlertRulesModule {}
