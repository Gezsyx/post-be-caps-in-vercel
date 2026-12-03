import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiModelEntity } from './entities/ai-model.entity.js';
import { CreateAiModelDto, UpdateAiModelDto } from './dto/ai-model.dto.js';

@Injectable()
export class AiModelsService {
  constructor(
    @InjectRepository(AiModelEntity)
    private readonly repo: Repository<AiModelEntity>,
  ) {}

  findAll() {
    return this.repo.find({ order: { useCase: 'ASC', displayName: 'ASC' } });
  }

  async findOne(id: string) {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Model tidak ditemukan');
    return row;
  }

  async create(adminId: string, dto: CreateAiModelDto) {
    const exists = await this.repo.findOne({ where: { modelId: dto.modelId } });
    if (exists) throw new ConflictException('modelId sudah terdaftar');

    const row = this.repo.create({ ...dto, createdBy: adminId, updatedBy: adminId });
    const saved = await this.repo.save(row);
    if (saved.isDefault) await this.unsetOtherDefaults(saved.id, saved.useCase);
    return saved;
  }

  async update(id: string, adminId: string, dto: UpdateAiModelDto) {
    const row = await this.findOne(id);
    Object.assign(row, dto, { updatedBy: adminId });
    const saved = await this.repo.save(row);
    if (dto.isDefault) await this.unsetOtherDefaults(saved.id, saved.useCase);
    return saved;
  }

  async remove(id: string) {
    const row = await this.findOne(id);
    await this.repo.softRemove(row);
    return { ok: true };
  }

  // Jaga invariant: hanya satu model default per useCase.
  private async unsetOtherDefaults(keepId: string, useCase: string) {
    await this.repo
      .createQueryBuilder()
      .update(AiModelEntity)
      .set({ isDefault: false })
      .where('use_case = :useCase AND id != :keepId AND deleted_at IS NULL', { useCase, keepId })
      .execute();
  }
}
