import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import 'multer';
import { MediaService } from './media.service.js';
import { FoldersService } from './folders.service.js';
import {
  CreateFolderDto,
  CreateMediaDto,
  ListMediaQueryDto,
  MoveMediaDto,
  RequestUploadUrlDto,
  UpdateFolderDto,
} from './dto/create-media.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';

const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/quicktime',
];

// Batas 4 MB agar aman di bawah limit payload 4.5 MB Vercel Functions.
// Untuk file lebih besar, gunakan POST /brands/:brandId/media/upload-url (presigned PUT ke COS).
const SERVER_UPLOAD_MAX_BYTES = 4 * 1024 * 1024;

@Controller()
export class MediaController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly foldersService: FoldersService,
  ) {}

  // ---------- media ----------

  @Get('brands/:brandId/media')
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Query() query: ListMediaQueryDto,
  ) {
    return this.mediaService.findAll(brandId, user.id, query);
  }

  @Post('brands/:brandId/media/upload-url')
  createUploadUrl(
    @CurrentUser() user: AuthUser,
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Body() dto: RequestUploadUrlDto,
  ) {
    if (!ALLOWED_UPLOAD_MIME_TYPES.includes(dto.mimeType)) {
      throw new BadRequestException('Tipe file tidak didukung');
    }
    return this.mediaService.createUploadUrl(brandId, user.id, dto);
  }

  @Post('brands/:brandId/media/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: SERVER_UPLOAD_MAX_BYTES },
      fileFilter: (_req, file, callback) => {
        if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.mimetype)) {
          return callback(new BadRequestException('Tipe file tidak didukung'), false);
        }
        callback(null, true);
      },
    }),
  )
  uploadFile(
    @CurrentUser() user: AuthUser,
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('File wajib diunggah');
    }
    return this.mediaService.uploadFile(brandId, user.id, file);
  }

  @Post('brands/:brandId/media')
  create(
    @CurrentUser() user: AuthUser,
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Body() dto: CreateMediaDto,
  ) {
    return this.mediaService.create(brandId, user.id, dto);
  }

  @Get('media/:id/download-url')
  createDownloadUrl(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.mediaService.createDownloadUrl(id, user.id);
  }

  @Get('media/:id/download')
  async downloadFile(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const file = await this.mediaService.downloadFile(id, user.id);
    const safeFilename = file.filename.replace(/[\r\n"\\]/g, '_');
    res.set({
      'Content-Type': file.contentType,
      'Content-Disposition': `attachment; filename="${safeFilename}"`,
      'Content-Length': file.contentLength,
    });
    return res.send(file.body);
  }

  @Patch('media/:id')
  move(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveMediaDto,
  ) {
    return this.mediaService.move(id, user.id, dto.folderId);
  }

  @Delete('media/:id')
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.mediaService.remove(id, user.id);
  }

  // ---------- folder ----------

  @Get('brands/:brandId/folders')
  findFolders(@CurrentUser() user: AuthUser, @Param('brandId', ParseUUIDPipe) brandId: string) {
    return this.foldersService.findAll(brandId, user.id);
  }

  @Post('brands/:brandId/folders')
  createFolder(
    @CurrentUser() user: AuthUser,
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Body() dto: CreateFolderDto,
  ) {
    return this.foldersService.create(brandId, user.id, dto);
  }

  @Patch('folders/:id')
  updateFolder(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFolderDto,
  ) {
    return this.foldersService.update(id, user.id, dto);
  }

  @Delete('folders/:id')
  removeFolder(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.foldersService.remove(id, user.id);
  }
}
