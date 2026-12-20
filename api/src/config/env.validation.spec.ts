import { validateEnvironment } from './env.validation.js';

describe('environment validation', () => {
  it('accepts valid required and optional configuration', () => {
    expect(validateEnvironment({
      DATABASE_URL: 'postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock',
      JWT_SECRET: 'a-secret-that-is-at-least-32-characters-long',
      PORT: '3000',
      AUTH_RATE_LIMIT: '5',
      COOKIE_SECURE: 'false',
    })).toMatchObject({ PORT: 3000, AUTH_RATE_LIMIT: 5 });
  });

  it('rejects an empty JWT secret', () => {
    expect(() => validateEnvironment({
      DATABASE_URL: 'postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock',
      JWT_SECRET: '',
    })).toThrow(/Invalid environment configuration/);
  });

  it('rejects a missing database URL', () => {
    expect(() => validateEnvironment({
      JWT_SECRET: 'a-secret-that-is-at-least-32-characters-long',
    })).toThrow(/Invalid environment configuration/);
  });
});
