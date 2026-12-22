import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CosStorageService } from './cos-storage.service.js';

function createConfig(values: Record<string, unknown>) {
  return {
    get: vi.fn((key: string) => values[key]),
  };
}

describe('CosStorageService', () => {
  it('tidak aktif saat kredensial COS kosong dan melempar 503', async () => {
    const service = new CosStorageService(createConfig({}) as any);
    expect(service.isConfigured()).toBe(false);
    await expect(
      service.putObject({ key: 'test.png', body: Buffer.from('abc') }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    await expect(service.getObject('test.png')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    await expect(service.getPresignedUploadUrl('test.png')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('membuat storageKey yang aman dengan prefix brand dan tanggal', () => {
    const service = new CosStorageService(createConfig({}) as any);
    const key = service.buildStorageKey('brand-123', '../../My Photo (Final).PNG');
    expect(key).toMatch(/^brands\/brand-123\/\d{4}\/\d{2}\/[0-9a-f-]+-my-photo-final\.png$/);
    expect(key).not.toContain('..');
  });

  it('membentuk public URL dari STORAGE_BASE_URL atau domain COS', () => {
    const withBase = new CosStorageService(
      createConfig({
        COS_BUCKET: 'vibr-1559048422',
        COS_REGION: 'ap-singapore',
        STORAGE_BASE_URL: 'https://cdn.example.com/',
      }) as any,
    );
    expect(withBase.getPublicUrl('/brands/1/a.png')).toBe('https://cdn.example.com/brands/1/a.png');

    const withLocalBase = new CosStorageService(
      createConfig({
        COS_BUCKET: 'vibr-1559048422',
        COS_REGION: 'ap-singapore',
        STORAGE_BASE_URL: 'http://localhost:3000/files',
      }) as any,
    );
    expect(withLocalBase.getPublicUrl('brands/1/a.png')).toBe(
      'https://vibr-1559048422.cos.ap-singapore.myqcloud.com/brands/1/a.png',
    );
  });

  it('memanggil putObject, getObject, dan getObjectUrl saat terkonfigurasi', async () => {
    const service = new CosStorageService(
      createConfig({
        COS_SECRET_ID: 'secret-id',
        COS_SECRET_KEY: 'secret-key',
        COS_BUCKET: 'vibr-1559048422',
        COS_REGION: 'ap-singapore',
        COS_URL_EXPIRES_SECONDS: 600,
      }) as any,
    );
    expect(service.isConfigured()).toBe(true);

    const mockClient = {
      putObject: vi.fn(async () => ({ ETag: '"etag1"', Location: 'vibr-1559048422.cos.ap-singapore.myqcloud.com/k.png' })),
      getObject: vi.fn(async () => ({
        Body: Buffer.from('hello'),
        headers: { 'content-type': 'image/png', 'content-length': '5' },
        ETag: '"etag1"',
      })),
      deleteObject: vi.fn(async () => ({})),
      getObjectUrl: vi.fn((_params: unknown, cb: (err: unknown, data: { Url: string }) => void) => {
        cb(null, { Url: 'https://signed.example.com/k.png' });
        return 'https://signed.example.com/k.png';
      }),
    };
    (service as any).cos = mockClient;

    const uploaded = await service.putObject({
      key: '/brands/1/k.png',
      body: Buffer.from('hello'),
      contentType: 'image/png',
    });
    expect(mockClient.putObject).toHaveBeenCalledWith({
      Bucket: 'vibr-1559048422',
      Region: 'ap-singapore',
      Key: 'brands/1/k.png',
      Body: Buffer.from('hello'),
      ContentLength: 5,
      ContentType: 'image/png',
    });
    expect(uploaded.key).toBe('brands/1/k.png');
    expect(uploaded.etag).toBe('"etag1"');

    const downloaded = await service.getObject('brands/1/k.png');
    expect(downloaded.body.toString()).toBe('hello');
    expect(downloaded.contentType).toBe('image/png');
    expect(downloaded.contentLength).toBe(5);

    const uploadSigned = await service.getPresignedUploadUrl('brands/1/k.png');
    expect(uploadSigned).toEqual({
      url: 'https://signed.example.com/k.png',
      key: 'brands/1/k.png',
      expiresIn: 600,
    });
    expect(mockClient.getObjectUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        Bucket: 'vibr-1559048422',
        Region: 'ap-singapore',
        Key: 'brands/1/k.png',
        Method: 'PUT',
        Sign: true,
        Protocol: 'https:',
        Expires: 600,
      }),
      expect.any(Function),
    );
  });
});
