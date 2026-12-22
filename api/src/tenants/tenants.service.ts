import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TenantStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { ROLE_TEMPLATE_KEYS } from '../common/constants/roles.constants';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTenantOnboardingDto } from './dto/create-tenant-onboarding.dto';
import { QueryTenantDto } from './dto/query-tenant.dto';
import { UpdateTenantStatusDto } from './dto/update-tenant-status.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';

export interface TenantResponse {
  id: string;
  name: string;
  email: string;
  slug: string;
  taxId: string;
  phone: string | null;
  address: string | null;
  status: TenantStatus;
  membershipId: string;
  membership: {
    id: string;
    name: string;
    price: number;
    maxUsers: number;
    hasKitchen: boolean;
    hasInventory: boolean;
    isActive: boolean;
  };
  usersCount: number;
  rolesCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TenantOnboardingResponse {
  tenant: TenantResponse;
  adminUser: {
    id: string;
    name: string;
    email: string;
    roleId: string;
  };
}

const TENANT_SELECT = {
  id: true,
  name: true,
  email: true,
  slug: true,
  taxId: true,
  phone: true,
  address: true,
  status: true,
  membershipId: true,
  createdAt: true,
  updatedAt: true,
  membership: {
    select: {
      id: true,
      name: true,
      price: true,
      maxUsers: true,
      hasKitchen: true,
      hasInventory: true,
      isActive: true,
    },
  },
  _count: {
    select: {
      users: true,
      roles: true,
    },
  },
} as const;

type SelectedTenant = Prisma.TenantGetPayload<{
  select: typeof TENANT_SELECT;
}>;

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapTenant(record: SelectedTenant): TenantResponse {
    return {
      id: record.id,
      name: record.name,
      email: record.email,
      slug: record.slug,
      taxId: record.taxId,
      phone: record.phone,
      address: record.address,
      status: record.status,
      membershipId: record.membershipId,
      membership: {
        ...record.membership,
        price: Number(record.membership.price),
      },
      usersCount: record._count.users,
      rolesCount: record._count.roles,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  private buildSlug(raw: string): string {
    const normalized = raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!normalized) {
      throw new BadRequestException(
        'No se pudo generar un slug válido a partir del nombre del negocio',
      );
    }

    return normalized;
  }

  private async ensureActiveMembership(membershipId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: { id: membershipId },
      select: {
        id: true,
        name: true,
        maxUsers: true,
        isActive: true,
      },
    });

    if (!membership) {
      throw new NotFoundException('Membresía no encontrada');
    }

    if (!membership.isActive) {
      throw new BadRequestException(
        'La membresía seleccionada se encuentra inactiva',
      );
    }

