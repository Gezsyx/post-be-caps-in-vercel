import { randomUUID } from 'node:crypto';
import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import COS from 'cos-nodejs-sdk-v5';

export interface PutObjectInput {
  key: string;
  body: Buffer;
  contentType?: string;
}

export interface PutObjectResult {
  key: string;
  etag: string | null;
  location: string | null;
  url: string;
}

export interface GetObjectResult {
  body: Buffer;
  contentType: string | null;
  contentLength: number | null;
  etag: string | null;
}

export interface PresignedUrlResult {
  url: string;
  key: string;
  expiresIn: number;
}

@Injectable()
export class CosStorageService {
  private readonly logger = new Logger(CosStorageService.name);
  private readonly bucket: string;
  private readonly region: string;
  private readonly defaultExpires: number;
  private readonly cos: COS | null;

  constructor(private readonly configService: ConfigService) {
    const secretId = this.configService.get<string>('COS_SECRET_ID')?.trim() ?? '';
    const secretKey = this.configService.get<string>('COS_SECRET_KEY')?.trim() ?? '';
    this.bucket = this.configService.get<string>('COS_BUCKET')?.trim() ?? '';
    this.region = this.configService.get<string>('COS_REGION')?.trim() ?? '';
    this.defaultExpires = this.configService.get<number>('COS_URL_EXPIRES_SECONDS') ?? 900;

    this.cos =
      secretId && secretKey && this.bucket && this.region
        ? new COS({
            SecretId: secretId,
            SecretKey: secretKey,
          })
        : null;
  }

  isConfigured(): boolean {
    return this.cos !== null;
  }

  private getClient(): COS {
    if (!this.cos) {
      throw new ServiceUnavailableException(
        'Tencent COS belum dikonfigurasi (COS_SECRET_ID, COS_SECRET_KEY, COS_BUCKET, COS_REGION)',
      );
    }
    return this.cos;
  }

  private normalizeKey(key: string): string {
    return key.trim().replace(/^\/+/, '');
  }

  buildStorageKey(brandId: string, filename: string): string {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const baseName = filename.split(/[/\\]/).pop() ?? 'file';
    const dotIndex = baseName.lastIndexOf('.');
    const hasExt = dotIndex > 0 && dotIndex < baseName.length - 1;
    const rawStem = hasExt ? baseName.slice(0, dotIndex) : baseName;
    const rawExt = hasExt ? baseName.slice(dotIndex + 1) : '';
    const stem =
      rawStem
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 100) || 'file';
    const ext = rawExt.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 16);
    const sanitized = ext ? `${stem}.${ext}` : stem;
    return `brands/${brandId}/${year}/${month}/${randomUUID()}-${sanitized}`;
  }

  getPublicUrl(key: string): string {
    const normalized = this.normalizeKey(key);
    const configuredBase = this.configService.get<string>('STORAGE_BASE_URL')?.trim();
    if (configuredBase && !/localhost|127\.0\.0\.1/i.test(configuredBase)) {
      return `${configuredBase.replace(/\/+$/, '')}/${normalized}`;
    }
    return `https://${this.bucket}.cos.${this.region}.myqcloud.com/${normalized}`;
  }

  async putObject(input: PutObjectInput): Promise<PutObjectResult> {
    const client = this.getClient();
    const key = this.normalizeKey(input.key);

    try {
      const result = await client.putObject({
        Bucket: this.bucket,
        Region: this.region,
        Key: key,
        Body: input.body,
        ContentLength: input.body.length,
        ...(input.contentType ? { ContentType: input.contentType } : {}),
      });

      return {
        key,
        etag: result.ETag ?? null,
        location: result.Location ?? null,
        url: this.getPublicUrl(key),
      };
    } catch (error) {
      this.logger.error(
        `COS putObject gagal untuk key="${key}": ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new BadGatewayException('Gagal mengunggah objek ke Tencent COS');
    }
  }

  // Mengambil isi objek sebagai Buffer (tanpa menulis ke disk lokal, aman untuk Vercel serverless).
  async getObject(rawKey: string): Promise<GetObjectResult> {
    const client = this.getClient();
    const key = this.normalizeKey(rawKey);

    try {
      const result = await client.getObject({
        Bucket: this.bucket,
        Region: this.region,
        Key: key,
      });

      const body = Buffer.isBuffer(result.Body)
        ? result.Body
        : Buffer.from(result.Body ?? '');
      const headers = result.headers ?? {};
      const contentType =
        typeof headers['content-type'] === 'string' ? headers['content-type'] : null;
      const contentLength =
        typeof headers['content-length'] === 'string'
          ? Number(headers['content-length'])
          : body.length;

      return {
        body,
        contentType,
        contentLength: Number.isFinite(contentLength) ? contentLength : body.length,
        etag: result.ETag ?? null,
      };
    } catch (error) {
      this.logger.error(
        `COS getObject gagal untuk key="${key}": ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new BadGatewayException('Gagal mengunduh objek dari Tencent COS');
    }
  }

  async deleteObject(rawKey: string): Promise<void> {
    const client = this.getClient();
    const key = this.normalizeKey(rawKey);

    try {
      await client.deleteObject({
        Bucket: this.bucket,
        Region: this.region,
        Key: key,
      });
    } catch (error) {
      this.logger.error(
        `COS deleteObject gagal untuk key="${key}": ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new BadGatewayException('Gagal menghapus objek dari Tencent COS');
    }
  }

  getPresignedUploadUrl(rawKey: string, expiresSeconds?: number): Promise<PresignedUrlResult> {
    return this.signObjectUrl('PUT', rawKey, expiresSeconds);
  }

  getPresignedDownloadUrl(rawKey: string, expiresSeconds?: number): Promise<PresignedUrlResult> {
    return this.signObjectUrl('GET', rawKey, expiresSeconds);
  }

  private async signObjectUrl(
    method: 'GET' | 'PUT',
    rawKey: string,
    expiresSeconds?: number,
  ): Promise<PresignedUrlResult> {
    const client = this.getClient();
    const key = this.normalizeKey(rawKey);
    const expiresIn = expiresSeconds ?? this.defaultExpires;

    return await new Promise<PresignedUrlResult>((resolve, reject) => {
      client.getObjectUrl(
        {
          Bucket: this.bucket,
          Region: this.region,
          Key: key,
          Method: method,
          Sign: true,
          Protocol: 'https:',
          Expires: expiresIn,
        },
        (err, data) => {
          if (err || !data?.Url) {
            this.logger.error(
              `COS getObjectUrl (${method}) gagal untuk key="${key}": ${err?.message ?? 'URL kosong'}`,
            );
            reject(new BadGatewayException('Gagal membuat signed URL Tencent COS'));
            return;
          }
          resolve({ url: data.Url, key, expiresIn });
        },
      );
    });
  }
}
