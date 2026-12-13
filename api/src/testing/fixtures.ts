import { UserRole } from '@prisma/client';
import type {
  Business,
  Product,
  Sale,
  SaleItem,
  Session,
  StockMovement,
  User,
} from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';

export function aBusiness(fields: Partial<Business> = {}): Business {
  return {
    id: 'business-1',
    name: 'Corner Shop',
    businessType: 'Retail',
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    updatedAt: new Date('2026-10-01T00:00:00.000Z'),
    ...fields,
  };
}

export function aUser(fields: Partial<User> = {}): User {
  return {
    id: 'user-1',
    businessId: 'business-1',
    name: 'Dara',
    email: 'dara@example.test',
    passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$test',
    role: UserRole.CASHIER,
    active: true,
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    ...fields,
  };
}

export function aSession(fields: Partial<Session> = {}): Session {
  return {
    id: 'session-1',
    userId: 'user-1',
    businessId: 'business-1',
    expiresAt: new Date('2027-10-01T00:00:00.000Z'),
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    ...fields,
  };
}

export function aProduct(fields: Partial<Product> = {}): Product {
  return {
    id: 'product-1',
    businessId: 'business-1',
    name: 'Coffee',
    sku: 'COF-001',
    sellingPrice: 3.25,
    stockQuantity: 12,
    lowStockThreshold: 2,
    active: true,
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    ...fields,
  };
}

export function aSale(fields: Partial<Sale> = {}): Sale {
  return {
    id: 'sale-1',
    businessId: 'business-1',
    saleNumber: 'SALE-001',
    createdById: 'user-1',
    saleDate: new Date('2026-10-02T00:00:00.000Z'),
    totalAmount: 6.5,
    paymentMethod: 'CASH',
    status: 'COMPLETED',
    ...fields,
  };
}

export function aSaleItem(fields: Partial<SaleItem> = {}): SaleItem {
  return {
    id: 'sale-item-1',
    businessId: 'business-1',
    saleId: 'sale-1',
    productId: 'product-1',
    quantity: 2,
    unitPrice: 3.25,
    subtotal: 6.5,
    ...fields,
  };
}

export function aStockMovement(fields: Partial<StockMovement> = {}): StockMovement {
  return {
    id: 'movement-1',
    businessId: 'business-1',
    productId: 'product-1',
    userId: 'user-1',
    movementType: 'ADJUSTMENT',
    quantityChange: 3,
    reason: 'Restock',
    createdAt: new Date('2026-10-02T00:00:00.000Z'),
    ...fields,
  };
}

export function anAuthenticatedUser(
  fields: Partial<AuthenticatedUser> = {},
): AuthenticatedUser {
  return {
    id: 'user-1',
    businessId: 'business-1',
    name: 'Dara',
    email: 'dara@example.test',
    role: UserRole.CASHIER,
    active: true,
    business: {
      id: 'business-1',
      name: 'Corner Shop',
      businessType: 'Retail',
    },
    ...fields,
  };
}

export const owner = anAuthenticatedUser({
  id: 'owner-1',
  name: 'Shop Owner',
  email: 'owner@example.test',
  role: UserRole.OWNER,
});

export const cashier = anAuthenticatedUser({
  id: 'cashier-1',
  name: 'Shop Cashier',
  email: 'cashier@example.test',
});
