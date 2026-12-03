import { Column, Entity, Index } from 'typeorm';
import { AuditedEntity } from '../../../common/entities/base.entity.js';

// Konfigurasi runtime global — maintenance_mode, backup_schedule, dll.
// Simpan sebagai key/value jsonb supaya fleksibel. Admin mengakses lewat key.
@Entity({ name: 'system_settings' })
export class SystemSetting extends AuditedEntity {
  @Index({ unique: true, where: '"deleted_at" IS NULL' })
  @Column({ type: 'varchar', length: 80 })
  key: string;

  @Column({ type: 'jsonb' })
  value: unknown;

  @Column({ type: 'text', nullable: true })
  description: string | null;
}
