import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';
import { AdjustStockDto } from './dto/adjust-stock.dto.js';
import { StockMovementQueryDto } from './dto/stock-movement-query.dto.js';
import { paginated } from '../common/pagination.js';

@Injectable()
export class StockMovementsService {
  constructor(private readonly prisma: PrismaService) {}
  async findAll(businessId: string, productIdOrQuery?: string | StockMovementQueryDto) {
    const query = typeof productIdOrQuery === 'string'
      ? Object.assign(new StockMovementQueryDto(), { productId: productIdOrQuery })
      : productIdOrQuery ?? new StockMovementQueryDto();
    const where: Prisma.StockMovementWhereInput = {
      businessId,
      ...(query.productId ? { productId: query.productId } : {}),
    };
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.stockMovement.findMany({
        where,
        orderBy: { createdAt: query.sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.stockMovement.count({ where }),
    ]);
    return paginated(items, total, page, pageSize);
  }
  async adjust(productId: string, dto: AdjustStockDto, businessId: string, userId: string) {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const product = await tx.product.findFirst({ where: { id: productId, businessId } });
      if (!product) throw new NotFoundException(`Product ${productId} not found`);
      const updated = await tx.product.updateMany({
        where: {
          id: productId,
          businessId,
          ...(dto.quantityChange < 0 ? { stockQuantity: { gte: -dto.quantityChange } } : {}),
        },
        data: { stockQuantity: { increment: dto.quantityChange } },
      });
      if (updated.count !== 1) throw new UnprocessableEntityException('Stock cannot be negative');
      await tx.stockMovement.create({ data: { businessId, productId, userId, movementType: 'ADJUSTMENT', quantityChange: dto.quantityChange, reason: dto.reason } });
      return tx.product.findUniqueOrThrow({ where: { id: productId } });
    });
  }
  async ensureProductExists(productId: string, businessId: string) {
    if (!await this.prisma.product.findFirst({ where: { id: productId, businessId }, select: { id: true } })) throw new NotFoundException(`Product ${productId} not found`);
  }
}
