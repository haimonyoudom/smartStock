import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../common/pagination.dto.js';

export class StockMovementQueryDto extends PaginationDto {
  @ApiPropertyOptional({ example: 'product-a' })
  @IsOptional()
  @IsString()
  productId?: string;
}
