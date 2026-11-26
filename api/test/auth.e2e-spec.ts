import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';

describe('Authentication, authorization, and tenant isolation', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const businessIds: string[] = [];

  async function registerOwner(agent: ReturnType<typeof request.agent>, businessName: string) {
    const email = `owner-${randomUUID()}@test.local`;
    const response = await agent
      .post('/auth/register')
      .send({
        businessName,
        businessType: 'Retail',
        name: 'Test Owner',
        email,
        password: 'password123',
      })
      .expect(201);
    businessIds.push(response.body.user.businessId);
    return { ...response.body.user, email };
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.enableCors({ origin: true, credentials: true });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (businessIds.length) {
      await prisma.$transaction([
        prisma.stockMovement.deleteMany({ where: { businessId: { in: businessIds } } }),
        prisma.saleItem.deleteMany({ where: { businessId: { in: businessIds } } }),
        prisma.sale.deleteMany({ where: { businessId: { in: businessIds } } }),
        prisma.product.deleteMany({ where: { businessId: { in: businessIds } } }),
        prisma.session.deleteMany({ where: { businessId: { in: businessIds } } }),
        prisma.user.deleteMany({ where: { businessId: { in: businessIds } } }),
        prisma.business.deleteMany({ where: { id: { in: businessIds } } }),
      ]);
    }
    await app.close();
  });

  it('registers, logs in, reads the current user, and logs out with an HttpOnly cookie', async () => {
    const agent = request.agent(app.getHttpServer());
    const owner = await registerOwner(agent, 'Authentication Test Business');

    const cookie = (await agent.post('/auth/login').send({
      email: owner.email,
      password: 'password123',
    }).expect(200)).headers['set-cookie'];
    expect(cookie?.[0]).toContain('HttpOnly');
    await agent.get('/auth/me').expect(200).expect(({ body }) => expect(body.email).toBe(owner.email));
    await agent.post('/auth/logout').expect(204);
    await agent.get('/auth/me').expect(401);
  });

  it('restricts product management to owners and isolates tenant resources', async () => {
    const ownerAAgent = request.agent(app.getHttpServer());
    const ownerA = await registerOwner(ownerAAgent, 'Tenant A');
    const ownerBAgent = request.agent(app.getHttpServer());
    await registerOwner(ownerBAgent, 'Tenant B');

    const product = await ownerAAgent.post('/products').send({
      name: 'A product',
      sku: `A-${randomUUID().slice(0, 8)}`,
      sellingPrice: 1,
      stockQuantity: 2,
      lowStockThreshold: 1,
    }).expect(201);

    const cashierEmail = `cashier-${randomUUID()}@test.local`;
    const cashier = await ownerAAgent.post('/users').send({
      name: 'Test Cashier',
      email: cashierEmail,
      password: 'password123',
    }).expect(201);
    const cashierAgent = request.agent(app.getHttpServer());
    await cashierAgent.post('/auth/login').send({
      email: cashierEmail,
      password: 'password123',
    }).expect(200);

    await request(app.getHttpServer()).post('/products').send({}).expect(401);
    await cashierAgent.post('/products').send({
      name: 'Forbidden product',
      sku: `F-${randomUUID().slice(0, 8)}`,
      sellingPrice: 1,
      stockQuantity: 1,
      lowStockThreshold: 0,
    }).expect(403);
    await cashierAgent.patch(`/products/${product.body.id}`).send({ name: 'Forbidden update' }).expect(403);
    await cashierAgent.delete(`/products/${product.body.id}`).expect(403);
    await cashierAgent.post('/users').send({
      name: 'Another Cashier',
      email: `forbidden-${randomUUID()}@test.local`,
      password: 'password123',
    }).expect(403);
    await cashierAgent.patch(`/users/${cashier.body.id}`).send({ active: false }).expect(403);
    await cashierAgent.get('/users').expect(403);

    await ownerAAgent.patch(`/products/${product.body.id}`).send({ name: 'Updated product' }).expect(200)
      .expect(({ body }) => expect(body.name).toBe('Updated product'));
    await ownerAAgent.patch(`/users/${cashier.body.id}`).send({ active: false }).expect(200)
      .expect(({ body }) => expect(body.active).toBe(false));

    await ownerAAgent.post(`/products/${product.body.id}/adjust-stock`).send({
      quantityChange: -3,
      reason: 'Too many items',
    }).expect(422);
    await ownerAAgent.post('/sales').send({
      items: [{ productId: 'missing-product', quantity: 1 }],
    }).expect(404);
    const inactiveProduct = await ownerAAgent.post('/products').send({
      name: 'Inactive product',
      sku: `I-${randomUUID().slice(0, 8)}`,
      sellingPrice: 1,
      stockQuantity: 2,
      lowStockThreshold: 0,
    }).expect(201);
    await ownerAAgent.delete(`/products/${inactiveProduct.body.id}`).expect(204);
    await ownerAAgent.post('/sales').send({
      items: [{ productId: inactiveProduct.body.id, quantity: 1 }],
    }).expect(404);

    const sale = await ownerAAgent.post('/sales').send({
      items: [{ productId: product.body.id, quantity: 1 }],
    }).expect(201);
    await ownerAAgent.get(`/sales/${sale.body.id}`).expect(200);
    await ownerBAgent.get('/products').expect(200).expect(({ body }) => expect(body).toHaveLength(0));
    await ownerBAgent.get(`/products/${product.body.id}`).expect(404);
    await ownerBAgent.patch(`/products/${product.body.id}`).send({ name: 'Cross-tenant update' }).expect(404);
    await ownerBAgent.delete(`/products/${product.body.id}`).expect(404);
    await ownerBAgent.get('/sales').expect(200).expect(({ body }) => expect(body).toHaveLength(0));
    await ownerBAgent.get(`/sales/${sale.body.id}`).expect(404);
    await ownerBAgent.patch(`/sales/${sale.body.id}/void`).expect(404);
    await ownerBAgent.get('/users').expect(200).expect(({ body }) => expect(body).toHaveLength(1));
    await ownerBAgent.get(`/users/${cashier.body.id}`).expect(404);
    await ownerBAgent.get('/stockMovements').expect(200).expect(({ body }) => expect(body).toHaveLength(0));
    await ownerBAgent.get(`/stockMovements?productId=${product.body.id}`).expect(404);

    await ownerAAgent.patch(`/sales/${sale.body.id}/void`).expect(200)
      .expect(({ body }) => expect(body.status).toBe('VOIDED'));
    await ownerAAgent.patch(`/sales/${sale.body.id}/void`).expect(409);
    await ownerAAgent.get(`/products/${product.body.id}`).expect(200)
      .expect(({ body }) => expect(body.stockQuantity).toBe(2));
    await ownerAAgent.get('/stockMovements').expect(200)
      .expect(({ body }) => expect(body).toHaveLength(2));

    await ownerAAgent.delete(`/products/${product.body.id}`).expect(204);
    await ownerAAgent.get(`/products/${product.body.id}`).expect(200)
      .expect(({ body }) => expect(body.active).toBe(false));
    await ownerAAgent.post('/products').send({ name: 'x' }).expect(400)
      .expect(({ body }) => {
        expect(body.statusCode).toBe(400);
        expect(body.error).toBe('Bad Request');
      });
    expect(businessIds).toContain(ownerA.businessId);
  });
});
