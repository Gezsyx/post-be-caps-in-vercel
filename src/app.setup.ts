import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TransformResponseInterceptor } from './interceptors/transform-response/transform-response.interceptor.js';
import { AllExceptionsFilter } from './filters/http-exception.filter.js';

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');

  const rawOrigins = process.env.CORS_ORIGINS?.trim();
  if (rawOrigins) {
    const origins = rawOrigins
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
    app.enableCors({ origin: origins, credentials: true });
  } else {
    app.enableCors();
  }

  // validasi global: properti di luar DTO ditolak
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalInterceptors(new TransformResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());
}
