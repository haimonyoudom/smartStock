import { fileURLToPath } from 'node:url';

export const API_PORT = 3100;
export const WEB_PORT = 5273;
export const API_URL = `http://127.0.0.1:${API_PORT}`;
export const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;
export const DATABASE_URL =
  'postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock_e2e';

export const apiEnv = {
  DATABASE_URL,
  PORT: String(API_PORT),
  FRONTEND_ORIGIN: WEB_URL,
  COOKIE_SECURE: 'false',
  JWT_SECRET: 'smartstock-e2e-only-secret-at-least-32-characters',
  AUTH_RATE_LIMIT: '1000',
};

export const users = {
  owner: { email: 'owner@riverside.test', password: 'SmartStock123!' },
  cashier: { email: 'cashier@riverside.test', password: 'SmartStock123!' },
} as const;

export const STATE = {
  owner: fileURLToPath(new URL('./.auth/owner.json', import.meta.url)),
  cashier: fileURLToPath(new URL('./.auth/cashier.json', import.meta.url)),
} as const;
