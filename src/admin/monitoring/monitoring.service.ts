import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, In, IsNull, Repository } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Brand } from '../../brands/entities/brand.entity.js';
import { SocialAccount } from '../../social-accounts/entities/social-account.entity.js';
import { PublishedPost } from '../../published-posts/entities/published-post.entity.js';
import { PostSchedule } from '../../post-schedules/entities/post-schedule.entity.js';
import { AiJob } from '../../ai-jobs/entities/ai-job.entity.js';
import { Comment } from '../../comments/entities/comment.entity.js';
import { CommentLabel } from '../../comments/entities/comment-label.entity.js';
import { ActivityLog } from '../../activity-logs/entities/activity-log.entity.js';
import { UserRole, UserStatus } from '../../common/enums.js';
import { hashPassword } from '../../common/utils/password.js';
import { InviteAdminDto, PaginationQueryDto, UpdateUserAdminDto } from './dto/query.dto.js';

function paginate<T>(rows: T[], total: number, page = 1, limit = 50) {
  return { items: rows, total, page, limit, pages: Math.ceil(total / limit) || 1 };
}

@Injectable()
export class MonitoringService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Brand) private readonly brands: Repository<Brand>,
    @InjectRepository(SocialAccount) private readonly accounts: Repository<SocialAccount>,
    @InjectRepository(PublishedPost) private readonly posts: Repository<PublishedPost>,
    @InjectRepository(PostSchedule) private readonly schedules: Repository<PostSchedule>,
    @InjectRepository(AiJob) private readonly aiJobs: Repository<AiJob>,
    @InjectRepository(Comment) private readonly comments: Repository<Comment>,
    @InjectRepository(CommentLabel) private readonly commentLabels: Repository<CommentLabel>,
    @InjectRepository(ActivityLog) private readonly logs: Repository<ActivityLog>,
  ) {}

  // ---------- USERS ----------
  async listUsers(q: PaginationQueryDto) {
    const where = q.search
      ? [{ name: ILike(`%${q.search}%`) }, { email: ILike(`%${q.search}%`) }]
      : undefined;
    const [items, total] = await this.users.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: ((q.page ?? 1) - 1) * (q.limit ?? 50),
      take: q.limit ?? 50,
    });
    return paginate(items, total, q.page, q.limit);
  }

  async updateUser(id: string, dto: UpdateUserAdminDto) {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User tidak ditemukan');
    Object.assign(user, dto);
    return this.users.save(user);
  }

  async removeUser(id: string) {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User tidak ditemukan');
    await this.users.softRemove(user);
    return { ok: true };
  }

  async inviteAdmin(dto: InviteAdminDto) {
    const email = dto.email.toLowerCase();
    const exists = await this.users.findOne({ where: { email }, withDeleted: true });
    if (exists) throw new ConflictException('Email sudah terdaftar');
    if (!dto.password || dto.password.length < 8) {
      throw new BadRequestException('Password admin minimal 8 karakter');
    }
    const user = this.users.create({
      name: dto.name, email,
      passwordHash: await hashPassword(dto.password),
      role: dto.role ?? UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      authProvider: 'local',
    });
    const saved = await this.users.save(user);
    const { passwordHash, ...safe } = saved as User & { passwordHash?: string };
    return safe;
  }

  async getUser(id: string) {
    const user = await this.users.findOne({ where: { id }, relations: { brands: true } });
    if (!user) throw new NotFoundException('User tidak ditemukan');
    return user;
  }

  // ---------- BRANDS ----------
  async listBrands(q: PaginationQueryDto) {
    const qb = this.brands.createQueryBuilder('b')
      .leftJoinAndSelect('b.user', 'owner')
      .orderBy('b.createdAt', 'DESC')
      .skip(((q.page ?? 1) - 1) * (q.limit ?? 50))
      .take(q.limit ?? 50);
    if (q.search) {
      qb.where('b.name ILIKE :s OR owner.name ILIKE :s OR b.industry ILIKE :s', { s: `%${q.search}%` });
    }
    const [items, total] = await qb.getManyAndCount();
    return paginate(items, total, q.page, q.limit);
  }

  async getBrand(id: string) {
    const brand = await this.brands.createQueryBuilder('b')
      .leftJoinAndSelect('b.user', 'owner')
      .leftJoinAndSelect('b.socialAccounts', 'socialAccounts')
      .where('b.id = :id', { id })
      .getOne();
    if (!brand) throw new NotFoundException('Brand tidak ditemukan');
    const [posts, aiJobs] = await Promise.all([
      this.schedules.count({ where: { brandId: id } }),
      this.aiJobs.count({ where: { brandId: id } }),
    ]);
    return { ...brand, counts: { posts, aiJobs } };
  }

  // ---------- SOCIAL ACCOUNTS ----------
  async listSocialAccounts(q: PaginationQueryDto) {
    const qb = this.accounts.createQueryBuilder('a')
      .leftJoinAndSelect('a.brand', 'brand')
      .leftJoinAndSelect('brand.user', 'owner')
      .orderBy('a.createdAt', 'DESC')
      .skip(((q.page ?? 1) - 1) * (q.limit ?? 50))
      .take(q.limit ?? 50);
    if (q.search) {
      qb.where('a.accountName ILIKE :s OR brand.name ILIKE :s OR owner.name ILIKE :s', { s: `%${q.search}%` });
    }
    const [items, total] = await qb.getManyAndCount();
    return paginate(items, total, q.page, q.limit);
  }

  // ---------- POSTS ----------
  async listPosts(q: PaginationQueryDto) {
    // Pakai schedule sebagai sumber supaya status (draft/scheduled/published/failed) ikut
    const qb = this.schedules.createQueryBuilder('s')
      .leftJoinAndSelect('s.brand', 'brand')
      .leftJoinAndSelect('brand.user', 'owner')
      .leftJoinAndSelect('s.socialAccount', 'account')
      .leftJoinAndSelect('s.publishedPost', 'pub')
      .orderBy('s.createdAt', 'DESC')
      .skip(((q.page ?? 1) - 1) * (q.limit ?? 50))
      .take(q.limit ?? 50);
    if (q.search) {
      qb.where('s.title ILIKE :s OR brand.name ILIKE :s', { s: `%${q.search}%` });
    }
    const [items, total] = await qb.getManyAndCount();
    return paginate(items, total, q.page, q.limit);
  }

  async getPost(id: string) {
    const post = await this.schedules.createQueryBuilder('s')
      .leftJoinAndSelect('s.brand', 'brand')
      .leftJoinAndSelect('brand.user', 'owner')
      .leftJoinAndSelect('s.socialAccount', 'account')
      .leftJoinAndSelect('s.publishedPost', 'pub')
      .leftJoinAndSelect('pub.comments', 'comments')
      .where('s.id = :id', { id })
      .getOne();
    if (!post) throw new NotFoundException('Post tidak ditemukan');
    return post;
  }

  // ---------- AI JOBS ----------
  async listAiJobs(q: PaginationQueryDto) {
    const qb = this.aiJobs.createQueryBuilder('j')
      .leftJoinAndSelect('j.brand', 'brand')
      .orderBy('j.createdAt', 'DESC')
      .skip(((q.page ?? 1) - 1) * (q.limit ?? 50))
      .take(q.limit ?? 50);
    if (q.search) {
      qb.where('brand.name ILIKE :s OR j.model ILIKE :s', { s: `%${q.search}%` });
    }
    const [items, total] = await qb.getManyAndCount();
    return paginate(items, total, q.page, q.limit);
  }

  // ---------- COMMENTS ----------
  async listComments(q: PaginationQueryDto) {
    const qb = this.comments.createQueryBuilder('c')
      .leftJoinAndSelect('c.label', 'label')
      .leftJoinAndSelect('c.publishedPost', 'pub')
      .leftJoinAndSelect('pub.schedule', 'sch')
      .leftJoinAndSelect('sch.brand', 'brand')
      .leftJoinAndSelect('sch.socialAccount', 'account')
      .orderBy('c.commentedAt', 'DESC')
      .skip(((q.page ?? 1) - 1) * (q.limit ?? 50))
      .take(q.limit ?? 50);
    if (q.search) {
      qb.where('c.authorName ILIKE :s OR c.message ILIKE :s OR brand.name ILIKE :s', { s: `%${q.search}%` });
    }
    const [items, total] = await qb.getManyAndCount();
    return paginate(items, total, q.page, q.limit);
  }

  async getComment(id: string) {
    const c = await this.comments.createQueryBuilder('c')
      .leftJoinAndSelect('c.label', 'label')
      .leftJoinAndSelect('c.replies', 'replies')
      .leftJoinAndSelect('c.publishedPost', 'pub')
      .leftJoinAndSelect('pub.schedule', 'sch')
      .leftJoinAndSelect('sch.brand', 'brand')
      .leftJoinAndSelect('sch.socialAccount', 'account')
      .where('c.id = :id', { id })
      .getOne();
    if (!c) throw new NotFoundException('Comment tidak ditemukan');
    return c;
  }

  async resolveComment(id: string, resolved: boolean) {
    const c = await this.comments.findOne({ where: { id } });
    if (!c) throw new NotFoundException('Comment tidak ditemukan');
    c.resolved = resolved;
    return this.comments.save(c);
  }

  // ---------- ACTIVITY LOGS ----------
  async listActivityLogs(q: PaginationQueryDto) {
    const qb = this.logs.createQueryBuilder('l')
      .leftJoinAndSelect('l.user', 'u')
      .orderBy('l.createdAt', 'DESC')
      .skip(((q.page ?? 1) - 1) * (q.limit ?? 50))
      .take(q.limit ?? 50);
    if (q.search) {
      qb.where('l.action ILIKE :s OR l.entity ILIKE :s OR u.name ILIKE :s', { s: `%${q.search}%` });
    }
    const [items, total] = await qb.getManyAndCount();
    return paginate(items, total, q.page, q.limit);
  }

  // ---------- ANALYTICS ----------
  async analytics() {
    const [
      publishedPosts, scheduledPosts, failedPosts, draftPosts,
      totalComments, positiveComments, negativeComments,
      totalBrands, totalSocial,
    ] = await Promise.all([
      this.schedules.count({ where: { status: 'published' as never } }),
      this.schedules.count({ where: { status: 'scheduled' as never } }),
      this.schedules.count({ where: { status: 'failed' as never } }),
      this.schedules.count({ where: { status: 'draft' as never } }),
      this.comments.count(),
      this.commentLabels.count({ where: { label: 'positive' as never } }),
      this.commentLabels.count({ where: { label: 'negative' as never } }),
      this.brands.count(),
      this.accounts.count(),
    ]);

    // Posts per platform via schedule.socialAccount
    const perPlatform = await this.schedules.createQueryBuilder('s')
      .leftJoin('s.socialAccount', 'a')
      .select('a.platform', 'platform')
      .addSelect('COUNT(s.id)', 'count')
      .where('s.status = :st', { st: 'published' })
      .groupBy('a.platform')
      .getRawMany<{ platform: string; count: string }>();

    // Top brands by published post count
    const topBrands = await this.schedules.createQueryBuilder('s')
      .leftJoin('s.brand', 'b')
      .select('b.id', 'id')
      .addSelect('b.name', 'name')
      .addSelect('COUNT(s.id)', 'posts')
      .where('s.status = :st', { st: 'published' })
      .groupBy('b.id').addGroupBy('b.name')
      .orderBy('"posts"', 'DESC')
      .limit(5)
      .getRawMany<{ id: string; name: string; posts: string }>();

    const engagementRate = totalComments
      ? Math.round((positiveComments / totalComments) * 10000) / 100
      : 0;

    return {
      totals: {
        publishedPosts, scheduledPosts, failedPosts, draftPosts,
        totalComments, positiveComments, negativeComments,
        totalBrands, totalSocial,
        engagementRate,
      },
      perPlatform: perPlatform.map((p) => ({ platform: p.platform ?? 'unknown', count: Number(p.count) })),
      topBrands: topBrands.map((b) => ({ id: b.id, name: b.name, posts: Number(b.posts) })),
    };
  }

  // ---------- DASHBOARD ----------
  async dashboard() {
    const [userCount, brandCount, postCount, aiJobCount, socialCount, commentCount] = await Promise.all([
      this.users.count(),
      this.brands.count(),
      this.posts.count(),
      this.aiJobs.count(),
      this.accounts.count(),
      this.comments.count(),
    ]);
    const recentLogs = await this.logs.find({
      order: { createdAt: 'DESC' },
      take: 10,
      relations: { user: true },
    });
    const activeUsers = await this.users.count({ where: { status: UserStatus.ACTIVE, deletedAt: IsNull() } });
    return {
      counts: {
        users: userCount, activeUsers,
        brands: brandCount, posts: postCount,
        aiJobs: aiJobCount, socialAccounts: socialCount,
        comments: commentCount,
      },
      recentActivity: recentLogs,
    };
  }
}
