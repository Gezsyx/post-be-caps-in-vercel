import { Module } from '@nestjs/common';
import { CosStorageService } from './cos-storage.service.js';

@Module({
  providers: [CosStorageService],
  exports: [CosStorageService],
})
export class StorageModule {}
