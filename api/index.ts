import 'reflect-metadata';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { configureApp } from '../dist/app.setup.js';

type ExpressHandler = (req: IncomingMessage, res: ServerResponse) => void;

let cachedHandler: Promise<ExpressHandler> | null = null;

import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
try {
  console.log('TEST PG LOAD:', Object.keys(req('pg')));
} catch (err) {
  console.error('REAL PG ERROR:', err);
}

async function createHandler(): Promise<ExpressHandler> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  await app.init();
  return app.getHttpAdapter().getInstance() as ExpressHandler;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!cachedHandler) {
    cachedHandler = createHandler().catch((error) => {
      cachedHandler = null;
      throw error;
    });
  }
  const server = await cachedHandler;
  return server(req, res);
}
