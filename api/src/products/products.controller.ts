import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UserRole } from '@prisma/client';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { AdjustStockDto } from '../stock-movements/dto/adjust-stock.dto.js';
import { ProductsService } from './products.service.js';

@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(@Req() req: Request & { user: { businessId: string } }) {
    return this.productsService.findAll(req.user.businessId);
  }

  @Get('low-stock')
  findLowStock(@Req() req: Request & { user: { businessId: string } }) {
    return this.productsService.findLowStock(req.user.businessId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: Request & { user: { businessId: string } }) {
    return this.productsService.findOne(id, req.user.businessId);
  }

  @Post()
  @Roles(UserRole.OWNER)
  create(@Body() dto: CreateProductDto, @Req() req: Request & { user: { businessId: string } }) {
    return this.productsService.create(dto, req.user.businessId);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER)
  update(@Param('id') id: string, @Body() dto: UpdateProductDto, @Req() req: Request & { user: { businessId: string; id: string } }) {
    return this.productsService.update(id, dto, req.user.businessId, req.user.id);
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles(UserRole.OWNER)
  remove(@Param('id') id: string, @Req() req: Request & { user: { businessId: string } }) {
    return this.productsService.remove(id, req.user.businessId);
  }

  @Post(':id/adjust-stock')
  adjustStock(@Param('id') id: string, @Body() dto: AdjustStockDto, @Req() req: Request & { user: { businessId: string; id: string } }) {
    return this.productsService.adjustStock(id, dto, req.user.businessId, req.user.id);
  }
}
