import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DATABASE_URL } from './test-env';

const apiDir = fileURLToPath(new URL('../api/', import.meta.url));
const database = new URL(DATABASE_URL);

if (
  database.protocol !== 'postgresql:' ||
  !['localhost', '127.0.0.1', '::1'].includes(database.hostname) ||
  database.port !== '5433' ||
  database.pathname !== '/smartstock_e2e'
) {
  throw new Error('E2E setup only runs against localhost:5433/smartstock_e2e');
}

function runApiCommand(command: string) {
  execSync(command, {
    cwd: apiDir,
    env: { ...process.env, DATABASE_URL },
    stdio: 'inherit',
  });
}

export default function globalSetup(): void {
  runApiCommand('npx prisma migrate reset --force');
  runApiCommand('npx prisma migrate deploy');
  runApiCommand('node --experimental-strip-types prisma/seed.ts');
}
