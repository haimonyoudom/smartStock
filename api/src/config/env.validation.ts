import {
  IsBooleanString,
  IsInt,
  IsOptional,
  Max,
  IsString,
  Length,
  Matches,
  Min,
  validateSync,
} from 'class-validator';
import { plainToInstance, Type } from 'class-transformer';

export class EnvironmentVariables {
  @IsString()
  @Length(1)
  @Matches(/^postgres(ql)?:\/\//)
  DATABASE_URL: string;

  @IsString()
  @Length(32)
  JWT_SECRET: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT?: number;

  @IsOptional()
  @IsString()
  FRONTEND_ORIGIN?: string;

  @IsOptional()
  @IsBooleanString()
  COOKIE_SECURE?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  AUTH_RATE_LIMIT?: number;
}

export function validateEnvironment(config: Record<string, unknown>) {
  const normalized = {
    ...config,
    PORT: config.PORT === undefined ? undefined : Number(config.PORT),
    AUTH_RATE_LIMIT: config.AUTH_RATE_LIMIT === undefined ? undefined : Number(config.AUTH_RATE_LIMIT),
  };
  const validated = plainToInstance(EnvironmentVariables, normalized, { enableImplicitConversion: false });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Invalid environment configuration: ${errors
        .map((error) => Object.values(error.constraints ?? {}).join(', '))
        .join('; ')}`,
    );
  }
  return validated;
}
