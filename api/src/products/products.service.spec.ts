import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { createPrismaMock } from '../testing/prisma-mock.js';
import { aProduct } from '../testing/fixtures.js';
import { ProductsService } from './products.service.js';

describe('ProductsService', () => {
  let service: ProductsService;
  const prisma = createPrismaMock();

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProductsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('scopes product lookup to the authenticated business', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(service.findOne('product-b', 'business-a')).rejects.toThrow(NotFoundException);
    expect(prisma.product.findFirst).toHaveBeenCalledWith({
      where: { id: 'product-b', businessId: 'business-a' },
    });
  });

  it('archives a product using a tenant-scoped update', async () => {
    prisma.product.updateMany.mockResolvedValue({ count: 1 });

    await service.remove('product-a', 'business-a');

    expect(prisma.product.updateMany).toHaveBeenCalledWith({
      where: { id: 'product-a', businessId: 'business-a' },
      data: { active: false },
    });
  });

  it('does not update a product if the tenant-scoped record disappears', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 'product-a' });
    prisma.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.update('product-a', { name: 'Updated' }, 'business-a'))
      .rejects.toThrow(NotFoundException);
    expect(prisma.product.updateMany).toHaveBeenCalledWith({
      where: { id: 'product-a', businessId: 'business-a' },
      data: { name: 'Updated' },
    });
  });

  it('creates a product within the authenticated business', async () => {
    const created = aProduct({ id: 'product-a', businessId: 'business-a', sku: 'COF-1' });
    prisma.product.create.mockResolvedValue(created);

    await expect(service.create({
      name: 'Coffee',
      sku: 'COF-1',
      sellingPrice: 3.25,
      stockQuantity: 10,
      lowStockThreshold: 2,
      active: true,
    }, 'business-a')).resolves.toEqual(created);

    expect(prisma.product.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        businessId: 'business-a',
        name: 'Coffee',
        sellingPrice: 3.25,
        stockQuantity: 10,
      }),
    });
  });

  it('detects only active low-stock products in the authenticated business', async () => {
    prisma.product.findMany.mockResolvedValue([
      aProduct({ id: 'low', stockQuantity: 1, lowStockThreshold: 2 }),
      aProduct({ id: 'ok', stockQuantity: 5, lowStockThreshold: 2 }),
    ]);

    await expect(service.findLowStock('business-a')).resolves.toEqual([
      aProduct({ id: 'low', stockQuantity: 1, lowStockThreshold: 2 }),
    ]);
  });
});
