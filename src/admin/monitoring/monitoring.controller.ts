import {
  Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../../common/guards/admin.guard.js';
import { MonitoringService } from './monitoring.service.js';
import { InviteAdminDto, PaginationQueryDto, UpdateUserAdminDto } from './dto/query.dto.js';

@UseGuards(AdminGuard)
@Controller('admin')
export class MonitoringController {
  constructor(private readonly service: MonitoringService) {}

  @Get('users')
  listUsers(@Query() q: PaginationQueryDto) { return this.service.listUsers(q); }

  @Post('users')
  inviteAdmin(@Body() dto: InviteAdminDto) { return this.service.inviteAdmin(dto); }

  @Get('users/:id')
  getUser(@Param('id', ParseUUIDPipe) id: string) { return this.service.getUser(id); }

  @Patch('users/:id')
  updateUser(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserAdminDto) {
    return this.service.updateUser(id, dto);
  }

  @Delete('users/:id')
  removeUser(@Param('id', ParseUUIDPipe) id: string) { return this.service.removeUser(id); }

  @Get('brands')
  listBrands(@Query() q: PaginationQueryDto) { return this.service.listBrands(q); }

  @Get('brands/:id')
  getBrand(@Param('id', ParseUUIDPipe) id: string) { return this.service.getBrand(id); }

  @Get('social-accounts')
  listSocialAccounts(@Query() q: PaginationQueryDto) { return this.service.listSocialAccounts(q); }

  @Get('posts')
  listPosts(@Query() q: PaginationQueryDto) { return this.service.listPosts(q); }

  @Get('posts/:id')
  getPost(@Param('id', ParseUUIDPipe) id: string) { return this.service.getPost(id); }

  @Get('ai-jobs')
  listAiJobs(@Query() q: PaginationQueryDto) { return this.service.listAiJobs(q); }

  @Get('comments')
  listComments(@Query() q: PaginationQueryDto) { return this.service.listComments(q); }

  @Get('comments/:id')
  getComment(@Param('id', ParseUUIDPipe) id: string) { return this.service.getComment(id); }

  @Patch('comments/:id/resolve')
  resolveComment(@Param('id', ParseUUIDPipe) id: string, @Body() body: { resolved: boolean }) {
    return this.service.resolveComment(id, body.resolved);
  }

  @Get('activity-logs')
  listActivityLogs(@Query() q: PaginationQueryDto) { return this.service.listActivityLogs(q); }

  @Get('dashboard')
  dashboard() { return this.service.dashboard(); }

  @Get('analytics')
  analytics() { return this.service.analytics(); }
}
