import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../auth/roles.decorator.js';
import { UsersController } from './users.controller.js';

describe('UsersController authorization', () => {
  it('requires OWNER role for user and cashier management routes', () => {
    expect(Reflect.getMetadata(ROLES_KEY, UsersController)).toEqual([UserRole.OWNER]);
  });
});
