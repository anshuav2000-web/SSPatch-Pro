import { PrismaClient } from '@prisma/client';

// Reuse a single PrismaClient instance across the process (and across
// hot-reloads in dev) to avoid exhausting the connection pool.
declare global {
  // eslint-disable-next-line no-var
  var __sspatchPrisma: PrismaClient | undefined;
}

export const prisma =
  global.__sspatchPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'production' ? ['error', 'warn'] : ['error', 'warn'],
  });

if (process.env.NODE_ENV !== 'production') {
  global.__sspatchPrisma = prisma;
}
