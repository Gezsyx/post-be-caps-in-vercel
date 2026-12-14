import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

// State + PKCE verifier untuk alur OAuth Canva. Umur pendek (5 menit), dihapus setelah dipakai.
@Entity({ name: 'oauth_states' })
@Index(['expiresAt'])
@Index(['userId'])
export class OAuthState {
  @PrimaryColumn({ type: 'varchar', length: 128 })
  state: string;

  @Column({ type: 'text' })
  verifier: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