    return membership;
  }

  private async ensureUniqueTenantFields(
    email?: string,
    slug?: string,
    excludeId?: string,
  ): Promise<void> {
    if (!email && !slug) return;

    const orConditions: Prisma.TenantWhereInput[] = [];
    if (email) orConditions.push({ email });
    if (slug) orConditions.push({ slug });

    const existing = await this.prisma.tenant.findFirst({
      where: {
        OR: orConditions,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { email: true, slug: true },
    });

    if (!existing) return;

    if (email && existing.email === email) {
      throw new ConflictException(
        `Ya existe un negocio registrado con el correo "${email}"`,
      );
    }

    if (slug && existing.slug === slug) {
      throw new ConflictException(
        `Ya existe un negocio registrado con el identificador "${slug}"`,
      );
    }
  }

  private async findRecordOrFail(id: string): Promise<SelectedTenant> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      select: TENANT_SELECT,
    });

    if (!tenant) {
      throw new NotFoundException('Negocio no encontrado');
    }

    return tenant;
  }

  async findAll(query: QueryTenantDto): Promise<TenantResponse[]> {
    const where: Prisma.TenantWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.membershipId ? { membershipId: query.membershipId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
              { taxId: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const records = await this.prisma.tenant.findMany({
      where,
      select: TENANT_SELECT,
      orderBy: { createdAt: 'desc' },
    });

    return records.map((record) => this.mapTenant(record));
  }

  async findOne(id: string): Promise<TenantResponse> {
    const record = await this.findRecordOrFail(id);
    return this.mapTenant(record);
  }

  async createOnboarding(
    dto: CreateTenantOnboardingDto,
  ): Promise<TenantOnboardingResponse> {
    const slug = dto.slug ?? this.buildSlug(dto.name);

    await this.ensureActiveMembership(dto.membershipId);
    await this.ensureUniqueTenantFields(dto.email, slug);

    const existingAdminUser = await this.prisma.user.findUnique({
      where: { email: dto.adminEmail },
      select: { id: true },
    });
    if (existingAdminUser) {
      throw new ConflictException(
        `Ya existe un usuario registrado con el correo "${dto.adminEmail}"`,
      );
    }

    const templates = await this.prisma.role.findMany({
      where: { isTemplate: true, tenantId: null },
      select: {
        id: true,
        name: true,
        description: true,
        scope: true,
        isSystem: true,
        templateKey: true,
        rolePermissions: {
          select: { permissionId: true },
        },
      },
    });

    const adminTemplate = templates.find(
      (tpl) => tpl.templateKey === ROLE_TEMPLATE_KEYS.ADMIN_RESTAURANT,
    );
    if (!adminTemplate) {
      throw new InternalServerErrorException(
        'Faltan plantillas de roles en la base de datos. Ejecuta el seed primero.',
      );
    }

    const hashedPassword = await bcrypt.hash(dto.adminPassword, 10);

    return this.prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name: dto.name,
          email: dto.email,
          slug,
          taxId: dto.taxId,
          phone: dto.phone ?? null,
          address: dto.address ?? null,
          status: TenantStatus.ACTIVE,
          membershipId: dto.membershipId,
        },
        select: { id: true },
      });

      let clonedAdminRoleId: string | null = null;

      for (const tpl of templates) {
        const clonedRole = await tx.role.create({
          data: {
            name: tpl.name,
            description: tpl.description,
            scope: tpl.scope,
            isSystem: tpl.isSystem,
            isTemplate: false,
            templateKey: null,
            tenantId: tenant.id,
            ...(tpl.rolePermissions.length > 0
              ? {
                  rolePermissions: {
                    create: tpl.rolePermissions.map((rp) => ({
                      permissionId: rp.permissionId,
                    })),
                  },
                }
              : {}),
          },
          select: { id: true },
        });

        if (tpl.templateKey === ROLE_TEMPLATE_KEYS.ADMIN_RESTAURANT) {
          clonedAdminRoleId = clonedRole.id;
        }
      }

      if (!clonedAdminRoleId) {
        throw new InternalServerErrorException(
          'No se pudo clonar el rol administrador del negocio',
        );
      }

      const adminUser = await tx.user.create({
        data: {
          isSuperAdmin: false,
          name: dto.adminName,
          email: dto.adminEmail,
          password: hashedPassword,
          isActive: true,
          roleId: clonedAdminRoleId,
          tenantId: tenant.id,
        },
        select: {
          id: true,
          name: true,
          email: true,
          roleId: true,
        },
      });

      const fullTenant = await tx.tenant.findUniqueOrThrow({
        where: { id: tenant.id },
        select: TENANT_SELECT,
      });

      return {
        tenant: this.mapTenant(fullTenant),
        adminUser,
      };
    });
  }

  async update(id: string, dto: UpdateTenantDto): Promise<TenantResponse> {
    const existing = await this.findRecordOrFail(id);

    if (dto.membershipId && dto.membershipId !== existing.membershipId) {
      const newMembership = await this.ensureActiveMembership(dto.membershipId);
      const activeUsersCount = await this.prisma.user.count({
        where: { tenantId: id, isActive: true },
      });

      if (activeUsersCount > newMembership.maxUsers) {
        throw new ConflictException(
          `El negocio tiene ${activeUsersCount} usuarios activos y el plan "${newMembership.name}" solo permite ${newMembership.maxUsers}`,
        );
      }
    }

    await this.ensureUniqueTenantFields(dto.email, dto.slug, id);

    const updated = await this.prisma.tenant.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
        ...(dto.taxId !== undefined ? { taxId: dto.taxId } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone || null } : {}),
        ...(dto.address !== undefined ? { address: dto.address || null } : {}),
        ...(dto.membershipId !== undefined
          ? { membershipId: dto.membershipId }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
      select: TENANT_SELECT,
    });

    return this.mapTenant(updated);
  }

  async updateStatus(
    id: string,
    dto: UpdateTenantStatusDto,
  ): Promise<TenantResponse> {
    await this.findRecordOrFail(id);

    const updated = await this.prisma.tenant.update({
      where: { id },
      data: { status: dto.status },
      select: TENANT_SELECT,
    });

    return this.mapTenant(updated);
  }
}
