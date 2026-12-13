import { ConflictException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../database/prisma.service.js';
import { createPrismaMock } from '../testing/prisma-mock.js';
import { aProduct } from '../testing/fixtures.js';
import { CreateSaleDto, PAYMENT_METHODS } from './dto/create-sale.dto.js';
import { SalesService } from './sales.service.js';

describe('SalesService', () => {
  let service: SalesService;
  const prisma = createPrismaMock();
  const tx = prisma;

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

  it.each(PAYMENT_METHODS)('validates and saves the %s payment method', async (paymentMethod) => {
    const dto = plainToInstance(CreateSaleDto, {
      paymentMethod,
      items: [{ productId: 'product-a', quantity: 1 }],
    });
    expect(await validate(dto)).toEqual([]);

    tx.product.findFirst.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 5,
      sellingPrice: 12.5,
    }));
    tx.sale.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: 'sale-a', ...data, paymentMethod, items: [] }),
    );
    tx.product.updateMany.mockResolvedValue({ count: 1 });
    tx.stockMovement.create.mockResolvedValue({});

    const sale = await service.create(dto, {
      id: 'cashier-a',
      businessId: 'business-a',
      role: UserRole.CASHIER,
    });

    expect(tx.product.findFirst).toHaveBeenCalledWith({
      where: { id: 'product-a', businessId: 'business-a' },
    });
    expect(tx.sale.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ businessId: 'business-a', paymentMethod }),
      include: { items: true },
    }));
    expect(sale.paymentMethod).toBe(paymentMethod);
  });

  it.each([
    { paymentMethod: 'CRYPTO', items: [{ productId: 'product-a', quantity: 1 }] },
    { items: [{ productId: 'product-a', quantity: 1 }] },
  ])('rejects unsupported or missing payment methods', async (data) => {
    const errors = await validate(plainToInstance(CreateSaleDto, data));
    expect(errors.some((error) => error.property === 'paymentMethod')).toBe(true);
  });

  it('calculates item subtotals and the sale total, then decrements stock', async () => {
    tx.product.findFirst.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 5,
      sellingPrice: 12.5,
    }));
    tx.sale.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: 'sale-a', ...data, items: data.items.create }),
    );
    tx.product.updateMany.mockResolvedValue({ count: 1 });
    tx.stockMovement.create.mockResolvedValue({});
    const dto = plainToInstance(CreateSaleDto, {
      paymentMethod: 'CASH',
      items: [{ productId: 'product-a', quantity: 2 }],
    });

    const sale = await service.create(dto, {
      id: 'cashier-a',
      businessId: 'business-a',
      role: UserRole.CASHIER,
    });

    expect(sale.totalAmount).toBe(25);
    expect(tx.sale.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        totalAmount: 25,
        items: { create: [{ productId: 'product-a', quantity: 2, unitPrice: 12.5, subtotal: 25 }] },
      }),
    }));
    expect(tx.product.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: { stockQuantity: { decrement: 2 } },
    }));
  });

  it('rejects sales when requested stock is insufficient', async () => {
    tx.product.findFirst.mockResolvedValue(aProduct({
      id: 'product-a',
      businessId: 'business-a',
      stockQuantity: 1,
      sellingPrice: 12.5,
    }));
    const dto = plainToInstance(CreateSaleDto, {
      paymentMethod: 'CASH',
      items: [{ productId: 'product-a', quantity: 2 }],
    });

    await expect(service.create(dto, {
      id: 'owner-a',
      businessId: 'business-a',
      role: UserRole.OWNER,
    })).rejects.toThrow(ConflictException);
    expect(tx.sale.create).not.toHaveBeenCalled();
  });
});
