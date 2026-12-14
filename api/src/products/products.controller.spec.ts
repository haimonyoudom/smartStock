import { UserRole } from '@prisma/client';
import { ProductsController } from './products.controller.js';
import { ROLES_KEY } from '../auth/roles.decorator.js';

describe('ProductsController authorization', () => {
  it('requires OWNER role for product creation, update, and removal', () => {
    expect(Reflect.getMetadata(
      ROLES_KEY,
      Object.getOwnPropertyDescriptor(ProductsController.prototype, 'create')?.value,
    ))
      .toEqual([UserRole.OWNER]);
    expect(Reflect.getMetadata(
      ROLES_KEY,
      Object.getOwnPropertyDescriptor(ProductsController.prototype, 'update')?.value,
    ))
      .toEqual([UserRole.OWNER]);
    expect(Reflect.getMetadata(
      ROLES_KEY,
      Object.getOwnPropertyDescriptor(ProductsController.prototype, 'remove')?.value,
    ))
      .toEqual([UserRole.OWNER]);
  });
});
