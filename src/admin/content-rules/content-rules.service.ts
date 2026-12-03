import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContentRule } from './entities/content-rule.entity.js';
import { CreateContentRuleDto, UpdateContentRuleDto } from './dto/content-rule.dto.js';

@Injectable()
export class ContentRulesService {
  constructor(
    @InjectRepository(ContentRule)
    private readonly repo: Repository<ContentRule>,
  ) {}

  findAll() {
    return this.repo.find({ order: { priority: 'ASC', name: 'ASC' } });
  }

  async findOne(id: string) {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Rule tidak ditemukan');
    return row;
  }

  create(adminId: string, dto: CreateContentRuleDto) {
    const row = this.repo.create({ ...dto, createdBy: adminId, updatedBy: adminId });
    return this.repo.save(row);
  }

  async update(id: string, adminId: string, dto: UpdateContentRuleDto) {
    const row = await this.findOne(id);
    Object.assign(row, dto, { updatedBy: adminId });
    return this.repo.save(row);
  }

  async remove(id: string) {
    const row = await this.findOne(id);
    await this.repo.softRemove(row);
    return { ok: true };
  }
}
