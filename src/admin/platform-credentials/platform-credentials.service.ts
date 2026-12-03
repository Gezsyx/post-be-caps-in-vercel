import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlatformCredential } from './entities/platform-credential.entity.js';
import {
  CreatePlatformCredentialDto,
  RotatePlatformCredentialDto,
  UpdatePlatformCredentialDto,
} from './dto/platform-credential.dto.js';

@Injectable()
export class PlatformCredentialsService {
  constructor(
    @InjectRepository(PlatformCredential)
    private readonly repo: Repository<PlatformCredential>,
  ) {}

  findAll() {
    return this.repo.find({ order: { platform: 'ASC', environment: 'ASC' } });
  }

  async findOne(id: string) {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Credential tidak ditemukan');
    return row;
  }

  create(adminId: string, dto: CreatePlatformCredentialDto) {
    const row = this.repo.create({
      ...dto,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      createdBy: adminId,
      updatedBy: adminId,
    });
    return this.repo.save(row);
  }

  async update(id: string, adminId: string, dto: UpdatePlatformCredentialDto) {
    const row = await this.findOne(id);
    Object.assign(row, dto, {
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : row.expiresAt,
      updatedBy: adminId,
    });
    return this.repo.save(row);
  }

  async rotate(id: string, adminId: string, dto: RotatePlatformCredentialDto) {
    const row = await this.findOne(id);
    row.secretRef = dto.secretRef;
    row.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
    row.lastRotatedAt = new Date();
    row.updatedBy = adminId;
    return this.repo.save(row);
  }

  async remove(id: string) {
    const row = await this.findOne(id);
    await this.repo.softRemove(row);
    return { ok: true };
  }
}
