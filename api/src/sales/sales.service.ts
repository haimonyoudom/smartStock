import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserRole, type Product } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { PrismaService } from '../database/prisma.service.js';
import { CreateSaleDto } from './dto/create-sale.dto.js';
import { SaleQueryDto } from './dto/sale-query.dto.js';
import { paginated } from '../common/pagination.js';
import { SaleItemQueryDto } from './dto/sale-item-query.dto.js';

type SalesAccess = Pick<AuthenticatedUser, 'id' | 'businessId' | 'role'>;

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: SalesAccess, query: SaleQueryDto = new SaleQueryDto()) {
    const scope = this.saleScope(user);
    const where: Prisma.SaleWhereInput = {
      ...scope,
      ...(query.status ? { status: query.status } : {}),
      ...(query.from || query.to
        ? {
            saleDate: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.sale.findMany({
        where,
        include: { items: true },
        orderBy: { saleDate: query.sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.sale.count({ where }),
    ]);
    return paginated(items, total, page, pageSize);
  }

  async findOne(id: string, user: SalesAccess) {
    const sale = await this.prisma.sale.findFirst({
      where: { id, ...this.saleScope(user) },
      include: { items: true },
    });
    if (!sale) throw new NotFoundException(`Sale ${id} not found`);
    return sale;
  }

  async findItems(
    user: SalesAccess,
    query: SaleItemQueryDto = new SaleItemQueryDto(),
  ) {
    const { saleId, page, pageSize, sortOrder } = query;
    if (saleId) await this.findOne(saleId, user);
    const where = { sale: this.saleScope(user), ...(saleId ? { saleId } : {}) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.saleItem.findMany({
        where,
        orderBy: { id: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.saleItem.count({ where }),
    ]);
    return paginated(items, total, page, pageSize);
  }

  async create(dto: CreateSaleDto, user: SalesAccess) {
    const requested = new Map<string, number>();
    for (const item of dto.items) {
      requested.set(
        item.productId,
        (requested.get(item.productId) ?? 0) + item.quantity,
      );
    }

    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const products: { product: Product; quantity: number }[] = [];
      for (const [productId, quantity] of requested) {
        const product = await tx.product.findFirst({
          where: { id: productId, businessId: user.businessId },
        });
        if (!product || !product.active)
          throw new NotFoundException(`Product ${productId} not found`);
        if (product.stockQuantity < quantity) {
          throw new ConflictException(
            `Insufficient stock for product ${productId}`,
          );
        }
        products.push({ product, quantity });
      }

      const items = dto.items.map((item) => {
        const product = products.find(
          (entry) => entry.product.id === item.productId,
        )!.product;
        const subtotal = this.round(product.sellingPrice * item.quantity);
        return {
          productId: product.id,
          quantity: item.quantity,
          unitPrice: product.sellingPrice,
          subtotal,
        };
      });

      const sale = await tx.sale.create({
        data: {
          businessId: user.businessId,
          saleNumber: randomUUID(),
          createdById: user.id,
          totalAmount: this.round(
            items.reduce((sum, item) => sum + item.subtotal, 0),
          ),
          paymentMethod: dto.paymentMethod,
          items: { create: items },
        },
        include: { items: true },
      });

      for (const entry of products) {
        const updated = await tx.product.updateMany({
          where: {
            id: entry.product.id,
            businessId: user.businessId,
            active: true,
            stockQuantity: { gte: entry.quantity },
          },
          data: { stockQuantity: { decrement: entry.quantity } },
        });
        if (updated.count !== 1) {
          throw new ConflictException(
            `Insufficient stock for product ${entry.product.id}`,
          );
        }
        await tx.stockMovement.create({
          data: {
            businessId: user.businessId,
            productId: entry.product.id,
            userId: user.id,
            movementType: 'SALE',
            quantityChange: -entry.quantity,
            reason: 'SALE',
          },
        });
      }
      return sale;
    });
  }

  async void(id: string, user: SalesAccess) {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const sale = await tx.sale.findFirst({
        where: { id, ...this.saleScope(user) },
        include: { items: true },
      });
      if (!sale) throw new NotFoundException(`Sale ${id} not found`);
      if (sale.status !== 'COMPLETED')
        throw new ConflictException('Sale is not completed');

      const voided = await tx.sale.updateMany({
        where: { id, ...this.saleScope(user), status: 'COMPLETED' },
        data: { status: 'VOIDED' },
      });
      if (voided.count !== 1)
        throw new ConflictException('Sale is not completed');

      const quantities = new Map<string, number>();
      for (const item of sale.items) {
        quantities.set(
          item.productId,
          (quantities.get(item.productId) ?? 0) + item.quantity,
        );
      }

      for (const [productId, quantity] of quantities) {
        const restored = await tx.product.updateMany({
          where: { id: productId, businessId: user.businessId },
          data: { stockQuantity: { increment: quantity } },
        });
        if (restored.count !== 1) {
          throw new ConflictException(
            `Unable to restore stock for product ${productId}`,
          );
        }

        await tx.stockMovement.create({
          data: {
            businessId: user.businessId,
            productId,
            userId: user.id,
            movementType: 'ADJUSTMENT',
            quantityChange: quantity,
            reason: `Voided sale ${sale.id}`,
          },
        });
      }

      return tx.sale.findFirstOrThrow({
        where: { id, ...this.saleScope(user) },
        include: { items: true },
      });
    });
  }

  private saleScope(user: SalesAccess): Prisma.SaleWhereInput {
    return {
      businessId: user.businessId,
      ...(user.role === UserRole.CASHIER ? { createdById: user.id } : {}),
    };
  }

  private round(value: number) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
