import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding MIRA OS...');

  // Company
  const company = await prisma.company.upsert({
    where: { siren: '123456789' },
    update: {},
    create: {
      name: 'MIRA Studio SASU',
      siren: '123456789',
      address: 'France',
    },
  });

  // Legal Entity
  const entity = await prisma.legalEntity.upsert({
    where: { siret: '12345678900001' },
    update: {},
    create: {
      companyId: company.id,
      name: 'MIRA Mobility',
      siret: '12345678900001',
      type: 'SASU',
    },
  });

  // Roles
  const roles = ['admin', 'manager', 'driver', 'viewer'];
  for (const roleName of roles) {
    await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, description: `Rôle ${roleName}` },
    });
  }


  // Permissions
  const resources = ['company', 'user', 'role', 'vehicle', 'driver', 'finance', 'document', 'gps', 'audit'];
  const actions = ['create', 'read', 'update', 'delete', 'approve'];
  for (const resource of resources) {
    for (const action of actions) {
      await prisma.permission.upsert({
        where: { resource_action: { resource, action } },
        update: {},
        create: { resource, action },
      });
    }
  }

  const allPermissions = await prisma.permission.findMany();
  const adminRoleEntity = await prisma.role.findUnique({ where: { name: 'admin' } });
  if (adminRoleEntity) {
    for (const permission of allPermissions) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: adminRoleEntity.id, permissionId: permission.id } },
        update: {},
        create: { roleId: adminRoleEntity.id, permissionId: permission.id },
      });
    }
  }

  const managerRole = await prisma.role.findUnique({ where: { name: 'manager' } });
  if (managerRole) {
    const managerPermissions = allPermissions.filter((p) =>
      ['vehicle', 'driver', 'finance', 'document', 'gps'].includes(p.resource) && p.action !== 'delete',
    );
    for (const permission of managerPermissions) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: managerRole.id, permissionId: permission.id } },
        update: {},
        create: { roleId: managerRole.id, permissionId: permission.id },
      });
    }
  }

  // Admin user
  const adminPasswordHash = await bcrypt.hash('MiraAdmin2026!', 10);
  const adminRole = await prisma.role.findUnique({ where: { name: 'admin' } });
  const admin = await prisma.user.upsert({
    where: { email: 'admin@mira.studio' },
    update: { passwordHash: adminPasswordHash, isActive: true },
    create: {
      companyId: company.id,
      email: 'admin@mira.studio',
      firstName: 'Admin',
      lastName: 'MIRA',
      passwordHash: adminPasswordHash,
    },
  });
  if (adminRole) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: admin.id, roleId: adminRole.id } },
      update: {},
      create: { userId: admin.id, roleId: adminRole.id },
    });
  }

  // Mégane 001
  await prisma.vehicle.upsert({
    where: { vin: 'VF1RFB00X00000001' },
    update: {},
    create: {
      legalEntityId: entity.id,
      brand: 'Renault',
      model: 'Mégane E-Tech',
      year: 2024,
      vin: 'VF1RFB00X00000001',
      plate: 'AA-001-AA',
      mileage: 0,
      status: 'ACTIVE',
      acquisitionDate: new Date('2024-06-01'),
    },
  });

  console.log('✅ Seed complete');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
