type PrismaClientInstance = { [key: string]: any };

const globalForPrisma = global as unknown as { prisma?: PrismaClientInstance };

function createPrismaClient(): PrismaClientInstance {
  const { PrismaClient } = require('@prisma/client') as {
    PrismaClient: new (options?: unknown) => PrismaClientInstance;
  };

  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });
}

function getPrismaClient(): PrismaClientInstance {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

export const prisma = new Proxy({} as PrismaClientInstance, {
  get(_target, prop) {
    return getPrismaClient()[prop as string];
  },
  set(_target, prop, value) {
    getPrismaClient()[prop as string] = value;
    return true;
  },
});
