import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { createPrismaMock } from '../testing/prisma-mock.js';
import { aProduct } from '../testing/fixtures.js';
import { ProductsService } from './products.service.js';
import { ProductQueryDto } from './dto/product-query.dto.js';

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

    await expect(service.update('product-a', { name: 'Updated' }, 'business-a', 'owner-a'))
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

  it('converts a duplicate SKU Prisma error to a conflict', async () => {
    prisma.product.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      { code: 'P2002', clientVersion: '7.10.1' },
    ));

    await expect(service.create({
      name: 'Coffee',
      sku: 'COF-1',
      sellingPrice: 3.25,
      stockQuantity: 10,
      lowStockThreshold: 2,
    }, 'business-a')).rejects.toThrow(ConflictException);
  });

  it('rejects product updates with an empty DTO', async () => {
    prisma.product.findFirst.mockResolvedValue(aProduct({ id: 'product-a', businessId: 'business-a' }));

    await expect(service.update('product-a', {}, 'business-a', 'owner-a')).rejects.toThrow(BadRequestException);
    expect(prisma.product.updateMany).not.toHaveBeenCalled();
  });

  it('requires a reason and records stock changes made while editing', async () => {
    prisma.product.findFirst.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 4,
    }));
    prisma.product.updateMany.mockResolvedValue({ count: 1 });
    prisma.stockMovement.create.mockResolvedValue({});
    prisma.product.findUniqueOrThrow.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 7,
    }));

    await expect(service.update('product-a', {
      stockQuantity: 7,
      reason: '  Restock  ',
    }, 'business-a', 'owner-a')).resolves.toMatchObject({ stockQuantity: 7 });

    expect(prisma.product.updateMany).toHaveBeenCalledWith({
      where: { id: 'product-a', businessId: 'business-a', stockQuantity: 4 },
      data: { stockQuantity: 7 },
    });
    expect(prisma.stockMovement.create).toHaveBeenCalledWith({
      data: {
        businessId: 'business-a',
        productId: 'product-a',
        userId: 'owner-a',
        movementType: 'ADJUSTMENT',
        quantityChange: 3,
        reason: 'Restock',
      },
    });
  });

  it('does not require a reason or record movement when edited stock is unchanged', async () => {
    prisma.product.findFirst.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 4,
    }));
    prisma.product.updateMany.mockResolvedValue({ count: 1 });
    prisma.product.findUniqueOrThrow.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 4,
    }));

    await service.update('product-a', { stockQuantity: 4 }, 'business-a', 'owner-a');

    expect(prisma.stockMovement.create).not.toHaveBeenCalled();
  });

  it('rejects a stock change without a reason', async () => {
    prisma.product.findFirst.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 4,
    }));

    await expect(service.update('product-a', {
      stockQuantity: 7,
    }, 'business-a', 'owner-a')).rejects.toThrow(BadRequestException);
    expect(prisma.product.updateMany).not.toHaveBeenCalled();
    expect(prisma.stockMovement.create).not.toHaveBeenCalled();
  });

  it('returns not found when no product is archived', async () => {
    prisma.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.remove('product-a', 'business-a')).rejects.toThrow(NotFoundException);
  });

  it('adjusts stock and records the movement transactionally', async () => {
    prisma.product.findFirst.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 4,
    }));
    prisma.product.updateMany.mockResolvedValue({ count: 1 });
    prisma.stockMovement.create.mockResolvedValue({});
    prisma.product.findUniqueOrThrow.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 6,
    }));

    await expect(service.adjustStock('product-a', {
      quantityChange: 2,
      reason: 'Restock',
    }, 'business-a', 'owner-a')).resolves.toMatchObject({ stockQuantity: 6 });
    expect(prisma.stockMovement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ quantityChange: 2, movementType: 'ADJUSTMENT' }),
    });
  });

  it('paginates tenant-scoped product search and applies search before counting', async () => {
    prisma.product.findMany.mockResolvedValue([aProduct({ id: 'product-a', businessId: 'business-a' })]);
    prisma.product.count.mockResolvedValue(1);
    const query = Object.assign(new ProductQueryDto(), {
      search: 'coffee',
      active: true,
      page: 2,
      pageSize: 5,
      sortBy: 'name',
      sortOrder: 'asc',
    });

    await expect(service.findAll('business-a', query)).resolves.toEqual({
      items: [expect.objectContaining({ id: 'product-a', businessId: 'business-a' })],
      total: 1,
      page: 2,
      pageSize: 5,
    });
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        businessId: 'business-a',
        active: true,
        OR: [
          { name: { contains: 'coffee', mode: 'insensitive' } },
          { sku: { contains: 'coffee', mode: 'insensitive' } },
        ],
      },
      skip: 5,
      take: 5,
    }));
  });

  it('rejects a stock adjustment that would make quantity negative', async () => {
    prisma.product.findFirst.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 1,
    }));
    prisma.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.adjustStock('product-a', {
      quantityChange: -2,
      reason: 'Damaged',
    }, 'business-a', 'owner-a')).rejects.toThrow(UnprocessableEntityException);
    expect(prisma.stockMovement.create).not.toHaveBeenCalled();
  });

  it('does not adjust stock for a product owned by another business', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(service.adjustStock('product-b', {
      quantityChange: 2,
      reason: 'Restock',
    }, 'business-a', 'owner-a')).rejects.toThrow(NotFoundException);
    expect(prisma.product.updateMany).not.toHaveBeenCalled();
  });
});
