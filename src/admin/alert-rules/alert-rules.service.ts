import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertRule } from './entities/alert-rule.entity.js';
import { CreateAlertRuleDto, UpdateAlertRuleDto } from './dto/alert-rule.dto.js';

@Injectable()
export class AlertRulesService {
  constructor(
    @InjectRepository(AlertRule)
    private readonly repo: Repository<AlertRule>,
  ) {}

  findAll() {
    return this.repo.find({ order: { event: 'ASC', name: 'ASC' } });
  }

  async findOne(id: string) {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Alert rule tidak ditemukan');
    return row;
  }

  create(adminId: string, dto: CreateAlertRuleDto) {
    const row = this.repo.create({ ...dto, createdBy: adminId, updatedBy: adminId });
    return this.repo.save(row);
  }

  async update(id: string, adminId: string, dto: UpdateAlertRuleDto) {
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
