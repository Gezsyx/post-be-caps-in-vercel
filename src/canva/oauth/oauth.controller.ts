import { BadRequestException, Controller, Delete, Get, Query } from '@nestjs/common';
import type { AuthUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { CanvaOAuthService } from './oauth.service.js';

@Controller('canva/oauth')
export class CanvaOAuthController {
  constructor(private readonly oauthService: CanvaOAuthService) {}

  @Get('connect')
  connect(@CurrentUser() user: AuthUser) {
    return this.oauthService.createAuthorizationUrl(user.id);
  }

  // Callback dipanggil Canva — identitas user diverifikasi lewat state (PKCE).
  @Public()
  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error?: string,
  ) {
    if (error) {
      throw new BadRequestException('Canva authorization ditolak atau gagal');
    }
    return this.oauthService.exchangeToken(code, state);
  }

  @Get('status')
  status(@CurrentUser() user: AuthUser) {
    return this.oauthService.getConnectionStatus(user.id);
  }

  @Delete('disconnect')
  disconnect(@CurrentUser() user: AuthUser) {
    return this.oauthService.disconnect(user.id);
  }
}
