import { Column, Entity, Index } from 'typeorm';
import { AuditedEntity } from '../../../common/entities/base.entity.js';

// Katalog model AI yang dikelola admin. Dipakai oleh pool job (ai_jobs) sebagai sumber harga,
// kapabilitas, dan kuota. Tidak merekam job itu sendiri — hanya metadata & kebijakan.
@Entity({ name: 'ai_models' })
export class AiModelEntity extends AuditedEntity {
  // identifier unik di provider, mis. "sdxl", "flux-schnell", "gpt-4"
  @Index({ unique: true, where: '"deleted_at" IS NULL' })
  @Column({ type: 'varchar', length: 100 })
  modelId: string;

  @Column({ type: 'varchar', length: 100 })
  displayName: string;

  // "replicate", "openai", "anthropic", "groq"
  @Column({ type: 'varchar', length: 50 })
  provider: string;

  // "image_generation", "caption", "sentiment", "background_removal"
  @Column({ name: 'use_case', type: 'varchar', length: 50 })
  useCase: string;

  // biaya dibayar admin ke provider per 1K token / 1 image (satuan sesuai provider)
  @Column({ name: 'cost_per_1k', type: 'decimal', precision: 10, scale: 4, default: 0 })
  costPer1k: string;

  // kap pengeluaran bulanan (USD). null = tanpa batas.
  @Column({ name: 'monthly_cap_usd', type: 'decimal', precision: 10, scale: 2, nullable: true })
  monthlyCapUsd: string | null;

  @Column({ name: 'is_enabled', type: 'boolean', default: true })
  isEnabled: boolean;

  // Jadikan default untuk useCase ini. Hanya satu yang true per useCase (dijaga service).
  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}
