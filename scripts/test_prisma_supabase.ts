import dotenv from 'dotenv';
dotenv.config();

import { prisma } from '../server/src/db/prisma.js';

async function testPrisma() {
  console.log('[Prisma Test] Testing connection to Supabase via Prisma Client...');
  try {
    const [licenseCount, userCount, planCount, adminCount] = await Promise.all([
      prisma.license.count(),
      prisma.user.count(),
      prisma.plan.count(),
      prisma.adminUser.count(),
    ]);

    console.log('[Prisma Test] Successfully queried Supabase via Prisma:');
    console.log(` - Licenses count: ${licenseCount}`);
    console.log(` - Users count: ${userCount}`);
    console.log(` - Plans count: ${planCount}`);
    console.log(` - AdminUsers count: ${adminCount}`);

    const plans = await prisma.plan.findMany();
    console.log('[Prisma Test] Plans loaded:');
    plans.forEach(p => console.log(`   * ${p.id}: ${p.name} ($${p.price} / ₹${p.inrPrice})`));

    const users = await prisma.user.findMany({ select: { id: true, email: true, name: true, role: true } });
    console.log('[Prisma Test] Users loaded:');
    users.forEach(u => console.log(`   * ${u.email} (${u.name}, role: ${u.role})`));

    await prisma.$disconnect();
    console.log('[Prisma Test] Done!');
  } catch (err) {
    console.error('[Prisma Test] Error:', err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

testPrisma();
