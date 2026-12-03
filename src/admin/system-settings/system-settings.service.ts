import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SystemSetting } from './entities/system-setting.entity.js';
import { UpsertSystemSettingDto } from './dto/system-setting.dto.js';

@Injectable()
export class SystemSettingsService {
  constructor(
    @InjectRepository(SystemSetting)
    private readonly repo: Repository<SystemSetting>,
  ) {}

  findAll() {
    return this.repo.find({ order: { key: 'ASC' } });
  }

  async findByKey(key: string) {
    const row = await this.repo.findOne({ where: { key } });
    if (!row) throw new NotFoundException(`Setting '${key}' belum di-set`);
    return row;
  }

  // Upsert by key: pakai untuk maintenance_mode, backup.schedule, dll.
  async upsert(adminId: string, dto: UpsertSystemSettingDto) {
    const existing = await this.repo.findOne({ where: { key: dto.key } });
    if (existing) {
      existing.value = dto.value;
      if (dto.description !== undefined) existing.description = dto.description;
      existing.updatedBy = adminId;
      return this.repo.save(existing);
    }
    return this.repo.save(
      this.repo.create({
        key: dto.key,
        value: dto.value,
        description: dto.description ?? null,
        createdBy: adminId,
        updatedBy: adminId,
      }),
    );
  }

  async remove(key: string) {
    const row = await this.findByKey(key);
    await this.repo.softRemove(row);
    return { ok: true };
  }
}
