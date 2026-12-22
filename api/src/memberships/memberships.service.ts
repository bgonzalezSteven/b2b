import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMembershipDto } from './dto/create-membership.dto';
import { QueryMembershipDto } from './dto/query-membership.dto';
import { UpdateMembershipDto } from './dto/update-membership.dto';

export interface MembershipResponse {
  id: string;
  name: string;
  description: string | null;
  price: number;
  maxUsers: number;
  hasKitchen: boolean;
  hasInventory: boolean;
  isActive: boolean;
  tenantsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const MEMBERSHIP_SELECT = {
  id: true,
  name: true,
  description: true,
  price: true,
  maxUsers: true,
  hasKitchen: true,
  hasInventory: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      tenants: true,
    },
  },
} as const;

type SelectedMembership = Prisma.MembershipGetPayload<{
  select: typeof MEMBERSHIP_SELECT;
}>;

@Injectable()
export class MembershipsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapMembership(record: SelectedMembership): MembershipResponse {
    return {
      id: record.id,
      name: record.name,
      description: record.description,
      price: Number(record.price),
      maxUsers: record.maxUsers,
      hasKitchen: record.hasKitchen,
      hasInventory: record.hasInventory,
      isActive: record.isActive,
      tenantsCount: record._count.tenants,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  private async ensureUniqueName(
    name: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.prisma.membership.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        `Ya existe una membresía registrada con el nombre "${name}"`,
      );
    }
  }

  private async findRecordOrFail(id: string): Promise<SelectedMembership> {
    const membership = await this.prisma.membership.findUnique({
      where: { id },
      select: MEMBERSHIP_SELECT,
    });

    if (!membership) {
      throw new NotFoundException('Membresía no encontrada');
    }

    return membership;
  }

  async findAll(query: QueryMembershipDto): Promise<MembershipResponse[]> {
    const where: Prisma.MembershipWhereInput = {
      ...(typeof query.isActive === 'boolean'
        ? { isActive: query.isActive }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const records = await this.prisma.membership.findMany({
      where,
      select: MEMBERSHIP_SELECT,
      orderBy: [{ price: 'asc' }, { createdAt: 'desc' }],
    });

    return records.map((record) => this.mapMembership(record));
  }

  async findOne(id: string): Promise<MembershipResponse> {
    const record = await this.findRecordOrFail(id);
    return this.mapMembership(record);
  }

  async create(dto: CreateMembershipDto): Promise<MembershipResponse> {
    await this.ensureUniqueName(dto.name);

    const created = await this.prisma.membership.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        price: dto.price,
        maxUsers: dto.maxUsers,
        hasKitchen: dto.hasKitchen ?? false,
        hasInventory: dto.hasInventory ?? false,
        isActive: dto.isActive ?? true,
      },
      select: MEMBERSHIP_SELECT,
    });

    return this.mapMembership(created);
  }

  async update(
    id: string,
    dto: UpdateMembershipDto,
  ): Promise<MembershipResponse> {
    await this.findRecordOrFail(id);

    if (dto.name) {
      await this.ensureUniqueName(dto.name, id);
    }

    const updated = await this.prisma.membership.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description || null }
          : {}),
        ...(dto.price !== undefined ? { price: dto.price } : {}),
        ...(dto.maxUsers !== undefined ? { maxUsers: dto.maxUsers } : {}),
        ...(dto.hasKitchen !== undefined ? { hasKitchen: dto.hasKitchen } : {}),
        ...(dto.hasInventory !== undefined
          ? { hasInventory: dto.hasInventory }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      select: MEMBERSHIP_SELECT,
    });

    return this.mapMembership(updated);
  }

  async remove(id: string): Promise<{ message: string }> {
    const existing = await this.findRecordOrFail(id);

    if (existing._count.tenants > 0) {
      throw new ConflictException(
        'No se puede eliminar una membresía con negocios asociados; desactívala en su lugar',
      );
    }

    await this.prisma.membership.delete({ where: { id } });
    return { message: 'Membresía eliminada correctamente' };
  }
}
