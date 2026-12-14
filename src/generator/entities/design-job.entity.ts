import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

// Job generator Canva (AI prompt → create-design → polling → export). Satu baris per request.
@Entity({ name: 'design_jobs' })
@Index(['userId', 'createdAt'])
@Index(['status', 'nextPollAt'])
export class DesignJob {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column({ name: 'canva_job_id', type: 'varchar', length: 255, unique: true })
  canvaJobId: string;

  // Continuation token Canva — disimpan terenkripsi, tidak boleh dikirim ke frontend.
  @Column({ name: 'continuation_token', type: 'text', nullable: true, select: false })
  continuationToken: string | null;

  @Column({ type: 'varchar', length: 32, default: 'pending' })
  status: string;

  @Column({ type: 'text' })
  prompt: string;

  @Column({ type: 'jsonb' })
  specification: Record<string, unknown>;

  @Column({ name: 'generation_input', type: 'jsonb', nullable: true })
  generationInput: Record<string, unknown> | null;

  @Column({ name: 'design_result', type: 'jsonb', nullable: true })
  designResult: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  failure: Record<string, unknown> | null;

  @Column({ name: 'polling_wait_seconds', type: 'int', nullable: true })
  pollingWaitSeconds: number | null;

  @Column({ name: 'next_poll_at', type: 'timestamptz', nullable: true })
  nextPollAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date | null;
}
