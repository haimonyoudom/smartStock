import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service.js';
import { Prisma, type Product } from '@prisma/client';
import { CreateSaleDto } from './dto/create-sale.dto.js';

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}
  findAll(businessId: string) { return this.prisma.sale.findMany({ where: { businessId }, include: { items: true }, orderBy: { saleDate: 'desc' } }); }
  async findOne(id: string, businessId: string) {
    const sale = await this.prisma.sale.findFirst({ where: { id, businessId }, include: { items: true } });
    if (!sale) throw new NotFoundException(`Sale ${id} not found`);
    return sale;
  }
  async findItems(businessId: string, saleId?: string) {
    if (saleId) await this.findOne(saleId, businessId);
    return this.prisma.saleItem.findMany({ where: { sale: { businessId }, ...(saleId ? { saleId } : {}) } });
  }
  async create(dto: CreateSaleDto, businessId: string, userId: string) {
    const requested = new Map<string, number>();
    for (const item of dto.items) requested.set(item.productId, (requested.get(item.productId) ?? 0) + item.quantity);
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const products: { product: Product; quantity: number }[] = [];
      for (const [productId, quantity] of requested) {
        const product = await tx.product.findFirst({ where: { id: productId, businessId } });
        if (!product || !product.active) throw new NotFoundException(`Product ${productId} not found`);
        if (product.stockQuantity < quantity) throw new ConflictException(`Insufficient stock for product ${productId}`);
        products.push({ product, quantity });
      }
      const items = dto.items.map((item) => {
        const product = products.find((entry) => entry.product.id === item.productId)!.product;
        const subtotal = this.round(product.sellingPrice * item.quantity);
        return { productId: product.id, quantity: item.quantity, unitPrice: product.sellingPrice, subtotal };
      });
      const sale = await tx.sale.create({
        data: {
          businessId,
          saleNumber: randomUUID(),
          createdById: userId,
          totalAmount: this.round(items.reduce((sum, item) => sum + item.subtotal, 0)),
          items: { create: items },
        },
        include: { items: true },
      });
      for (const entry of products) {
        const updated = await tx.product.updateMany({
          where: { id: entry.product.id, businessId, active: true, stockQuantity: { gte: entry.quantity } },
          data: { stockQuantity: { decrement: entry.quantity } },
        });
        if (updated.count !== 1) throw new ConflictException(`Insufficient stock for product ${entry.product.id}`);
        await tx.stockMovement.create({ data: { businessId, productId: entry.product.id, userId, movementType: 'SALE', quantityChange: -entry.quantity, reason: 'SALE' } });
      }
      return sale;
    });
  }

  async void(id: string, businessId: string, userId: string) {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const sale = await tx.sale.findFirst({
        where: { id, businessId },
        include: { items: true },
      });
      if (!sale) throw new NotFoundException(`Sale ${id} not found`);
      if (sale.status !== 'COMPLETED') throw new ConflictException('Sale is not completed');

      const voided = await tx.sale.updateMany({
        where: { id, businessId, status: 'COMPLETED' },
        data: { status: 'VOIDED' },
      });
      if (voided.count !== 1) throw new ConflictException('Sale is not completed');

      const quantities = new Map<string, number>();
      for (const item of sale.items) {
        quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
      }

      for (const [productId, quantity] of quantities) {
        const restored = await tx.product.updateMany({
          where: { id: productId, businessId },
          data: { stockQuantity: { increment: quantity } },
        });
        if (restored.count !== 1) {
          throw new ConflictException(`Unable to restore stock for product ${productId}`);
        }

        await tx.stockMovement.create({
          data: {
            businessId,
            productId,
            userId,
            movementType: 'ADJUSTMENT',
            quantityChange: quantity,
            reason: `Voided sale ${sale.id}`,
          },
        });
      }

      return tx.sale.findFirstOrThrow({
        where: { id, businessId },
        include: { items: true },
      });
    });
  }

  private round(value: number) { return Math.round((value + Number.EPSILON) * 100) / 100; }
}
