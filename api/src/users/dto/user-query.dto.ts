import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationDto } from '../../common/pagination.dto.js';

export class UserQueryDto extends PaginationDto {
  @ApiPropertyOptional({ example: 'cashier' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: ['OWNER', 'CASHIER'] })
  @IsOptional()
  @IsIn(['OWNER', 'CASHIER'])
  role?: 'OWNER' | 'CASHIER';

  @ApiPropertyOptional({ enum: [true, false] })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ enum: ['name', 'email', 'createdAt', 'role'] })
  @IsOptional()
  @IsIn(['name', 'email', 'createdAt', 'role'])
  sortBy: 'name' | 'email' | 'createdAt' | 'role' = 'name';
}
