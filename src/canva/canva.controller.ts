import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
// Multer types mengaugmentasi Express namespace.
import 'multer';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { CanvaAssetService } from './assets/canva-asset.service.js';
import { CanvaService } from './canva.service.js';
import { ExecuteToolDto } from './dto/execute-tool.dto.js';

@Controller('canva')
export class CanvaController {
  constructor(
    private readonly canvaService: CanvaService,
    private readonly assetService: CanvaAssetService,
  ) {}

  @Post('assets/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, callback) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowed.includes(file.mimetype)) {
          return callback(
            new BadRequestException('Format gambar harus JPG, PNG, atau WebP.'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async uploadReferenceImage(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('File gambar wajib diunggah.');
    }
    return this.assetService.uploadImage(user.id, file);
  }

  @Get('tools')
  getTools(@CurrentUser() user: AuthUser) {
    return this.canvaService.getTools(user.id);
  }

  @Post('execute')
  executeTool(@CurrentUser() user: AuthUser, @Body() body: ExecuteToolDto) {
    return this.canvaService.execute(user.id, body.toolName, body.arguments);
  }

  @Get('brand-kits')
  getBrandKits(@CurrentUser() user: AuthUser) {
    return this.canvaService.execute(user.id, 'list-brand-kits', {});
  }
}
