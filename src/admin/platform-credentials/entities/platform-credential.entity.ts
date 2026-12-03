import { Column, Entity, Index } from 'typeorm';
import { AuditedEntity } from '../../../common/entities/base.entity.js';
import { Platform, PlatformCredentialEnv } from '../../../common/enums.js';

// App-level API credential untuk sebuah platform (Instagram Graph API dll). BERBEDA
// dari oauth_tokens (token per akun user). Yang di sini dipakai sebagai App ID /
// App Secret shared antar semua akun — kalau di-rotate akan invalidate token lama.
// Access token disimpan terenkripsi di luar (vault / KMS); tabel ini hanya menyimpan
// referensinya (secret_ref).
@Entity({ name: 'platform_credentials' })
export class PlatformCredential extends AuditedEntity {
  @Index()
  @Column({ type: 'enum', enum: Platform })
  platform: Platform;

  @Column({ type: 'enum', enum: PlatformCredentialEnv, default: PlatformCredentialEnv.PRODUCTION })
  environment: PlatformCredentialEnv;

  @Column({ name: 'label', type: 'varchar', length: 100 })
  label: string;

  @Column({ name: 'app_id', type: 'varchar', length: 255 })
  appId: string;

  // id/arn credential di vault — bukan nilai secret-nya sendiri.
  @Column({ name: 'secret_ref', type: 'varchar', length: 255 })
  secretRef: string;

  // scope OAuth yang dibawa aplikasi saat consent, mis. ["publish","insights"]
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  scopes: string[];

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ name: 'last_rotated_at', type: 'timestamptz', nullable: true })
  lastRotatedAt: Date | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
}
