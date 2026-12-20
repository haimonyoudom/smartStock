import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { StockMovementsService } from './stock-movements.service.js';
import { StockMovementQueryDto } from './dto/stock-movement-query.dto.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@Controller('stockMovements')
@UseGuards(JwtAuthGuard)
@ApiTags('Stock Movements')
@ApiBearerAuth('bearer')
export class StockMovementsController {
  constructor(private readonly stockMovementsService: StockMovementsService) {}

  @Get()
  findAll(@Query() query: StockMovementQueryDto, @Req() req: Request & { user: { businessId: string } }) {
    if (query.productId !== undefined) {
      return this.stockMovementsService.ensureProductExists(query.productId, req.user.businessId).then(() => this.stockMovementsService.findAll(req.user.businessId, query));
    }
    return this.stockMovementsService.findAll(req.user.businessId, query);
  }
}
