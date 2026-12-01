import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import 'dotenv/config';
import {
  PERMISSIONS_CATALOG,
  ROLE_TEMPLATES,
} from '../src/common/constants/permissions.constants';
import { ROLE_TEMPLATE_KEYS } from '../src/common/constants/roles.constants';

const pool = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: pool });

const DEFAULT_MEMBERSHIPS = [
  {
    name: 'Básico',
    description: 'Gestión de mesas, comandas y cobros para bares pequeños',
    price: 29.0,
    maxUsers: 5,
    hasKitchen: false,
    hasInventory: false,
    isActive: true,
  },
  {
    name: 'Profesional',
    description: 'Incluye pantalla de cocina e inventario avanzado',
    price: 59.0,
    maxUsers: 20,
    hasKitchen: true,
    hasInventory: true,
    isActive: true,
  },
] as const;

async function main() {
  const permissionIdByCode = new Map<string, string>();

  for (const perm of PERMISSIONS_CATALOG) {
    const saved = await prisma.permission.upsert({
      where: { code: perm.code },
      update: {
        module: perm.module,
        description: perm.description,
        scope: perm.scope,
        requiredFeature: perm.requiredFeature ?? null,
      },
      create: {
        code: perm.code,
        module: perm.module,
        description: perm.description,
        scope: perm.scope,
        requiredFeature: perm.requiredFeature ?? null,
      },
    });
    permissionIdByCode.set(saved.code, saved.id);
  }
  console.log(`Permissions seeded: ${permissionIdByCode.size}`);

  const roleIdByTemplateKey = new Map<string, string>();

  for (const tpl of ROLE_TEMPLATES) {
    const savedRole = await prisma.role.upsert({
      where: { templateKey: tpl.templateKey },
      update: {
        name: tpl.name,
        description: tpl.description,
        scope: tpl.scope,
        isSystem: tpl.isSystem,
        isTemplate: tpl.isTemplate,
      },
      create: {
        templateKey: tpl.templateKey,
        name: tpl.name,
        description: tpl.description,
        scope: tpl.scope,
        isSystem: tpl.isSystem,
        isTemplate: tpl.isTemplate,
        tenantId: null,
      },
    });
    roleIdByTemplateKey.set(tpl.templateKey, savedRole.id);

    const targetPermissionIds = tpl.permissions
      .map((code) => permissionIdByCode.get(code))
      .filter((id): id is string => Boolean(id));

    await prisma.rolePermission.deleteMany({
      where: { roleId: savedRole.id },
    });

    if (targetPermissionIds.length > 0) {
      await prisma.rolePermission.createMany({
        data: targetPermissionIds.map((permissionId) => ({
          roleId: savedRole.id,
          permissionId,
        })),
      });
    }
  }
  console.log(`Role templates seeded: ${roleIdByTemplateKey.size}`);

  for (const plan of DEFAULT_MEMBERSHIPS) {
    await prisma.membership.upsert({
      where: { name: plan.name },
      update: {
        description: plan.description,
        price: plan.price,
        maxUsers: plan.maxUsers,
        hasKitchen: plan.hasKitchen,
        hasInventory: plan.hasInventory,
        isActive: plan.isActive,
      },
      create: plan,
    });
  }
  console.log(`Memberships seeded: ${DEFAULT_MEMBERSHIPS.length}`);

  const superAdminRoleId = roleIdByTemplateKey.get(
    ROLE_TEMPLATE_KEYS.PLATFORM_SUPER_ADMIN,
  );
  if (!superAdminRoleId) {
    throw new Error('SuperAdmin role template was not created');
  }

  const hashedPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@b2b.com' },
    update: {
      isSuperAdmin: true,
      roleId: superAdminRoleId,
      isActive: true,
    },
    create: {
      isSuperAdmin: true,
      name: 'Admin',
      email: 'admin@b2b.com',
      password: hashedPassword,
      roleId: superAdminRoleId,
      tenantId: null,
      isActive: true,
    },
  });
  console.log('SuperAdmin user seeded: admin@b2b.com');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
