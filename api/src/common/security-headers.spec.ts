import { Controller, Get, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { configureSecurityHeaders } from './security-headers.js';

@Controller()
class TestController {
  @Get()
  get() {
    return { ok: true };
  }

  @Get('error')
  error() {
    throw new Error('internal implementation detail');
  }
}

@Module({ controllers: [TestController] })
class TestModule {}

describe('HTTP security headers', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [TestModule] }).compile();
    app = module.createNestApplication({ logger: false });
    configureSecurityHeaders(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('sets Helmet headers and omits X-Powered-By', async () => {
    await request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('x-content-type-options', 'nosniff')
      .expect(({ headers }) => expect(headers).not.toHaveProperty('x-powered-by'));
  });

  it('does not return internal error details or stack traces', async () => {
    const response = await request(app.getHttpServer()).get('/error').expect(500);
    const body = JSON.stringify(response.body);
    expect(body).not.toContain('internal implementation detail');
    expect(body).not.toContain('at TestController');
    expect(response.body.message).toBe('Internal server error');
  });
});
