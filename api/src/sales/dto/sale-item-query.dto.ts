import { IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../common/pagination.dto.js';

export class SaleItemQueryDto extends PaginationDto {
  @IsOptional()
  @IsString()
  saleId?: string;
}