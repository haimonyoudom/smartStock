import { BadRequestException, ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';
import { AdjustStockDto } from '../stock-movements/dto/adjust-stock.dto.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}
  async findAll(businessId: string) { return this.prisma.product.findMany({ where: { businessId }, orderBy: { name: 'asc' } }); }
  async findLowStock(businessId: string) {
    const items = await this.prisma.product.findMany({ where: { businessId, active: true }, orderBy: { stockQuantity: 'asc' } });
    return items.filter((product) => product.stockQuantity <= product.lowStockThreshold);
  }
  async findOne(id: string, businessId: string) {
    const product = await this.prisma.product.findFirst({ where: { id, businessId } });
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return product;
  }
  async create(dto: CreateProductDto, businessId: string) {
    try {
      return await this.prisma.product.create({
        data: {
          businessId,
          name: dto.name,
          sku: dto.sku,
          sellingPrice: dto.sellingPrice,
          stockQuantity: dto.stockQuantity,
          lowStockThreshold: dto.lowStockThreshold,
          active: dto.active ?? true,
        },
      });
    }
    catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && 'code' in error && error.code === 'P2002') {
        throw new ConflictException(`SKU ${dto.sku} is already in use`);
      }
      throw error;
    }
  }
  async update(id: string, dto: UpdateProductDto, businessId: string, userId: string) {
    const { reason, ...data } = dto;
    if (!Object.keys(data).length) throw new BadRequestException('At least one field is required');
    try {
      return await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        const product = await tx.product.findFirst({ where: { id, businessId } });
        if (!product) throw new NotFoundException(`Product ${id} not found`);

        const quantityChange = data.stockQuantity === undefined
          ? 0
          : data.stockQuantity - product.stockQuantity;
        const movementReason = reason?.trim();
        if (quantityChange !== 0 && (!movementReason || movementReason.length < 2)) {
          throw new BadRequestException('A reason is required when changing stock');
        }

        const updated = await tx.product.updateMany({
          where: {
            id,
            businessId,
            ...(quantityChange !== 0 ? { stockQuantity: product.stockQuantity } : {}),
          },
          data,
        });
        if (updated.count !== 1) {
          if (quantityChange !== 0) {
            throw new ConflictException('Stock changed while editing; refresh the product and try again');
          }
          throw new NotFoundException(`Product ${id} not found`);
        }

        if (quantityChange !== 0) {
          await tx.stockMovement.create({
            data: {
              businessId,
              productId: id,
              userId,
              movementType: 'ADJUSTMENT',
              quantityChange,
              reason: movementReason,
            },
          });
        }

        return tx.product.findUniqueOrThrow({ where: { id } });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('SKU is already in use');
      }
      throw error;
    }
  }
  async remove(id: string, businessId: string) {
    const archived = await this.prisma.product.updateMany({
      where: { id, businessId },
      data: { active: false },
    });
    if (archived.count !== 1) throw new NotFoundException(`Product ${id} not found`);
  }
  async adjustStock(id: string, dto: AdjustStockDto, businessId: string, userId: string) {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const product = await tx.product.findFirst({ where: { id, businessId } });
      if (!product) throw new NotFoundException(`Product ${id} not found`);
      const updated = await tx.product.updateMany({
        where: {
          id,
          businessId,
          ...(dto.quantityChange < 0 ? { stockQuantity: { gte: -dto.quantityChange } } : {}),
        },
        data: { stockQuantity: { increment: dto.quantityChange } },
      });
      if (updated.count !== 1) throw new UnprocessableEntityException('Stock cannot be negative');
      await tx.stockMovement.create({ data: { businessId, productId: id, userId, movementType: 'ADJUSTMENT', quantityChange: dto.quantityChange, reason: dto.reason } });
      return tx.product.findUniqueOrThrow({ where: { id } });
    });
  }
}
