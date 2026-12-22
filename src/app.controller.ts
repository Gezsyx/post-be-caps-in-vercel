
import { Public } from './common/decorators/public.decorator.js';
import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Controller()
export class AppController {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  @Public()
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'vibr-api',
      time: new Date().toISOString(),
    };
  }

  @Public()
  @Get('health/db')
  async checkDatabase() {
    try {
      const result = await this.dataSource.query(`
        SELECT
          1 AS connection_test,
          current_database() AS database_name,
          current_timestamp AS database_time
      `);

      return {
        success: true,
        statusCode: 200,
        message: 'Database connection successful',
        data: {
          status: 'connected',
          database: 'postgresql',
          databaseName: result[0].database_name,
          databaseTime: result[0].database_time,
          environment: process.env.NODE_ENV,
        },
      };
    } catch (error) {
      console.error('[Database Health Check]', error);

      throw new ServiceUnavailableException({
        success: false,
        statusCode: 503,
        message: 'Database connection failed',
        data: {
          status: 'disconnected',
        },
      });
    }
  }
}
