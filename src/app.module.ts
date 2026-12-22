import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import Joi from 'joi';
import { AppController } from './app.controller.js';
import { SimpleLoggerMiddleware } from './middlewares/simple-logger/simple-logger.middleware.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { BrandsModule } from './brands/brands.module.js';
import { SocialAccountsModule } from './social-accounts/social-accounts.module.js';
import { CanvaAccountsModule } from './canva-accounts/canva-accounts.module.js';
import { MediaModule } from './media/media.module.js';
import { CaptionsModule } from './captions/captions.module.js';
import { AiJobsModule } from './ai-jobs/ai-jobs.module.js';
import { PostSchedulesModule } from './post-schedules/post-schedules.module.js';
import { PublishedPostsModule } from './published-posts/published-posts.module.js';
import { InsightsModule } from './insights/insights.module.js';
import { CommentsModule } from './comments/comments.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { ActivityLogsModule } from './activity-logs/activity-logs.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { AiModelsModule } from './admin/ai-models/ai-models.module.js';
import { PlatformCredentialsModule } from './admin/platform-credentials/platform-credentials.module.js';
import { ContentRulesModule } from './admin/content-rules/content-rules.module.js';
import { AlertRulesModule } from './admin/alert-rules/alert-rules.module.js';
import { FeatureFlagsModule } from './admin/feature-flags/feature-flags.module.js';
import { SystemSettingsModule } from './admin/system-settings/system-settings.module.js';
import { MonitoringModule } from './admin/monitoring/monitoring.module.js';
import { CanvaModule } from './canva/canva.module.js';
import { GeminiModule } from './gemini/gemini.module.js';
import { GeneratorModule } from './generator/generator.module.js';
import { StorageModule } from './storage/storage.module.js';
import pg from 'pg';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        PORT: Joi.number().default(3000),
        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),
        DATABASE_URL: Joi.string().uri().allow('').optional(),
        DB_HOST: Joi.string().when('DATABASE_URL', {
          is: Joi.string().min(1).required(),
          then: Joi.string().allow('').optional(),
          otherwise: Joi.string().required(),
        }),
        DB_PORT: Joi.number().default(5432),
        DB_USER: Joi.string().when('DATABASE_URL', {
          is: Joi.string().min(1).required(),
          then: Joi.string().allow('').optional(),
          otherwise: Joi.string().required(),
        }),
        DB_PASSWORD: Joi.string().when('DATABASE_URL', {
          is: Joi.string().min(1).required(),
          then: Joi.string().allow('').optional(),
          otherwise: Joi.string().required(),
        }),
        DB_DATABASE: Joi.string().when('DATABASE_URL', {
          is: Joi.string().min(1).required(),
          then: Joi.string().allow('').optional(),
          otherwise: Joi.string().required(),
        }),
        DB_SSL: Joi.boolean().default(false),
        DB_SSL_REJECT_UNAUTHORIZED: Joi.boolean().default(true),
        CORS_ORIGINS: Joi.string().allow('').optional(),
        CRON_SECRET: Joi.string().allow('').optional(),
        JWT_SECRET: Joi.string().min(32).required(),
        JWT_EXPIRES_IN: Joi.string().default('7d'),
        // Web Client ID Google (audience untuk verifikasi ID token); kosong = login Google nonaktif
        GOOGLE_CLIENT_ID: Joi.string().allow('').optional(),
        // basis URL publik object storage; URL media = STORAGE_BASE_URL + storage_key
        STORAGE_BASE_URL: Joi.string()
          .uri()
          .default('http://localhost:3000/files'),
        // Tencent Cloud COS (kredensial hanya di sisi server, jangan dibundel ke Flutter)
        COS_SECRET_ID: Joi.string().allow('').optional(),
        COS_SECRET_KEY: Joi.string().allow('').optional(),
        COS_BUCKET: Joi.string().allow('').optional(),
        COS_REGION: Joi.string().allow('').optional(),
        COS_URL_EXPIRES_SECONDS: Joi.number()
          .integer()
          .min(60)
          .max(86400)
          .default(900),
        // job yang mem-publish post terjadwal yang sudah jatuh tempo
        SCHEDULER_ENABLED: Joi.boolean().default(true),
        SCHEDULER_INTERVAL_MS: Joi.number().min(1000).default(30000),
        SCHEDULER_BATCH_SIZE: Joi.number().min(1).max(200).default(20),
        // Canva OAuth + MCP (fitur generator AI). Kosong = fitur generator nonaktif saat runtime.
        CANVA_CLIENT_ID: Joi.string().allow('').optional(),
        CANVA_CLIENT_SECRET: Joi.string().allow('').optional(),
        CANVA_REDIRECT_URI: Joi.string().uri().allow('').optional(),
        CANVA_OAUTH_SUCCESS_REDIRECT: Joi.string().allow('').optional(),
        CANVA_MCP_URL: Joi.string()
          .uri()
          .default('https://api.canva.com/connect/v1/mcp'),
        // AES-256-GCM 32-byte key untuk enkripsi Canva token + continuation token. 64 hex chars.
        TOKEN_ENCRYPTION_KEY: Joi.string()
          .pattern(/^[0-9a-fA-F]{64}$/)
          .allow('')
          .optional(),
        // Gemini (prompt → DesignSpec). Kosong = fitur generator AI nonaktif.
        GEMINI_API_KEY: Joi.string().allow('').optional(),
        GEMINI_MODEL: Joi.string().default('gemini-2.5-flash'),
        FRONTEND_URL: Joi.string().uri().default('http://localhost:5173'),
      }),
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL')?.trim();

        const useSsl =
          configService.get<boolean>('DB_SSL') ||
          Boolean(
            databaseUrl &&
            /[?&]sslmode=(require|verify-full|verify-ca)/i.test(databaseUrl),
          );

        const ssl = useSsl
          ? {
              rejectUnauthorized:
                configService.get<boolean>('DB_SSL_REJECT_UNAUTHORIZED') ??
                true,
            }
          : false;

        const connection = databaseUrl
          ? { url: databaseUrl }
          : {
              host: configService.get<string>('DB_HOST'),
              port: configService.get<number>('DB_PORT'),
              username: configService.get<string>('DB_USER'),
              password: configService.get<string>('DB_PASSWORD'),
              database: configService.get<string>('DB_DATABASE'),
            };

        return {
          type: 'postgres' as const,
          driver: pg,
          ...connection,
          ssl,
          autoLoadEntities: true,
          synchronize: configService.get<string>('NODE_ENV') === 'development',
        };
      },
    }),

    AuthModule,
    UsersModule,
    BrandsModule,
    SocialAccountsModule,
    CanvaAccountsModule,
    MediaModule,
    CaptionsModule,
    AiJobsModule,
    PostSchedulesModule,
    PublishedPostsModule,
    InsightsModule,
    CommentsModule,
    NotificationsModule,
    ActivityLogsModule,
    DashboardModule,
    AiModelsModule,
    PlatformCredentialsModule,
    ContentRulesModule,
    AlertRulesModule,
    FeatureFlagsModule,
    SystemSettingsModule,
    MonitoringModule,
    CanvaModule,
    GeminiModule,
    GeneratorModule,
    StorageModule,
  ],
  controllers: [AppController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SimpleLoggerMiddleware).forRoutes('*');
  }
}
