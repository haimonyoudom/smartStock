import 'dotenv/config';

process.env.JWT_SECRET ??= 'test-only-smartstock-jwt-secret-key-1234567890';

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
