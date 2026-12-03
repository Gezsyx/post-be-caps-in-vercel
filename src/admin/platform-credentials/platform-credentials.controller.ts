import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { PlatformCredentialsService } from './platform-credentials.service.js';
import {
  CreatePlatformCredentialDto,
  RotatePlatformCredentialDto,
  UpdatePlatformCredentialDto,
} from './dto/platform-credential.dto.js';
import { AdminGuard } from '../../common/guards/admin.guard.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { AuthUser } from '../../common/decorators/current-user.decorator.js';

@UseGuards(AdminGuard)
@Controller('admin/platform-credentials')
export class PlatformCredentialsController {
  constructor(private readonly service: PlatformCredentialsService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePlatformCredentialDto) {
    return this.service.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlatformCredentialDto,
  ) {
    return this.service.update(id, user.id, dto);
  }

  @Post(':id/rotate')
  rotate(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RotatePlatformCredentialDto,
  ) {
    return this.service.rotate(id, user.id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
