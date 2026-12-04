import { PrismaService } from './prisma.service.js';

describe('PrismaService configuration', () => {
  it('requires DATABASE_URL instead of using an embedded default', () => {
    const configuredUrl = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    try {
      expect(() => new PrismaService()).toThrow(/DATABASE_URL/);
    } finally {
      if (configuredUrl === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = configuredUrl;
      }
    }
  });
});
