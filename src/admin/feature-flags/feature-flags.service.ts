import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FeatureFlag } from './entities/feature-flag.entity.js';
import { CreateFeatureFlagDto, UpdateFeatureFlagDto } from './dto/feature-flag.dto.js';
import { FeatureFlagState } from '../../common/enums.js';

@Injectable()
export class FeatureFlagsService {
  constructor(
    @InjectRepository(FeatureFlag)
    private readonly repo: Repository<FeatureFlag>,
  ) {}

  findAll() {
    return this.repo.find({ order: { key: 'ASC' } });
  }

  async findOne(id: string) {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Flag tidak ditemukan');
    return row;
  }

  async create(adminId: string, dto: CreateFeatureFlagDto) {
    const exists = await this.repo.findOne({ where: { key: dto.key } });
    if (exists) throw new ConflictException('key sudah terdaftar');
    const row = this.repo.create({ ...dto, createdBy: adminId, updatedBy: adminId });
    return this.repo.save(row);
  }

  async update(id: string, adminId: string, dto: UpdateFeatureFlagDto) {
    const row = await this.findOne(id);
    Object.assign(row, dto, { updatedBy: adminId });
    return this.repo.save(row);
  }

  // Kill switch cepat: langsung OFF tanpa ubah rolloutPercent / audience.
  async kill(id: string, adminId: string) {
    const row = await this.findOne(id);
    row.state = FeatureFlagState.OFF;
    row.updatedBy = adminId;
    return this.repo.save(row);
  }

  async remove(id: string) {
    const row = await this.findOne(id);
    await this.repo.softRemove(row);
    return { ok: true };
  }
}
