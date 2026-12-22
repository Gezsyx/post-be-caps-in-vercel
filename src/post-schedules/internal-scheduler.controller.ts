import { timingSafeEqual } from 'node:crypto';
import {
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Public } from '../common/decorators/public.decorator.js';
import { PostSchedulesSchedulerService } from './post-schedules-scheduler.service.js';

@Controller('internal/scheduler')
export class InternalSchedulerController {
  constructor(
    private readonly schedulerService: PostSchedulesSchedulerService,
    private readonly configService: ConfigService,
  ) {}

  private assertCronSecret(authorization?: string): void {
    const secret = this.configService.get<string>('CRON_SECRET')?.trim();
    if (!secret) {
      throw new ServiceUnavailableException('CRON_SECRET belum dikonfigurasi');
    }

    const expected = Buffer.from(`Bearer ${secret}`, 'utf8');
    const actual = Buffer.from(authorization ?? '', 'utf8');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      throw new UnauthorizedException('Cron secret tidak valid');
    }
  }

  // Vercel Cron mengirim GET dengan header `Authorization: Bearer <CRON_SECRET>`.
  @Public()
  @Get('run')
  async runViaGet(@Headers('authorization') authorization?: string) {
    this.assertCronSecret(authorization);
    const processed = await this.schedulerService.runOnce();
    return { processed };
  }

  // Disediakan juga untuk cron eksternal yang memakai POST.
  @Public()
  @Post('run')
  @HttpCode(HttpStatus.OK)
  async runViaPost(@Headers('authorization') authorization?: string) {
    this.assertCronSecret(authorization);
    const processed = await this.schedulerService.runOnce();
    return { processed };
  }
}
