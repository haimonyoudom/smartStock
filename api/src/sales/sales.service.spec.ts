import { NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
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
    sale: { findMany: vi.fn(), findFirst: vi.fn() },
    saleItem: { findMany: vi.fn() },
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

    await expect(service.void('sale-b', {
      id: 'user-a',
      businessId: 'business-a',
      role: UserRole.OWNER,
    })).rejects.toThrow(NotFoundException);
    expect(tx.sale.findFirst).toHaveBeenCalledWith({
      where: { id: 'sale-b', businessId: 'business-a' },
      include: { items: true },
    });
    expect(tx.product.updateMany).not.toHaveBeenCalled();
    expect(tx.stockMovement.create).not.toHaveBeenCalled();
  });

  it('scopes cashier sale lists and details to their own business sales', async () => {
    const cashier = { id: 'cashier-a', businessId: 'business-a', role: UserRole.CASHIER };
    prisma.sale.findMany.mockResolvedValue([]);
    await service.findAll(cashier);
    expect(prisma.sale.findMany).toHaveBeenCalledWith({
      where: { businessId: 'business-a', createdById: 'cashier-a' },
      include: { items: true },
      orderBy: { saleDate: 'desc' },
    });

    prisma.sale.findFirst.mockResolvedValue(null);
    await expect(service.findOne('sale-b', cashier)).rejects.toThrow(NotFoundException);
    expect(prisma.sale.findFirst).toHaveBeenCalledWith({
      where: { id: 'sale-b', businessId: 'business-a', createdById: 'cashier-a' },
      include: { items: true },
    });
  });

  it('scopes owner sales to the business without restricting creators', async () => {
    prisma.sale.findMany.mockResolvedValue([]);
    await service.findAll({ id: 'owner-a', businessId: 'business-a', role: UserRole.OWNER });
    expect(prisma.sale.findMany).toHaveBeenCalledWith({
      where: { businessId: 'business-a' },
      include: { items: true },
      orderBy: { saleDate: 'desc' },
    });
  });
});
