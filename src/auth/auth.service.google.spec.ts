import { ForbiddenException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserStatus } from '../common/enums.js';
import { AuthService } from './auth.service.js';

const CLIENT_ID = 'web-client-id.apps.googleusercontent.com';

function makeService(clientId: string | undefined = CLIENT_ID) {
  const repo = {
    findOne: vi.fn(),
    save: vi.fn(async (u: any) => ({ id: 'new-id', status: UserStatus.ACTIVE, ...u })),
    create: vi.fn((u: any) => u),
    update: vi.fn(async () => undefined),
  };
  const jwt = { signAsync: vi.fn(async () => 'jwt-token') };
  const config = { get: vi.fn((key: string) => (key === 'GOOGLE_CLIENT_ID' ? clientId : undefined)) };
  const service = new AuthService(repo as any, jwt as any, config as any);
  const verifyIdToken = vi.fn();
  (service as any).googleClient = { verifyIdToken };
  return { service, repo, jwt, verifyIdToken };
}

const payload = (over: Record<string, unknown> = {}) => ({
  getPayload: () => ({
    sub: 'google-sub-1',
    email: 'Budi@Gmail.com',
    email_verified: true,
    name: 'Budi',
    picture: 'https://img/p.png',
    ...over,
  }),
});

describe('AuthService.googleLogin', () => {
  let ctx: ReturnType<typeof makeService>;
  beforeEach(() => {
    ctx = makeService();
  });

  it('503 jika GOOGLE_CLIENT_ID belum diisi', async () => {
    const c = makeService('');
    await expect(c.service.googleLogin({ idToken: 'x' })).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('401 jika token ditolak Google', async () => {
    ctx.verifyIdToken.mockRejectedValue(new Error('bad token'));
    await expect(ctx.service.googleLogin({ idToken: 'x' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('401 jika email Google belum terverifikasi', async () => {
    ctx.verifyIdToken.mockResolvedValue(payload({ email_verified: false }));
    await expect(ctx.service.googleLogin({ idToken: 'x' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('memverifikasi dengan audience = GOOGLE_CLIENT_ID', async () => {
    ctx.verifyIdToken.mockResolvedValue(payload());
    ctx.repo.findOne.mockResolvedValue(null);
    await ctx.service.googleLogin({ idToken: 'tok' });
    expect(ctx.verifyIdToken).toHaveBeenCalledWith({ idToken: 'tok', audience: CLIENT_ID });
  });

  it('pengguna baru: akun dibuat otomatis, isNewUser = true', async () => {
    ctx.verifyIdToken.mockResolvedValue(payload());
    ctx.repo.findOne.mockResolvedValue(null);
    const res = await ctx.service.googleLogin({ idToken: 'x' });
    expect(ctx.repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'budi@gmail.com',
        googleId: 'google-sub-1',
        authProvider: 'google',
        avatarUrl: 'https://img/p.png',
      }),
    );
    expect(res.isNewUser).toBe(true);
    expect(res.accessToken).toBe('jwt-token');
  });

  it('pengguna lama (sudah punya googleId): login tanpa membuat akun baru', async () => {
    ctx.verifyIdToken.mockResolvedValue(payload());
    ctx.repo.findOne.mockResolvedValue({
      id: 'u1',
      email: 'budi@gmail.com',
      googleId: 'google-sub-1',
      status: UserStatus.ACTIVE,
      deletedAt: null,
    });
    const res = await ctx.service.googleLogin({ idToken: 'x' });
    expect(ctx.repo.save).not.toHaveBeenCalled();
    expect(res.isNewUser).toBe(false);
  });

  it('akun email/password dengan email sama: googleId ditautkan, bukan akun ganda', async () => {
    ctx.verifyIdToken.mockResolvedValue(payload());
    ctx.repo.findOne.mockResolvedValue({
      id: 'u1',
      email: 'budi@gmail.com',
      googleId: null,
      status: UserStatus.ACTIVE,
      deletedAt: null,
    });
    await ctx.service.googleLogin({ idToken: 'x' });
    expect(ctx.repo.save).not.toHaveBeenCalled();
    expect(ctx.repo.update).toHaveBeenCalledWith('u1', { googleId: 'google-sub-1' });
  });

  it('403 untuk akun yang sudah dihapus', async () => {
    ctx.verifyIdToken.mockResolvedValue(payload());
    ctx.repo.findOne.mockResolvedValue({
      id: 'u1',
      googleId: 'google-sub-1',
      status: UserStatus.ACTIVE,
      deletedAt: new Date(),
    });
    await expect(ctx.service.googleLogin({ idToken: 'x' })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
