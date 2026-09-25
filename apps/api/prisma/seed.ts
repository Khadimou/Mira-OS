import { PrismaClient } from '@prisma/client';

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

  // Admin user
  const adminRole = await prisma.role.findUnique({ where: { name: 'admin' } });
  const admin = await prisma.user.upsert({
    where: { email: 'admin@mira.studio' },
    update: {},
    create: {
      companyId: company.id,
      email: 'admin@mira.studio',
      firstName: 'Admin',
      lastName: 'MIRA',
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
