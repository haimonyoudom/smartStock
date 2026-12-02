import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class OriginProtectionMiddleware implements NestMiddleware {
  use(request: Request, response: Response, next: NextFunction): void {
    const origin = request.get('origin');
    const trustedOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173';

    if (!SAFE_METHODS.has(request.method) && origin && origin !== trustedOrigin) {
      response.status(403).json({
        statusCode: 403,
        message: 'Request origin is not allowed',
        error: 'Forbidden',
      });
      return;
    }

    next();
  }
}
