import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AuthModule } from './auth.module.js';
import { AuthService } from './auth.service.js';

describe('Authentication rate limiting', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const authService = {
      login: vi.fn().mockResolvedValue({ accessToken: 'test-token', user: { id: 'test-user' } }),
      register: vi.fn().mockResolvedValue({ accessToken: 'test-token', user: { id: 'test-user' } }),
    };
    const module = await Test.createTestingModule({ imports: [AuthModule] })
      .overrideProvider(AuthService)
      .useValue(authService)
      .compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('limits login requests from one client', async () => {
    const results = [];
    for (let attempt = 0; attempt < 6; attempt += 1) {
      results.push(await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'user@example.test', password: 'invalid' }));
    }

    expect(results.slice(0, 5).every((response) => response.status === 200)).toBe(true);
    expect(results[5].status).toBe(429);
  });

  it('limits registration requests from one client', async () => {
    const results = [];
    for (let attempt = 0; attempt < 6; attempt += 1) {
      results.push(await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'user@example.test', password: 'invalid' }));
    }

    expect(results.slice(0, 5).every((response) => response.status === 201)).toBe(true);
    expect(results[5].status).toBe(429);
  });
});
