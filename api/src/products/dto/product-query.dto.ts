import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationDto } from '../../common/pagination.dto.js';

export class ProductQueryDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Search name or SKU', example: 'coffee' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: [true, false], example: true })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ enum: [true, false], example: true })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  lowStock?: boolean;

  @ApiPropertyOptional({ enum: ['name', 'sku', 'sellingPrice', 'stockQuantity', 'createdAt'], default: 'name' })
  @IsOptional()
  @IsIn(['name', 'sku', 'sellingPrice', 'stockQuantity', 'createdAt'])
  sortBy: 'name' | 'sku' | 'sellingPrice' | 'stockQuantity' | 'createdAt' = 'name';
}
