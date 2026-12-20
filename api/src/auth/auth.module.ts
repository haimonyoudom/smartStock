import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './auth.guard.js';
import { RolesGuard } from './roles.guard.js';
import { JWT_AUDIENCE, JWT_ISSUER, JWT_TTL_SECONDS } from './auth.constants.js';

const authRateLimit = Number(process.env.AUTH_RATE_LIMIT ?? 5);
if (!Number.isSafeInteger(authRateLimit) || authRateLimit < 1) {
  throw new Error('AUTH_RATE_LIMIT must be a positive integer');
}

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: authRateLimit }]),
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32) {
          throw new Error('JWT_SECRET must contain at least 32 characters');
        }
        return {
          secret,
          signOptions: {
            algorithm: 'HS256',
            audience: JWT_AUDIENCE,
            expiresIn: JWT_TTL_SECONDS,
            issuer: JWT_ISSUER,
          },
          verifyOptions: {
            algorithms: ['HS256'],
            audience: JWT_AUDIENCE,
            issuer: JWT_ISSUER,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, RolesGuard],
  exports: [JwtModule, AuthService, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}