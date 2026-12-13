import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { createPrismaMock } from '../testing/prisma-mock.js';
import { aProduct } from '../testing/fixtures.js';
import { StockMovementsService } from './stock-movements.service.js';

describe('StockMovementsService', () => {
  const prisma = createPrismaMock();
  const tx = prisma;
  let service: StockMovementsService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [StockMovementsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(StockMovementsService);
  });

  it('increments stock and records an adjustment', async () => {
    tx.product.findFirst.mockResolvedValue(aProduct({ id: 'product-a', stockQuantity: 2 }));
    tx.product.updateMany.mockResolvedValue({ count: 1 });
    tx.stockMovement.create.mockResolvedValue({});
    tx.product.findUniqueOrThrow.mockResolvedValue({ id: 'product-a', stockQuantity: 5 });

    await expect(service.adjust('product-a', {
      quantityChange: 3,
      reason: 'Restock',
    }, 'business-a', 'owner-a')).resolves.toMatchObject({ stockQuantity: 5 });

    expect(tx.product.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'product-a', businessId: 'business-a' },
      data: { stockQuantity: { increment: 3 } },
    }));
    expect(tx.stockMovement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        movementType: 'ADJUSTMENT',
        quantityChange: 3,
        reason: 'Restock',
      }),
    });
  });

  it('rejects an adjustment that would make stock negative', async () => {
    tx.product.findFirst.mockResolvedValue(aProduct({ id: 'product-a', stockQuantity: 2 }));
    tx.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.adjust('product-a', {
      quantityChange: -3,
      reason: 'Damaged items',
    }, 'business-a', 'owner-a')).rejects.toThrow(UnprocessableEntityException);
    expect(tx.stockMovement.create).not.toHaveBeenCalled();
  });

  it('returns not found for another business product', async () => {
    tx.product.findFirst.mockResolvedValue(null);

    await expect(service.adjust('product-b', {
      quantityChange: 1,
      reason: 'Restock',
    }, 'business-a', 'owner-a')).rejects.toThrow(NotFoundException);
  });
});
