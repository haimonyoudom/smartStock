import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { CreateSaleDto } from './dto/create-sale.dto.js';
import { SalesService } from './sales.service.js';
import { SaleQueryDto } from './dto/sale-query.dto.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SaleItemQueryDto } from './dto/sale-item-query.dto.js';

@Controller()
@UseGuards(JwtAuthGuard)
@ApiTags('Sales')
@ApiBearerAuth('bearer')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get('sales')
  findAll(@Query() query: SaleQueryDto, @Req() req: AuthenticatedRequest) {
    return this.salesService.findAll(req.user, query);
  }

  @Get('sales/:id')
  findOne(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.salesService.findOne(id, req.user);
  }

  @Post('sales')
  create(@Body() dto: CreateSaleDto, @Req() req: AuthenticatedRequest) {
    return this.salesService.create(dto, req.user);
  }

  @Patch('sales/:id/void')
  void(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.salesService.void(id, req.user);
  }

  @Get('saleItems')
findItems(@Query() query: SaleItemQueryDto, @Req() req: AuthenticatedRequest) {
  return this.salesService.findItems(req.user, query);
}
}
