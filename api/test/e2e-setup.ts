import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';

config({
  path: fileURLToPath(new URL('../.env.test', import.meta.url)),
  override: true,
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL must point to the dedicated smartstock_test database');
}

const testDatabase = new URL(testDatabaseUrl);
if (
  testDatabase.pathname !== '/smartstock_test' ||
  !['localhost', '127.0.0.1', '::1'].includes(testDatabase.hostname) ||
  testDatabase.port !== '5433'
) {
  throw new Error('E2E tests only run against localhost:5433/smartstock_test');
}

process.env.DATABASE_URL = testDatabaseUrl;
