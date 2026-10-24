import dotenv from 'dotenv';
dotenv.config();

import { prisma } from '../server/src/db/prisma.js';
import { generateSalt, hashPassword } from '../server/src/db/store.js';

async function checkAndSync() {
  console.log('[Sync Admin] Checking users in Supabase PostgreSQL...');
  const users = await prisma.user.findMany();
  console.log('[Sync Admin] Current users in DB:', users.map(u => ({ email: u.email, role: u.role })));
  
  const admins = [
    { email: 'admin@sspatchpro.com', name: 'System Administrator' },
    { email: 'anshuav2000@gmail.com', name: 'Anshu (Administrator)' },
  ];

  for (const adm of admins) {
    const exists = users.find(u => u.email.toLowerCase() === adm.email.toLowerCase());
    if (!exists) {
      const salt = generateSalt();
      const hash = hashPassword('AdminPass2026!', salt);
      await prisma.user.create({
        data: {
          id: 'admin-' + (adm.email.includes('anshu') ? 'anshu' : 'root'),
          email: adm.email,
          passwordHash: hash,
          salt,
          name: adm.name,
          role: 'ADMIN',
          company: 'SSPatch Pro Admin',
        }
      });
      console.log('[Sync Admin] Created user in users table:', adm.email);
    } else {
      console.log('[Sync Admin] User already exists:', adm.email);
    }
  }

  const updated = await prisma.user.findMany();
  console.log('[Sync Admin] Final users list in Supabase:', updated.map(u => ({ email: u.email, name: u.name, role: u.role })));
  await prisma.$disconnect();
}

checkAndSync().catch(console.error);
