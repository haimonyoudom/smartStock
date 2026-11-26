import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { SalesService } from './sales.service.js';

describe('SalesService', () => {
  let service: SalesService;
  const tx = {
    sale: { findFirst: vi.fn() },
    product: { updateMany: vi.fn() },
    stockMovement: { create: vi.fn() },
  };
  const prisma = {
    $transaction: vi.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [SalesService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<SalesService>(SalesService);
  });

  it('does not void a sale outside the authenticated business', async () => {
    tx.sale.findFirst.mockResolvedValue(null);

    await expect(service.void('sale-b', 'business-a', 'user-a')).rejects.toThrow(NotFoundException);
    expect(tx.sale.findFirst).toHaveBeenCalledWith({
      where: { id: 'sale-b', businessId: 'business-a' },
      include: { items: true },
    });
    expect(tx.product.updateMany).not.toHaveBeenCalled();
    expect(tx.stockMovement.create).not.toHaveBeenCalled();
  });
});
