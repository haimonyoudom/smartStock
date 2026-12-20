import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import { AUTH_COOKIE_NAME } from './auth.constants.js';
import { isJwtValidationError } from './jwt-errors.js';
import type { AuthenticatedRequest } from './auth.types.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const authorization = request.headers?.authorization;
    const bearerToken = typeof authorization === 'string' && /^Bearer\s+/i.test(authorization)
      ? authorization.replace(/^Bearer\s+/i, '').trim()
      : undefined;
    const token = request.cookies?.[AUTH_COOKIE_NAME] ?? bearerToken;
    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Authentication required');
    }

    let claims: { sid?: unknown; sub?: unknown };
    try {
      claims = await this.jwtService.verifyAsync(token);
    } catch (error) {
      if (isJwtValidationError(error)) {
        throw new UnauthorizedException('Authentication required');
      }
      throw error;
    }

    if (typeof claims.sid !== 'string' || typeof claims.sub !== 'string') {
      throw new UnauthorizedException('Authentication required');
    }

    const user = await this.authService.getSessionUser(claims.sid);
    if (!user || user.id !== claims.sub) {
      throw new UnauthorizedException('Authentication required');
    }

    (request as AuthenticatedRequest).user = user;
    return true;
  }
}
