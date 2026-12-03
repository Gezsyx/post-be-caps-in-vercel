import { Column, Entity } from 'typeorm';
import { AuditedEntity } from '../../../common/entities/base.entity.js';
import { ContentRuleAction, RuleState } from '../../../common/enums.js';

// Aturan moderation konten yang dijalankan sebelum publish atau saat generate AI.
// Satu aturan = satu pattern + satu action. Semua aturan aktif dievaluasi berurutan
// berdasarkan "priority" (kecil → dulu). Kena → stop sesuai action-nya.
@Entity({ name: 'content_rules' })
export class ContentRule extends AuditedEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  // "keyword", "regex", "ai_toxicity", "ai_sentiment"
  @Column({ type: 'varchar', length: 30 })
  type: string;

  // untuk type "keyword": array lowercase; untuk "regex": satu pattern di patterns[0]
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  patterns: string[];

  // untuk type ai_*: ambang skor 0..1
  @Column({ type: 'decimal', precision: 4, scale: 3, nullable: true })
  threshold: string | null;

  @Column({ type: 'enum', enum: ContentRuleAction, default: ContentRuleAction.REVIEW })
  action: ContentRuleAction;

  @Column({ type: 'enum', enum: RuleState, default: RuleState.DRAFT })
  state: RuleState;

  @Column({ type: 'int', default: 100 })
  priority: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}
