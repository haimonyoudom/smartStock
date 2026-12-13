import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { hash as hashBcrypt } from 'bcryptjs';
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
    expect(response.body).not.toHaveProperty('accessToken');
    expect(response.body).not.toHaveProperty('sessionId');
    expect(response.body.user).not.toHaveProperty('passwordHash');
    businessIds.push(response.body.user.businessId);
    return { ...response.body.user, email };
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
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
    expect(owner).not.toHaveProperty('password');
    expect(owner).not.toHaveProperty('passwordHash');
    expect(owner).not.toHaveProperty('sessionId');

    const storedOwner = await prisma.user.findUnique({
      where: { id: owner.id },
      select: { passwordHash: true },
    });
    expect(storedOwner?.passwordHash).toMatch(/^\$argon2id\$/);

    await agent.post('/auth/register').send({
      businessName: owner.business.name,
      businessType: owner.business.businessType,
      name: owner.name,
      email: owner.email,
      password: 'password123',
    }).expect(409);
    await agent.post('/auth/login').send({
      email: owner.email,
      password: 'incorrect-password',
    }).expect(401);

    await prisma.user.update({
      where: { id: owner.id },
      data: { passwordHash: await hashBcrypt('password123', 4) },
    });
    const cookie = (await agent.post('/auth/login').send({
      email: owner.email,
      password: 'password123',
    }).expect(200)).headers['set-cookie'];
    expect(cookie?.[0]).toContain('HttpOnly');
    const sessionCookie = cookie?.find((value) => value.startsWith('smart-stock-session='));
    expect(sessionCookie).toBeDefined();
    const token = decodeURIComponent(sessionCookie!.split(';', 1)[0].slice('smart-stock-session='.length));
    const claims = await app.get(JwtService).verifyAsync<{ sid: string; sub: string }>(token);
    expect(claims.sub).toBe(owner.id);
    expect(claims.sid).toBeTruthy();
    const upgradedUser = await prisma.user.findUnique({
      where: { id: owner.id },
      select: { passwordHash: true },
    });
    expect(upgradedUser?.passwordHash).toMatch(/^\$argon2id\$/);
    await agent.get('/auth/me').expect(200).expect(({ body }) => expect(body.email).toBe(owner.email));
    await agent.post('/auth/logout').expect(204);
    await agent.get('/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', 'smart-stock-session=not.a.valid.jwt')
      .expect(401);
  });

  it('lets cashiers sell and adjust stock, and preserves their history after deactivation', async () => {
    const ownerAgent = request.agent(app.getHttpServer());
    await registerOwner(ownerAgent, 'Cashier History Business');
    const product = await ownerAgent.post('/products').send({
      name: 'Cashier Test Product',
      sku: `C-${randomUUID().slice(0, 8)}`,
      sellingPrice: 3,
      stockQuantity: 2,
      lowStockThreshold: 1,
    }).expect(201);
    const cashierEmail = `cashier-${randomUUID()}@test.local`;
    const cashier = await ownerAgent.post('/users').send({
      name: 'History Cashier',
      email: cashierEmail,
      password: 'password123',
    }).expect(201);
    const cashierAgent = request.agent(app.getHttpServer());
    await cashierAgent.post('/auth/login').send({
      email: cashierEmail,
      password: 'password123',
    }).expect(200);

    await cashierAgent.post(`/products/${product.body.id}/adjust-stock`).send({
      quantityChange: 2,
      reason: 'Cashier restock',
    }).expect(201);
    const sale = await cashierAgent.post('/sales').send({
      items: [{ productId: product.body.id, quantity: 1 }],
      paymentMethod: 'CASH',
    }).expect(201);
    await ownerAgent.patch(`/users/${cashier.body.id}`).send({ active: false }).expect(200);

    await cashierAgent.get('/auth/me').expect(401);
    await ownerAgent.get(`/sales/${sale.body.id}`).expect(200)
      .expect(({ body }) => expect(body.createdById).toBe(cashier.body.id));
    await ownerAgent.get(`/stockMovements?productId=${product.body.id}`).expect(200)
      .expect(({ body }) => {
        expect(body).toHaveLength(2);
        expect(body.map((movement: { movementType: string; quantityChange: number }) =>
          `${movement.movementType}:${movement.quantityChange}`).sort())
          .toEqual(['ADJUSTMENT:2', 'SALE:-1']);
      });
  });

  it('limits cashier sale history, details, items, and voids to their own sales', async () => {
    const ownerAgent = request.agent(app.getHttpServer());
    const owner = await registerOwner(ownerAgent, 'Sales Visibility Business');
    const product = await ownerAgent.post('/products').send({
      name: 'Visibility Test Product',
      sku: `V-${randomUUID().slice(0, 8)}`,
      sellingPrice: 4,
      stockQuantity: 10,
      lowStockThreshold: 1,
    }).expect(201);

    async function createCashier(name: string) {
      const email = `cashier-${randomUUID()}@test.local`;
      const user = await ownerAgent.post('/users').send({
        name,
        email,
        password: 'password123',
      }).expect(201);
      const agent = request.agent(app.getHttpServer());
      await agent.post('/auth/login').send({ email, password: 'password123' }).expect(200);
      return { user: user.body, agent };
    }

    const cashierA = await createCashier('Cashier A');
    const cashierB = await createCashier('Cashier B');
    const items = [{ productId: product.body.id, quantity: 1 }];
    const ownerSale = await ownerAgent.post('/sales').send({ items, paymentMethod: 'CASH' }).expect(201);

    await cashierA.agent.post('/sales').send({
      items,
      paymentMethod: 'CASH',
      businessId: 'forged-business-id',
      createdById: owner.id,
    }).expect(400);
    const cashierASale = await cashierA.agent.post('/sales').send({ items, paymentMethod: 'CASH' }).expect(201)
      .expect(({ body }) => expect(body.createdById).toBe(cashierA.user.id));
    const cashierBSale = await cashierB.agent.post('/sales').send({ items, paymentMethod: 'CASH' }).expect(201)
      .expect(({ body }) => expect(body.createdById).toBe(cashierB.user.id));

    await request(app.getHttpServer()).get('/sales').expect(401);
    await ownerAgent.get('/sales').expect(200).expect(({ body }) => {
      expect(body.map((sale: { id: string }) => sale.id).sort((a: string, b: string) => a.localeCompare(b)))
        .toEqual([ownerSale.body.id, cashierASale.body.id, cashierBSale.body.id]
          .sort((a: string, b: string) => a.localeCompare(b)));
    });
    await cashierA.agent.get('/sales').expect(200).expect(({ body }) => {
      expect(body).toHaveLength(1);
      expect(body[0].id).toBe(cashierASale.body.id);
      expect(body[0].createdById).toBe(cashierA.user.id);
    });
    await cashierA.agent.get(`/sales/${cashierASale.body.id}`).expect(200);
    await cashierA.agent.get(`/sales/${ownerSale.body.id}`).expect(404);
    await cashierA.agent.get(`/sales/${cashierBSale.body.id}`).expect(404);
    await cashierA.agent.get(`/saleItems?saleId=${ownerSale.body.id}`).expect(404);
    await cashierA.agent.get('/saleItems').expect(200).expect(({ body }) => {
      expect(body).toHaveLength(1);
      expect(body[0].saleId).toBe(cashierASale.body.id);
    });
    await cashierA.agent.patch(`/sales/${cashierBSale.body.id}/void`).expect(404);
    await cashierA.agent.patch(`/sales/${ownerSale.body.id}/void`).expect(404);
    await cashierA.agent.patch(`/sales/${cashierASale.body.id}/void`).expect(200);

    await ownerAgent.get(`/sales/${cashierASale.body.id}`).expect(200);
    expect(businessIds).toContain(owner.businessId);
  });

  it('prevents concurrent sales from overselling or leaving a partial sale', async () => {
    const firstAgent = request.agent(app.getHttpServer());
    const owner = await registerOwner(firstAgent, 'Concurrent Sales Business');
    const product = await firstAgent.post('/products').send({
      name: 'One Unit Product',
      sku: `O-${randomUUID().slice(0, 8)}`,
      sellingPrice: 5,
      stockQuantity: 1,
      lowStockThreshold: 0,
    }).expect(201);
    const secondAgent = request.agent(app.getHttpServer());
    await secondAgent.post('/auth/login').send({
      email: owner.email,
      password: 'password123',
    }).expect(200);

    const results = await Promise.all([
      firstAgent.post('/sales').send({ items: [{ productId: product.body.id, quantity: 1 }], paymentMethod: 'CASH' }),
      secondAgent.post('/sales').send({ items: [{ productId: product.body.id, quantity: 1 }], paymentMethod: 'CASH' }),
    ]);
    expect(results.map((result) => result.status).sort((a, b) => a - b)).toEqual([201, 409]);
    await firstAgent.get(`/products/${product.body.id}`).expect(200)
      .expect(({ body }) => expect(body.stockQuantity).toBe(0));
    await firstAgent.get('/sales').expect(200)
      .expect(({ body }) => expect(body).toHaveLength(1));
    await firstAgent.get(`/stockMovements?productId=${product.body.id}`).expect(200)
      .expect(({ body }) => {
        expect(body).toHaveLength(1);
        expect(body[0]).toMatchObject({ movementType: 'SALE', quantityChange: -1 });
      });
  });

  it('restricts product management to owners and isolates tenant resources', async () => {
    const ownerAAgent = request.agent(app.getHttpServer());
    const ownerA = await registerOwner(ownerAAgent, 'Tenant A');
    const ownerBAgent = request.agent(app.getHttpServer());
    await registerOwner(ownerBAgent, 'Tenant B');

    await ownerAAgent.post('/products')
      .set('Origin', 'https://attacker.example')
      .send({
        name: 'Cross-site product',
        sku: `X-${randomUUID().slice(0, 8)}`,
        sellingPrice: 1,
        stockQuantity: 1,
        lowStockThreshold: 0,
      }).expect(403);

    const product = await ownerAAgent.post('/products').send({
      name: 'A product',
      sku: `A-${randomUUID().slice(0, 8)}`,
      sellingPrice: 1,
      stockQuantity: 2,
      lowStockThreshold: 2,
    }).expect(201);
    await ownerAAgent.post('/products').send({
      name: 'Duplicate SKU',
      sku: product.body.sku,
      sellingPrice: 1,
      stockQuantity: 1,
      lowStockThreshold: 0,
    }).expect(409);
    await ownerAAgent.get('/products/low-stock').expect(200)
      .expect(({ body }) => expect(body.some((item: { id: string }) => item.id === product.body.id)).toBe(true));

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
    await cashierAgent.get('/auth/me').expect(401);
    await ownerAAgent.patch(`/users/${ownerA.id}`).send({ active: false }).expect(409);

    await ownerAAgent.post(`/products/${product.body.id}/adjust-stock`).send({
      quantityChange: -3,
      reason: 'Too many items',
    }).expect(422);
    await ownerAAgent.get(`/stockMovements?productId=${product.body.id}`).expect(200)
      .expect(({ body }) => expect(body).toHaveLength(0));
    await ownerAAgent.post(`/products/${product.body.id}/adjust-stock`).send({
      quantityChange: 0,
      reason: 'Invalid',
    }).expect(400);
    await ownerAAgent.post(`/products/${product.body.id}/adjust-stock`).send({
      quantityChange: 1,
      reason: 'Restock items',
    }).expect(201).expect(({ body }) => expect(body.stockQuantity).toBe(3));
    await ownerAAgent.get('/stockMovements').expect(200)
      .expect(({ body }) => {
        expect(body).toHaveLength(1);
        expect(body[0]).toMatchObject({ movementType: 'ADJUSTMENT', quantityChange: 1 });
      });
    await ownerAAgent.post('/sales').send({ items: [], paymentMethod: 'CASH' }).expect(400);
    await ownerAAgent.post('/sales').send({
      items: [{ productId: 'missing-product', quantity: 1 }],
      paymentMethod: 'CASH',
    }).expect(404);
    await ownerAAgent.post('/sales').send({
      totalAmount: 0.01,
      items: [{ productId: product.body.id, quantity: 1, unitPrice: 0.01 }],
      paymentMethod: 'CASH',
    }).expect(400);
    await ownerAAgent.post('/sales').send({
      items: [{ productId: product.body.id, quantity: 4 }],
      paymentMethod: 'CASH',
    }).expect(409);
    await ownerAAgent.get('/sales').expect(200).expect(({ body }) => expect(body).toHaveLength(0));
    await ownerAAgent.get(`/products/${product.body.id}`).expect(200)
      .expect(({ body }) => expect(body.stockQuantity).toBe(3));
    await ownerAAgent.get(`/stockMovements?productId=${product.body.id}`).expect(200)
      .expect(({ body }) => expect(body).toHaveLength(1));
    await ownerAAgent.post('/products').send({
      name: 'Invalid price product',
      sku: `P-${randomUUID().slice(0, 8)}`,
      sellingPrice: 0,
      stockQuantity: 1,
      lowStockThreshold: 0,
    }).expect(400);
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
      paymentMethod: 'CASH',
    }).expect(404);

    const sale = await ownerAAgent.post('/sales').send({
      items: [{ productId: product.body.id, quantity: 1 }],
      paymentMethod: 'CASH',
    }).expect(201).expect(({ body }) => {
      expect(body.totalAmount).toBe(1);
      expect(body.items[0].unitPrice).toBe(1);
    });
    await ownerAAgent.get(`/sales/${sale.body.id}`).expect(200);
    await ownerAAgent.get(`/saleItems?saleId=${sale.body.id}`).expect(200)
      .expect(({ body }) => expect(body).toHaveLength(1));
    await ownerBAgent.get('/products').expect(200).expect(({ body }) => expect(body).toHaveLength(0));
    await ownerBAgent.get(`/products/${product.body.id}`).expect(404);
    await ownerBAgent.patch(`/products/${product.body.id}`).send({ name: 'Cross-tenant update' }).expect(404);
    await ownerBAgent.delete(`/products/${product.body.id}`).expect(404);
    await ownerBAgent.post(`/products/${product.body.id}/adjust-stock`).send({
      quantityChange: 1,
      reason: 'Cross-tenant adjustment',
    }).expect(404);
    await ownerBAgent.post('/sales').send({
      items: [{ productId: product.body.id, quantity: 1 }],
      paymentMethod: 'CASH',
    }).expect(404);
    await ownerBAgent.get('/sales').expect(200).expect(({ body }) => expect(body).toHaveLength(0));
    await ownerBAgent.get(`/sales/${sale.body.id}`).expect(404);
    await ownerBAgent.patch(`/sales/${sale.body.id}/void`).expect(404);
    await ownerBAgent.get(`/saleItems?saleId=${sale.body.id}`).expect(404);
    await ownerBAgent.get('/users').expect(200).expect(({ body }) => expect(body).toHaveLength(1));
    await ownerBAgent.get(`/users/${cashier.body.id}`).expect(404);
    await ownerBAgent.get('/stockMovements').expect(200).expect(({ body }) => expect(body).toHaveLength(0));
    await ownerBAgent.get(`/stockMovements?productId=${product.body.id}`).expect(404);

    await ownerAAgent.patch(`/sales/${sale.body.id}/void`).expect(200)
      .expect(({ body }) => expect(body.status).toBe('VOIDED'));
    await ownerAAgent.patch(`/sales/${sale.body.id}/void`).expect(409);
    await ownerAAgent.get(`/products/${product.body.id}`).expect(200)
      .expect(({ body }) => expect(body.stockQuantity).toBe(3));
    await ownerAAgent.get('/stockMovements').expect(200)
      .expect(({ body }) => {
        expect(body).toHaveLength(3);
        expect(body.map((movement: { quantityChange: number }) => movement.quantityChange).sort())
          .toEqual([-1, 1, 1]);
      });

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
