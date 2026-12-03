import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { SystemSettingsService } from './system-settings.service.js';
import { UpsertSystemSettingDto } from './dto/system-setting.dto.js';
import { AdminGuard } from '../../common/guards/admin.guard.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { AuthUser } from '../../common/decorators/current-user.decorator.js';

@UseGuards(AdminGuard)
@Controller('admin/system-settings')
export class SystemSettingsController {
  constructor(private readonly service: SystemSettingsService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':key')
  findByKey(@Param('key') key: string) {
    return this.service.findByKey(key);
  }

  // Satu endpoint PUT sekaligus create/update — memudahkan form di dashboard.
  @Put()
  upsert(@CurrentUser() user: AuthUser, @Body() dto: UpsertSystemSettingDto) {
    return this.service.upsert(user.id, dto);
  }

  @Delete(':key')
  remove(@Param('key') key: string) {
    return this.service.remove(key);
  }
}
