import { Column, Entity } from 'typeorm';
import { AuditedEntity } from '../../../common/entities/base.entity.js';
import { AlertChannel, RuleState } from '../../../common/enums.js';

// Rule alert admin — BERBEDA dari tabel notifications (inbox per user).
// Dipicu oleh event sistem (ai_job.failed, token.expiring, publish.failed, dsb)
// dan dikirim ke channel admin (Slack/email/webhook).
@Entity({ name: 'alert_rules' })
export class AlertRule extends AuditedEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  // event key, mis. "ai_job.failed", "token.expiring"
  @Column({ type: 'varchar', length: 80 })
  event: string;

  // ekspresi kondisi sederhana, mis. "retry_count >= 2"
  @Column({ type: 'varchar', length: 255, nullable: true })
  condition: string | null;

  // menit; event identik yang jatuh dalam jendela ini dilebur jadi satu alert
  @Column({ name: 'debounce_minutes', type: 'int', default: 0 })
  debounceMinutes: number;

  // "low" | "medium" | "high" | "critical"
  @Column({ type: 'varchar', length: 20, default: 'medium' })
  priority: string;

  @Column({ type: 'enum', enum: AlertChannel })
  channel: AlertChannel;

  // target channel: slack channel id / email / webhook url / null untuk inapp
  @Column({ type: 'varchar', length: 255, nullable: true })
  target: string | null;

  // uuid user admin yang akan diping
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  recipients: string[];

  @Column({ type: 'enum', enum: RuleState, default: RuleState.DRAFT })
  state: RuleState;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}
