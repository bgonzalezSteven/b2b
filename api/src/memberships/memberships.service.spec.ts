import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { MembershipsService } from './memberships.service';

describe('MembershipsService', () => {
  let service: MembershipsService;

  const prismaMock = {
    membership: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const now = new Date('2026-12-09T12:00:00Z');

  const buildRecord = (overrides: Record<string, unknown> = {}) => ({
    id: 'mem-1',
    name: 'Profesional',
    description: 'Plan completo',
    price: 59.0,
    maxUsers: 20,
    hasKitchen: true,
    hasInventory: true,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    _count: { tenants: 0 },
    ...overrides,
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembershipsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<MembershipsService>(MembershipsService);
  });

  it('lists memberships mapped with numeric price and tenantsCount', async () => {
    prismaMock.membership.findMany.mockResolvedValue([
      buildRecord({ price: '59.00', _count: { tenants: 3 } }),
    ]);

    const result = await service.findAll({});

    expect(result).toHaveLength(1);
    expect(result[0]?.price).toBe(59);
    expect(result[0]?.tenantsCount).toBe(3);
  });

  it('rejects creating duplicate membership name', async () => {
    prismaMock.membership.findFirst.mockResolvedValue({ id: 'existing' });

    await expect(
      service.create({
        name: 'Profesional',
        price: 59,
        maxUsers: 20,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when membership does not exist', async () => {
    prismaMock.membership.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('prevents deleting a membership that has attached tenants', async () => {
    prismaMock.membership.findUnique.mockResolvedValue(
      buildRecord({ _count: { tenants: 2 } }),
    );

    await expect(service.remove('mem-1')).rejects.toThrow(ConflictException);
    expect(prismaMock.membership.delete).not.toHaveBeenCalled();
  });

  it('deletes a membership without attached tenants', async () => {
    prismaMock.membership.findUnique.mockResolvedValue(
      buildRecord({ _count: { tenants: 0 } }),
    );
    prismaMock.membership.delete.mockResolvedValue({});

    const result = await service.remove('mem-1');

    expect(result).toEqual({ message: 'Membresía eliminada correctamente' });
    expect(prismaMock.membership.delete).toHaveBeenCalledWith({
      where: { id: 'mem-1' },
    });
  });
});
