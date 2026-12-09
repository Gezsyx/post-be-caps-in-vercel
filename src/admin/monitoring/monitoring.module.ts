import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Brand } from '../../brands/entities/brand.entity.js';
import { SocialAccount } from '../../social-accounts/entities/social-account.entity.js';
import { PublishedPost } from '../../published-posts/entities/published-post.entity.js';
import { PostSchedule } from '../../post-schedules/entities/post-schedule.entity.js';
import { AiJob } from '../../ai-jobs/entities/ai-job.entity.js';
import { Comment } from '../../comments/entities/comment.entity.js';
import { CommentLabel } from '../../comments/entities/comment-label.entity.js';
import { ActivityLog } from '../../activity-logs/entities/activity-log.entity.js';
import { MonitoringController } from './monitoring.controller.js';
import { MonitoringService } from './monitoring.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User, Brand, SocialAccount, PublishedPost, PostSchedule,
      AiJob, Comment, CommentLabel, ActivityLog,
    ]),
  ],
  controllers: [MonitoringController],
  providers: [MonitoringService],
})
export class MonitoringModule {}
