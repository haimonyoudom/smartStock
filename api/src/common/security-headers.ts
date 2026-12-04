import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';

export function configureSecurityHeaders(app: INestApplication) {
  app.use(helmet());
  app.getHttpAdapter().getInstance().disable('x-powered-by');
}
