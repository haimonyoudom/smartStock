import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsISO8601, IsOptional } from 'class-validator';
import { PaginationDto } from '../../common/pagination.dto.js';

export class SaleQueryDto extends PaginationDto {
  override sortOrder: 'asc' | 'desc' = 'desc';
  @ApiPropertyOptional({ enum: ['COMPLETED', 'VOIDED'] })
  @IsOptional()
  @IsIn(['COMPLETED', 'VOIDED'])
  status?: 'COMPLETED' | 'VOIDED';

  @ApiPropertyOptional({ example: '2026-12-01T00:00:00.000Z' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59.999Z' })
  @IsOptional()
  @IsISO8601()
  to?: string;
}
