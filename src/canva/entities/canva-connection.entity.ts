import { Column, Entity, Index } from 'typeorm';
import { AppBaseEntity } from '../../common/entities/base.entity.js';

// Koneksi Canva per user: token terenkripsi, expires_at, scope.
// Dipisah dari canva_accounts/oauth_tokens karena butuh enkripsi dan skema spesifik Canva.
@Entity({ name: 'canva_connections' })
@Index(['userId'], { unique: true, where: '"deleted_at" IS NULL' })
export class CanvaConnection extends AppBaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'access_token_encrypted', type: 'text', select: false })
  accessTokenEncrypted: string;

  @Column({ name: 'refresh_token_encrypted', type: 'text', nullable: true, select: false })
  refreshTokenEncrypted: string | null;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'text', nullable: true })
  scope: string | null;
}
