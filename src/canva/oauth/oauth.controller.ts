import { BadRequestException, Controller, Delete, Get, Query, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import type { AuthUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { CanvaOAuthService } from './oauth.service.js';

@Controller('canva/oauth')
export class CanvaOAuthController {
  constructor(
    private readonly oauthService: CanvaOAuthService,
    private readonly configService: ConfigService,
  ) {}

  private buildRedirectUrl(baseUrl: string, params: Record<string, string>): string {
    const separator = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${separator}${new URLSearchParams(params).toString()}`;
  }

  @Get('connect')
  connect(@CurrentUser() user: AuthUser) {
    return this.oauthService.createAuthorizationUrl(user.id);
  }

  // Callback dipanggil Canva — identitas user diverifikasi lewat state (PKCE).
  // Jika CANVA_OAUTH_SUCCESS_REDIRECT diisi (mis. deep link mobile `vibr://oauth/canva`),
  // response akan di-redirect 302; jika kosong, tetap mengembalikan JSON standar.
  @Public()
  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
    @Query('error') error?: string,
  ) {
    const redirectBase = this.configService.get<string>('CANVA_OAUTH_SUCCESS_REDIRECT')?.trim();

    if (error) {
      if (redirectBase) {
        return res.redirect(
          302,
          this.buildRedirectUrl(redirectBase, { status: 'error', reason: 'authorization_denied' }),
        );
      }
      throw new BadRequestException('Canva authorization ditolak atau gagal');
    }

    try {
      const result = await this.oauthService.exchangeToken(code, state);
      if (redirectBase) {
        return res.redirect(302, this.buildRedirectUrl(redirectBase, { status: 'success' }));
      }
      return res.status(200).json({
        success: true,
        statusCode: 200,
        message: 'Success',
        data: result,
      });
    } catch (err) {
      if (redirectBase) {
        return res.redirect(
          302,
          this.buildRedirectUrl(redirectBase, { status: 'error', reason: 'token_exchange_failed' }),
        );
      }
      throw err;
    }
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
