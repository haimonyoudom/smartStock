import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { hash as hashBcrypt } from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';

describe('Vendra API E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const businessIds: string[] = [];

  async function registerOwner(label: string) {
    const agent = request.agent(app.getHttpServer());
    const email = `owner-${randomUUID()}@test.local`;
    const response = await agent.post('/auth/register').send({
      businessName: `${label} ${randomUUID().slice(0, 8)}`,
      businessType: 'Retail',
      name: 'Test Owner',
      email,
      password: 'password123',
    }).expect(201);

    expect(response.body).not.toHaveProperty('accessToken');
    expect(response.body.user).not.toHaveProperty('passwordHash');
    businessIds.push(response.body.user.businessId);
    return { agent, email, user: response.body.user };
  }

  function productBody(overrides: Record<string, unknown> = {}) {
    return {
      name: 'Test Product',
      sku: `SKU-${randomUUID().slice(0, 8)}`,
      sellingPrice: 3.25,
      stockQuantity: 10,
      lowStockThreshold: 1,
      ...overrides,
    };
  }

  async function createCashier(ownerAgent: ReturnType<typeof request.agent>) {
    const email = `cashier-${randomUUID()}@test.local`;
    const response = await ownerAgent.post('/users').send({
      name: 'Test Cashier',
      email,
      password: 'password123',
    }).expect(201);
    const agent = request.agent(app.getHttpServer());
    await agent.post('/auth/login').send({ email, password: 'password123' }).expect(200);
    return { agent, email, user: response.body };
  }

  async function createProduct(ownerAgent: ReturnType<typeof request.agent>, overrides: Record<string, unknown> = {}) {
    return ownerAgent.post('/products').send(productBody(overrides)).expect(201);
  }

  async function createSale(
    agent: ReturnType<typeof request.agent>,
    productId: string,
    quantity = 1,
  ) {
    return agent.post('/sales').send({
      items: [{ productId, quantity }],
      paymentMethod: 'CASH',
    }).expect(201);
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = module.createNestApplication();
    app.enableCors({ origin: true, credentials: true });
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));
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

  describe('POST /auth/register', () => {
    it('returns a public owner and stores an Argon2id password hash', async () => {
      const { user, email } = await registerOwner('Registration Success');
      const storedUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });

      expect(user.email).toBe(email);
      expect(user).not.toHaveProperty('password');
      expect(user).not.toHaveProperty('passwordHash');
      expect(storedUser?.passwordHash).toMatch(/^\$argon2id\$/);
    });

    it('returns 409 when the email is already registered', async () => {
      const { agent, email, user } = await registerOwner('Duplicate Registration');

      await agent.post('/auth/register').send({
        businessName: user.business.name,
        businessType: user.business.businessType,
        name: user.name,
        email,
        password: 'password123',
      }).expect(409);
    });
  });

  describe('POST /auth/login', () => {
    it('returns 200, sets an HttpOnly cookie, and upgrades legacy password hashes', async () => {
      const { agent, email, user } = await registerOwner('Login Success');
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashBcrypt('password123', 4) },
      });

      const response = await agent.post('/auth/login').send({
        email,
        password: 'password123',
      }).expect(200);
      expect(response.body).not.toHaveProperty('accessToken');
      expect(response.headers['set-cookie']?.[0]).toContain('HttpOnly');

      const upgradedUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      expect(upgradedUser?.passwordHash).toMatch(/^\$argon2id\$/);
      await agent.get('/auth/me').expect(200).expect(({ body }) => expect(body.email).toBe(email));
      await agent.post('/auth/logout').expect(204);
      await agent.get('/auth/me').expect(401);
    });

    it('returns 401 for a wrong password', async () => {
      const { email } = await registerOwner('Login Invalid Password');

      await request(app.getHttpServer()).post('/auth/login').send({
        email,
        password: 'wrong-password',
      }).expect(401);
    });

    it('rejects an invalid session cookie at GET /auth/me', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', 'smart-stock-session=not.a.valid.jwt')
        .expect(401);
    });
  });

  describe('POST /products', () => {
    it('returns 201 for an authenticated owner', async () => {
      const { agent } = await registerOwner('Product Create');
      const payload = productBody();

      const response = await agent.post('/products').send(payload).expect(201);
      expect(response.body).toMatchObject({
        name: payload.name,
        sku: payload.sku,
        sellingPrice: payload.sellingPrice,
      });
    });

    it('returns 401 without an authentication cookie', async () => {
      await request(app.getHttpServer()).post('/products').send(productBody()).expect(401);
    });

    it('returns 403 for a cashier', async () => {
      const { agent } = await registerOwner('Cashier Product Create');
      const cashier = await createCashier(agent);

      await cashier.agent.post('/products').send(productBody()).expect(403);
    });

    it('returns 400 for an invalid product body', async () => {
      const { agent } = await registerOwner('Invalid Product Create');

      await agent.post('/products').send({ name: 'x' }).expect(400);
      await agent.post('/products').send(productBody({ sellingPrice: 0 })).expect(400);
    });

    it('returns 409 for a duplicate SKU in the same business', async () => {
      const { agent } = await registerOwner('Duplicate SKU');
      const product = await createProduct(agent);

      await agent.post('/products').send(productBody({ sku: product.body.sku })).expect(409);
    });
  });

  describe('POST /sales', () => {
    it('returns 201 and calculates the sale total', async () => {
      const { agent } = await registerOwner('Sale Create');
      const product = await createProduct(agent, { sellingPrice: 4.5 });

      const sale = await createSale(agent, product.body.id, 2);
      expect(sale.body.totalAmount).toBe(9);
      expect(sale.body.items).toHaveLength(1);
      expect(sale.body.items[0]).toMatchObject({ quantity: 2, unitPrice: 4.5, subtotal: 9 });
    });

    it('returns 401 without an authentication cookie', async () => {
      await request(app.getHttpServer()).post('/sales').send({
        items: [{ productId: 'missing', quantity: 1 }],
        paymentMethod: 'CASH',
      }).expect(401);
    });

    it('returns 400 for empty items and an invalid payment method', async () => {
      const { agent } = await registerOwner('Invalid Sale');

      await agent.post('/sales').send({ items: [], paymentMethod: 'CASH' }).expect(400);
      await agent.post('/sales').send({
        items: [{ productId: 'missing', quantity: 1 }],
        paymentMethod: 'CRYPTO',
      }).expect(400);
      await agent.post('/sales').send({
        items: [{ productId: 'missing', quantity: 1, unitPrice: 0.01 }],
        paymentMethod: 'CASH',
        totalAmount: 0.01,
      }).expect(400);
    });

    it('returns 404 for a product outside the business', async () => {
      const { agent: ownerA } = await registerOwner('Missing Sale Product A');
      const { agent: ownerB } = await registerOwner('Missing Sale Product B');
      const product = await createProduct(ownerA);

      await ownerB.post('/sales').send({
        items: [{ productId: product.body.id, quantity: 1 }],
        paymentMethod: 'CASH',
      }).expect(404);
    });

    it('returns 409 when the sale quantity exceeds available stock', async () => {
      const { agent } = await registerOwner('Insufficient Sale Stock');
      const product = await createProduct(agent, { stockQuantity: 1 });

      await agent.post('/sales').send({
        items: [{ productId: product.body.id, quantity: 2 }],
        paymentMethod: 'CASH',
      }).expect(409);
      await agent.get('/sales').expect(200).expect(({ body }) => {
        expect(body.items).toHaveLength(0);
        expect(body).toMatchObject({ total: 0, page: 1, pageSize: 10 });
      });
    });

    it('returns 404 for an inactive product', async () => {
      const { agent } = await registerOwner('Inactive Sale Product');
      const product = await createProduct(agent);
      await agent.delete(`/products/${product.body.id}`).expect(204);

      await agent.post('/sales').send({
        items: [{ productId: product.body.id, quantity: 1 }],
        paymentMethod: 'CASH',
      }).expect(404);
    });
  });

  describe('PATCH /sales/:id/void', () => {
    it('returns 200 and restores stock when the owner voids a sale', async () => {
      const { agent } = await registerOwner('Void Sale Success');
      const product = await createProduct(agent, { stockQuantity: 3 });
      const sale = await createSale(agent, product.body.id, 2);

      await agent.patch(`/sales/${sale.body.id}/void`).expect(200)
        .expect(({ body }) => expect(body.status).toBe('VOIDED'));
      await agent.get(`/products/${product.body.id}`).expect(200)
        .expect(({ body }) => expect(body.stockQuantity).toBe(3));
    });

    it('returns 401 without an authentication cookie', async () => {
      await request(app.getHttpServer()).patch('/sales/missing/void').expect(401);
    });

    it("returns 404 when a cashier tries to void another user's sale", async () => {
      const { agent } = await registerOwner('Void Other Cashier Sale');
      const product = await createProduct(agent);
      const sale = await createSale(agent, product.body.id);
      const cashier = await createCashier(agent);

      await cashier.agent.patch(`/sales/${sale.body.id}/void`).expect(404);
    });

    it('returns 409 when a sale is already voided', async () => {
      const { agent } = await registerOwner('Void Sale Conflict');
      const product = await createProduct(agent);
      const sale = await createSale(agent, product.body.id);

      await agent.patch(`/sales/${sale.body.id}/void`).expect(200);
      await agent.patch(`/sales/${sale.body.id}/void`).expect(409);
    });
  });

  describe('GET /users', () => {
    it('returns 200 for an owner and scopes the list to that business', async () => {
      const { agent } = await registerOwner('Users List');

      await agent.get('/users').expect(200).expect(({ body }) => {
        expect(body.items).toHaveLength(1);
        expect(body.items[0].role).toBe('OWNER');
        expect(body.items[0]).not.toHaveProperty('passwordHash');
        expect(body).toMatchObject({ total: 1, page: 1, pageSize: 10 });
      });
    });

    it('returns 403 for a cashier', async () => {
      const { agent } = await registerOwner('Cashier Users List');
      const cashier = await createCashier(agent);

      await cashier.agent.get('/users').expect(403);
    });
  });

  describe('POST /users', () => {
    it('returns 201 when an owner creates a cashier', async () => {
      const { agent } = await registerOwner('Create Cashier');
      const response = await agent.post('/users').send({
        name: 'New Cashier',
        email: `new-cashier-${randomUUID()}@test.local`,
        password: 'password123',
      }).expect(201);

      expect(response.body.role).toBe('CASHIER');
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('returns 403 when a cashier tries to create another user', async () => {
      const { agent } = await registerOwner('Cashier Create User');
      const cashier = await createCashier(agent);

      await cashier.agent.post('/users').send({
        name: 'Forbidden Cashier',
        email: `forbidden-${randomUUID()}@test.local`,
        password: 'password123',
      }).expect(403);
    });

    it('returns 409 for a duplicate email', async () => {
      const { agent } = await registerOwner('Duplicate Cashier Email');
      const email = `duplicate-${randomUUID()}@test.local`;
      const payload = { name: 'Cashier', email, password: 'password123' };
      await agent.post('/users').send(payload).expect(201);

      await agent.post('/users').send(payload).expect(409);
    });
  });

  describe('Product and stock management', () => {
    it('allows owners to update and archive products, but denies cashier management', async () => {
      const { agent } = await registerOwner('Product Management');
      const product = await createProduct(agent, { lowStockThreshold: 10 });
      const cashier = await createCashier(agent);

      await agent.get('/products/low-stock').expect(200)
        .expect(({ body }) => expect(body.items.some((item: { id: string }) => item.id === product.body.id)).toBe(true));
      await cashier.agent.patch(`/products/${product.body.id}`).send({ name: 'Forbidden Update' }).expect(403);
      await cashier.agent.delete(`/products/${product.body.id}`).expect(403);
      await agent.patch(`/products/${product.body.id}`).send({ name: 'Updated Product' }).expect(200)
        .expect(({ body }) => expect(body.name).toBe('Updated Product'));
      await agent.delete(`/products/${product.body.id}`).expect(204);
      await agent.get(`/products/${product.body.id}`).expect(200)
        .expect(({ body }) => expect(body.active).toBe(false));
    });

    it('adjusts stock and rejects invalid quantities', async () => {
      const { agent } = await registerOwner('Stock Adjustment');
      const product = await createProduct(agent, { stockQuantity: 2 });

      await agent.post(`/products/${product.body.id}/adjust-stock`).send({
        quantityChange: 0,
        reason: 'Invalid',
      }).expect(400);
      await agent.post(`/products/${product.body.id}/adjust-stock`).send({
        quantityChange: -3,
        reason: 'Too many items',
      }).expect(422);
      await agent.post(`/products/${product.body.id}/adjust-stock`).send({
        quantityChange: 1,
        reason: 'Restock items',
      }).expect(201).expect(({ body }) => expect(body.stockQuantity).toBe(3));
      await agent.get('/stockMovements').expect(200).expect(({ body }) => {
        expect(body.items).toHaveLength(1);
        expect(body.items[0]).toMatchObject({ movementType: 'ADJUSTMENT', quantityChange: 1 });
        expect(body.total).toBe(1);
      });
    });

    it('requires a reason and records stock changes made through product editing', async () => {
      const { agent, user } = await registerOwner('Product Stock Edit');
      const product = await createProduct(agent, { stockQuantity: 4 });

      await agent.patch(`/products/${product.body.id}`).send({
        stockQuantity: 7,
      }).expect(400);
      await agent.get(`/products/${product.body.id}`).expect(200)
        .expect(({ body }) => expect(body.stockQuantity).toBe(4));

      await agent.patch(`/products/${product.body.id}`).send({
        stockQuantity: 7,
        reason: 'Stock count correction',
      }).expect(200).expect(({ body }) => expect(body.stockQuantity).toBe(7));

      await agent.get(`/stockMovements?productId=${product.body.id}`).expect(200).expect(({ body }) => {
        expect(body.items).toHaveLength(1);
        expect(body.items[0]).toMatchObject({
          productId: product.body.id,
          userId: user.id,
          movementType: 'ADJUSTMENT',
          quantityChange: 3,
          reason: 'Stock count correction',
        });
      });
    });
  });

  describe('Cashier session lifecycle', () => {
    it('revokes an inactive cashier session while preserving their sale history', async () => {
      const { agent, user: owner } = await registerOwner('Cashier Deactivation');
      const product = await createProduct(agent, { stockQuantity: 2 });
      const cashier = await createCashier(agent);
      await cashier.agent.post(`/products/${product.body.id}/adjust-stock`).send({
        quantityChange: 2,
        reason: 'Cashier restock',
      }).expect(201);
      const sale = await createSale(cashier.agent, product.body.id);

      await agent.patch(`/users/${cashier.user.id}`).send({ active: false }).expect(200);
      await cashier.agent.get('/auth/me').expect(401);
      await agent.get(`/sales/${sale.body.id}`).expect(200)
        .expect(({ body }) => expect(body.createdById).toBe(cashier.user.id));
      await agent.get(`/stockMovements?productId=${product.body.id}`).expect(200)
        .expect(({ body }) => {
          expect(body.items).toHaveLength(2);
          expect(body.items.map((movement: { movementType: string; quantityChange: number }) =>
            `${movement.movementType}:${movement.quantityChange}`).sort())
            .toEqual(['ADJUSTMENT:2', 'SALE:-1']);
        });
      await agent.patch(`/users/${owner.id}`).send({ active: false }).expect(409);
    });
  });

  describe('Cashier sales visibility', () => {
    it('limits cashier sale lists, details, items, and voids to their own sales', async () => {
      const { agent } = await registerOwner('Sales Visibility');
      const product = await createProduct(agent, { stockQuantity: 10 });
      const cashierA = await createCashier(agent);
      const cashierB = await createCashier(agent);
      const ownerSale = await createSale(agent, product.body.id);
      const cashierASale = await createSale(cashierA.agent, product.body.id);
      const cashierBSale = await createSale(cashierB.agent, product.body.id);

      await request(app.getHttpServer()).get('/sales').expect(401);
      await cashierA.agent.get('/sales').expect(200).expect(({ body }) => {
        expect(body.items).toHaveLength(1);
        expect(body.items[0].id).toBe(cashierASale.body.id);
        expect(body.total).toBe(1);
      });
      await cashierA.agent.get(`/sales/${cashierASale.body.id}`).expect(200);
      await cashierA.agent.get(`/sales/${ownerSale.body.id}`).expect(404);
      await cashierA.agent.get(`/sales/${cashierBSale.body.id}`).expect(404);
      await cashierA.agent.get(`/saleItems?saleId=${ownerSale.body.id}`).expect(404);
      await cashierA.agent.get('/saleItems').expect(200).expect(({ body }) => {
        expect(body.items).toHaveLength(1);
        expect(body.items[0].saleId).toBe(cashierASale.body.id);
        expect(body.total).toBe(1);
      });
      await cashierA.agent.patch(`/sales/${cashierBSale.body.id}/void`).expect(404);
      await agent.get(`/sales/${cashierASale.body.id}`).expect(200);
    });
  });

  describe('Concurrent sales', () => {
    it('does not oversell or leave a partial sale', async () => {
      const firstOwner = await registerOwner('Concurrent Sales');
      const product = await createProduct(firstOwner.agent, { stockQuantity: 1 });
      const secondAgent = request.agent(app.getHttpServer());
      await secondAgent.post('/auth/login').send({
        email: firstOwner.email,
        password: 'password123',
      }).expect(200);

      const results = await Promise.all([
        firstOwner.agent.post('/sales').send({
          items: [{ productId: product.body.id, quantity: 1 }],
          paymentMethod: 'CASH',
        }),
        secondAgent.post('/sales').send({
          items: [{ productId: product.body.id, quantity: 1 }],
          paymentMethod: 'CASH',
        }),
      ]);
      expect(results.map((result) => result.status).sort((a, b) => a - b)).toEqual([201, 409]);
      await firstOwner.agent.get(`/products/${product.body.id}`).expect(200)
        .expect(({ body }) => expect(body.stockQuantity).toBe(0));
      await firstOwner.agent.get('/sales').expect(200)
        .expect(({ body }) => expect(body.items).toHaveLength(1));
      await firstOwner.agent.get(`/stockMovements?productId=${product.body.id}`).expect(200)
        .expect(({ body }) => expect(body.items).toHaveLength(1));
    });
  });

  describe('Tenant isolation', () => {
    it('isolates products, sales, users, and stock movements across businesses', async () => {
      const tenantA = await registerOwner('Tenant A');
      const tenantB = await registerOwner('Tenant B');
      const product = await createProduct(tenantA.agent, { stockQuantity: 2 });
      const cashier = await createCashier(tenantA.agent);
      const sale = await createSale(tenantA.agent, product.body.id);

      await tenantB.agent.get('/products').expect(200).expect(({ body }) => expect(body.items).toHaveLength(0));
      await tenantB.agent.get(`/products/${product.body.id}`).expect(404);
      await tenantB.agent.patch(`/products/${product.body.id}`).send({ name: 'Cross-tenant update' }).expect(404);
      await tenantB.agent.delete(`/products/${product.body.id}`).expect(404);
      await tenantB.agent.post(`/products/${product.body.id}/adjust-stock`).send({
        quantityChange: 1,
        reason: 'Cross-tenant adjustment',
      }).expect(404);
      await tenantB.agent.post('/sales').send({
        items: [{ productId: product.body.id, quantity: 1 }],
        paymentMethod: 'CASH',
      }).expect(404);
      await tenantB.agent.get('/sales').expect(200).expect(({ body }) => expect(body.items).toHaveLength(0));
      await tenantB.agent.get(`/sales/${sale.body.id}`).expect(404);
      await tenantB.agent.patch(`/sales/${sale.body.id}/void`).expect(404);
      await tenantB.agent.get(`/saleItems?saleId=${sale.body.id}`).expect(404);
      await tenantB.agent.get('/users').expect(200).expect(({ body }) => expect(body.items).toHaveLength(1));
      await tenantB.agent.get(`/users/${cashier.user.id}`).expect(404);
      await tenantB.agent.get('/stockMovements').expect(200).expect(({ body }) => expect(body.items).toHaveLength(0));
      await tenantB.agent.get(`/stockMovements?productId=${product.body.id}`).expect(404);
    });

    it('rejects disallowed cross-origin product writes', async () => {
      const { agent } = await registerOwner('Origin Protection');

      await agent.post('/products')
        .set('Origin', 'https://attacker.example')
        .send(productBody())
        .expect(403);
    });
  });
});
