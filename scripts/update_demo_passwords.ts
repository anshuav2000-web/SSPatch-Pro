import dotenv from 'dotenv';
dotenv.config();

import { prisma } from '../server/src/db/prisma.js';
import { generateSalt, hashPassword } from '../server/src/db/store.js';

async function updateDemoPasswords() {
  const users = await prisma.user.findMany();
  for (const u of users) {
    if (u.role === 'USER') {
      const salt = generateSalt();
      const hash = hashPassword('DemoPass2026!', salt);
      await prisma.user.update({
        where: { id: u.id },
        data: { salt, passwordHash: hash }
      });
      console.log(`Updated user ${u.email} password to DemoPass2026!`);
    }
  }
  await prisma.$disconnect();
}

updateDemoPasswords();
