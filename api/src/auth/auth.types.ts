import type { Request } from 'express';
import type { UserRole } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  businessId: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  business: { id: string; name: string; businessType: string };
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}
