import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';

const business = {
  id: 'demo-business-emart24-mini-mart',
  name: 'emart24 Mini Mart',
  businessType: 'Convenience Store',
};

const owner = {
  id: 'demo-owner-emart24',
  name: 'Emart24 Demo Owner',
  email: 'dom2@gmail.com',
  role: 'OWNER' as const,
};

const cashier = {
  id: 'demo-cashier-emart24',
  name: 'Emart24 Demo Cashier',
  email: 'dom24@gmail.com',
  role: 'CASHIER' as const,
};

const products = [
  { sku: 'DRK001', name: 'Coca-Cola 330ml', category: 'Drinks', sellingPrice: 0.6, stockQuantity: 45, lowStockThreshold: 12 },
  { sku: 'DRK002', name: 'Pepsi 330ml', category: 'Drinks', sellingPrice: 0.6, stockQuantity: 30, lowStockThreshold: 10 },
  { sku: 'DRK003', name: 'Sting Energy 330ml', category: 'Drinks', sellingPrice: 0.75, stockQuantity: 8, lowStockThreshold: 10 },
  { sku: 'DRK004', name: 'Drinking Water 1.5L', category: 'Drinks', sellingPrice: 0.5, stockQuantity: 60, lowStockThreshold: 15 },
  { sku: 'DRK005', name: 'Fanta Orange 330ml', category: 'Drinks', sellingPrice: 0.6, stockQuantity: 25, lowStockThreshold: 10 },
  { sku: 'FOD001', name: 'Instant Noodles', category: 'Food', sellingPrice: 0.5, stockQuantity: 80, lowStockThreshold: 20 },
  { sku: 'FOD002', name: 'Indomie Mi Goreng', category: 'Food', sellingPrice: 0.55, stockQuantity: 50, lowStockThreshold: 15 },
  { sku: 'FOD003', name: 'Canned Sardines', category: 'Food', sellingPrice: 1.2, stockQuantity: 18, lowStockThreshold: 8 },
  { sku: 'FOD004', name: 'White Bread', category: 'Food', sellingPrice: 1, stockQuantity: 12, lowStockThreshold: 5 },
  { sku: 'SNK001', name: 'Potato Chips', category: 'Snacks', sellingPrice: 0.75, stockQuantity: 35, lowStockThreshold: 10 },
  { sku: 'SNK002', name: 'Oreo Cookies', category: 'Snacks', sellingPrice: 1.25, stockQuantity: 20, lowStockThreshold: 8 },
  { sku: 'SNK003', name: 'Chocolate Bar', category: 'Snacks', sellingPrice: 0.8, stockQuantity: 15, lowStockThreshold: 6 },
  { sku: 'SNK004', name: 'Potato Crackers', category: 'Snacks', sellingPrice: 0.5, stockQuantity: 40, lowStockThreshold: 10 },
  { sku: 'PER001', name: 'Shampoo 200ml', category: 'Personal Care', sellingPrice: 2.5, stockQuantity: 14, lowStockThreshold: 6 },
  { sku: 'PER002', name: 'Toothpaste 100g', category: 'Personal Care', sellingPrice: 1.5, stockQuantity: 25, lowStockThreshold: 8 },
  { sku: 'PER003', name: 'Bath Soap', category: 'Personal Care', sellingPrice: 0.8, stockQuantity: 30, lowStockThreshold: 10 },
  { sku: 'HOM001', name: 'Laundry Detergent', category: 'Household', sellingPrice: 2, stockQuantity: 6, lowStockThreshold: 8 },
  { sku: 'HOM002', name: 'Dishwashing Liquid', category: 'Household', sellingPrice: 1.5, stockQuantity: 16, lowStockThreshold: 5 },
  { sku: 'HOM003', name: 'Tissue Pack', category: 'Household', sellingPrice: 0.75, stockQuantity: 28, lowStockThreshold: 8 },
  { sku: 'BEV001', name: 'Instant Coffee Sachet', category: 'Beverages', sellingPrice: 0.25, stockQuantity: 100, lowStockThreshold: 20 },
  { sku: 'DRK006', name: 'Sprite 330ml', category: 'Drinks', sellingPrice: 0.6, stockQuantity: 36, lowStockThreshold: 10 },
  { sku: 'DRK007', name: 'Green Tea Bottle 500ml', category: 'Drinks', sellingPrice: 0.85, stockQuantity: 24, lowStockThreshold: 8 },
  { sku: 'DRK008', name: 'Soy Milk 250ml', category: 'Drinks', sellingPrice: 0.7, stockQuantity: 32, lowStockThreshold: 10 },
  { sku: 'DRK009', name: 'Iced Coffee Can 240ml', category: 'Drinks', sellingPrice: 1.1, stockQuantity: 22, lowStockThreshold: 8 },
  { sku: 'FOD005', name: 'Cup Noodles Beef', category: 'Food', sellingPrice: 0.9, stockQuantity: 40, lowStockThreshold: 12 },
  { sku: 'FOD006', name: 'Chicken Sausage Pack', category: 'Food', sellingPrice: 1.75, stockQuantity: 18, lowStockThreshold: 6 },
  { sku: 'FOD007', name: 'Steamed Bun Pack', category: 'Food', sellingPrice: 1.4, stockQuantity: 16, lowStockThreshold: 5 },
  { sku: 'FOD008', name: 'Tuna Can 185g', category: 'Food', sellingPrice: 1.6, stockQuantity: 20, lowStockThreshold: 6 },
  { sku: 'SNK005', name: 'Seaweed Snack', category: 'Snacks', sellingPrice: 0.65, stockQuantity: 45, lowStockThreshold: 12 },
  { sku: 'SNK006', name: 'Roasted Peanuts 100g', category: 'Snacks', sellingPrice: 0.95, stockQuantity: 28, lowStockThreshold: 8 },
  { sku: 'SNK007', name: 'Wafer Rolls', category: 'Snacks', sellingPrice: 1.15, stockQuantity: 25, lowStockThreshold: 8 },
  { sku: 'SNK008', name: 'Gummy Candy Pack', category: 'Snacks', sellingPrice: 0.6, stockQuantity: 38, lowStockThreshold: 10 },
  { sku: 'PER004', name: 'Hand Sanitizer 50ml', category: 'Personal Care', sellingPrice: 1.25, stockQuantity: 22, lowStockThreshold: 6 },
  { sku: 'PER005', name: 'Wet Wipes 20pcs', category: 'Personal Care', sellingPrice: 0.9, stockQuantity: 30, lowStockThreshold: 8 },
  { sku: 'PER006', name: 'Deodorant Roll-On', category: 'Personal Care', sellingPrice: 2.75, stockQuantity: 14, lowStockThreshold: 5 },
  { sku: 'HOM004', name: 'Trash Bags Roll', category: 'Household', sellingPrice: 1.3, stockQuantity: 24, lowStockThreshold: 6 },
  { sku: 'HOM005', name: 'AA Batteries 4-Pack', category: 'Household', sellingPrice: 2.2, stockQuantity: 18, lowStockThreshold: 5 },
  { sku: 'BEV002', name: 'Ovaltine Sachet', category: 'Beverages', sellingPrice: 0.35, stockQuantity: 60, lowStockThreshold: 15 },
  { sku: 'BEV003', name: 'Jasmine Tea Bags', category: 'Beverages', sellingPrice: 1.8, stockQuantity: 16, lowStockThreshold: 5 },
  { sku: 'BEV004', name: 'Condensed Milk Can', category: 'Beverages', sellingPrice: 1.35, stockQuantity: 22, lowStockThreshold: 6 },
] as const;

const sales = [
  {
    id: 'demo-emart24-sale-001',
    saleNumber: 'EMART24-DEMO-001',
    hoursAgo: 48,
    items: [{ sku: 'DRK001', quantity: 2 }, { sku: 'FOD001', quantity: 3 }, { sku: 'SNK001', quantity: 2 }],
  },
  {
    id: 'demo-emart24-sale-002',
    saleNumber: 'EMART24-DEMO-002',
    hoursAgo: 24,
    items: [{ sku: 'DRK003', quantity: 1 }, { sku: 'SNK002', quantity: 1 }, { sku: 'HOM001', quantity: 1 }],
  },
  {
    id: 'demo-emart24-sale-003',
    saleNumber: 'EMART24-DEMO-003',
    hoursAgo: 2,
    items: [{ sku: 'FOD002', quantity: 2 }, { sku: 'DRK004', quantity: 1 }, { sku: 'HOM003', quantity: 2 }],
  },
] as const;

const productId = (sku: string) => `demo-emart24-product-${sku.toLowerCase()}`;
const saleItemId = (saleId: string, sku: string) => `${saleId}-item-${sku.toLowerCase()}`;
const movementId = (saleId: string, sku: string) => `${saleId}-movement-${sku.toLowerCase()}`;
const soldQuantities = new Map<string, number>();
for (const sale of sales) {
  for (const item of sale.items) {
    soldQuantities.set(item.sku, (soldQuantities.get(item.sku) ?? 0) + item.quantity);
  }
}

const databaseUrl = process.env.DATABASE_URL
  ?? 'postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock';
const databaseHost = new URL(databaseUrl).hostname;
if (process.env.NODE_ENV === 'production') {
  throw new Error('The demo seed cannot run when NODE_ENV=production');
}
if (process.env.ALLOW_DEMO_SEED !== 'true') {
  throw new Error('Set ALLOW_DEMO_SEED=true in the local environment to run this demo seed');
}
if (!['localhost', '127.0.0.1', '::1'].includes(databaseHost)) {
  throw new Error('The demo seed is restricted to a local database');
}

function requiredDemoPassword(value: string | undefined, variableName: string) {
  if (!value || value.length < 8 || value.length > 100) {
    throw new Error(`${variableName} must contain 8–100 characters`);
  }
  return value;
}
const ownerPassword = requiredDemoPassword(process.env.DEMO_OWNER_PASSWORD, 'DEMO_OWNER_PASSWORD');
const cashierPassword = requiredDemoPassword(process.env.DEMO_CASHIER_PASSWORD, 'DEMO_CASHIER_PASSWORD');

const prisma = new PrismaClient({ adapter: new PrismaPg(databaseUrl) });

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function saleTotal(items: readonly { sku: string; quantity: number }[]) {
  return roundMoney(items.reduce((total, item) => {
    const product = products.find((candidate) => candidate.sku === item.sku);
    if (!product) throw new Error(`Unknown demo product SKU: ${item.sku}`);
    return total + product.sellingPrice * item.quantity;
  }, 0));
}

function assertCompleteSeed(snapshot: {
  id: string;
  name: string;
  businessType: string;
  users: Array<{
    id: string;
    businessId: string;
    email: string;
    role: string;
    active: boolean;
    passwordHash: string;
  }>;
  products: Array<{
    id: string;
    businessId: string;
    sku: string;
    name: string;
    sellingPrice: number;
    stockQuantity: number;
    lowStockThreshold: number;
    active: boolean;
  }>;
  sales: Array<{
    id: string;
    businessId: string;
    saleNumber: string;
    createdById: string;
    totalAmount: number;
    status: string;
    items: Array<{
      id: string;
      businessId: string;
      saleId: string;
      productId: string;
      quantity: number;
      unitPrice: number;
      subtotal: number;
    }>;
  }>;
  movements: Array<{
    id: string;
    businessId: string;
    productId: string;
    userId: string;
    movementType: string;
    quantityChange: number;
    reason: string | null;
  }>;
} | null): void {
  if (!snapshot || snapshot.id !== business.id || snapshot.name !== business.name
    || snapshot.businessType !== business.businessType) {
    throw new Error('Demo business verification failed');
  }
  if (snapshot.users.length !== 2
    || !snapshot.users.some((user) => user.id === owner.id && user.businessId === business.id
      && user.email === owner.email && user.role === owner.role && user.active
      && user.passwordHash.startsWith('$argon2id$'))
    || !snapshot.users.some((user) => user.id === cashier.id && user.businessId === business.id
      && user.email === cashier.email && user.role === cashier.role && user.active
      && user.passwordHash.startsWith('$argon2id$'))) {
    throw new Error('Demo user verification failed');
  }

  const productsBySku = new Map(snapshot.products.map((product) => [product.sku, product]));
  if (snapshot.products.length !== products.length) {
    throw new Error(`Expected exactly ${products.length} demo products`);
  }
  for (const expected of products) {
    const actual = productsBySku.get(expected.sku);
    if (!actual || actual.id !== productId(expected.sku) || actual.businessId !== business.id
      || actual.name !== expected.name || actual.sellingPrice !== expected.sellingPrice
      || actual.stockQuantity !== expected.stockQuantity
      || actual.lowStockThreshold !== expected.lowStockThreshold || !actual.active) {
      throw new Error(`Demo product verification failed for ${expected.sku}`);
    }
  }
  const lowStockNames = snapshot.products
    .filter((product) => product.active && product.stockQuantity <= product.lowStockThreshold)
    .map((product) => product.name)
    .sort();
  if (lowStockNames.join('|') !== 'Laundry Detergent|Sting Energy 330ml') {
    throw new Error('Expected only Sting Energy and Laundry Detergent to be low-stock');
  }

  if (snapshot.sales.length !== sales.length) throw new Error('Expected exactly three demo sales');
  for (const expectedSale of sales) {
    const actualSale = snapshot.sales.find((sale) => sale.id === expectedSale.id);
    if (!actualSale || actualSale.businessId !== business.id
      || actualSale.saleNumber !== expectedSale.saleNumber
      || actualSale.createdById !== cashier.id || actualSale.totalAmount !== saleTotal(expectedSale.items)
      || actualSale.status !== 'COMPLETED' || actualSale.items.length !== expectedSale.items.length) {
      throw new Error(`Demo sale verification failed for ${expectedSale.saleNumber}`);
    }
    for (const expectedItem of expectedSale.items) {
      const actualItem = actualSale.items.find((item) => item.productId === productId(expectedItem.sku));
      const product = productsBySku.get(expectedItem.sku);
      if (!actualItem || !product || actualItem.id !== saleItemId(expectedSale.id, expectedItem.sku)
        || actualItem.businessId !== business.id || actualItem.saleId !== expectedSale.id
        || actualItem.quantity !== expectedItem.quantity || actualItem.unitPrice !== product.sellingPrice
        || actualItem.subtotal !== roundMoney(product.sellingPrice * expectedItem.quantity)) {
        throw new Error(`Demo sale item verification failed for ${expectedSale.saleNumber}`);
      }
    }
  }

  const expectedMovements = sales.flatMap((sale) => sale.items.map((item) => ({
    id: movementId(sale.id, item.sku),
    productId: productId(item.sku),
    quantityChange: -item.quantity,
  })));
  if (snapshot.movements.length !== expectedMovements.length) {
    throw new Error('Demo stock movement count verification failed');
  }
  for (const expected of expectedMovements) {
    const movement = snapshot.movements.find((candidate) => candidate.id === expected.id);
    if (!movement || movement.businessId !== business.id || movement.productId !== expected.productId
      || movement.userId !== cashier.id || movement.movementType !== 'SALE'
      || movement.quantityChange !== expected.quantityChange || movement.reason !== 'DEMO SALE') {
      throw new Error(`Demo stock movement verification failed for ${expected.id}`);
    }
  }
}

async function loadSnapshot(client: Prisma.TransactionClient | PrismaClient) {
  return client.business.findUnique({
    where: { id: business.id },
    include: {
      users: true,
      products: true,
      sales: { include: { items: true } },
      movements: true,
    },
  });
}

async function seedDemo() {
  const [ownerHash, cashierHash] = await Promise.all([
    argon2.hash(ownerPassword, { type: argon2.argon2id }),
    argon2.hash(cashierPassword, { type: argon2.argon2id }),
  ]);

  const { created, isFresh } = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existingBusiness = await tx.business.findUnique({ where: { id: business.id } });
    const sameNameBusiness = await tx.business.findFirst({ where: { name: business.name } });
    if (sameNameBusiness && sameNameBusiness.id !== business.id) {
      throw new Error('A business with this name already exists under a different ID; refusing to merge data');
    }
    if (existingBusiness && (existingBusiness.name !== business.name
      || existingBusiness.businessType !== business.businessType)) {
      throw new Error('The demo business ID is already used by a different business');
    }

    if (existingBusiness) {
      const snapshot = await loadSnapshot(tx);
      if (snapshot && snapshot.users.length + snapshot.products.length
        + snapshot.sales.length + snapshot.movements.length > 0) {
        const existingSkus = new Set(snapshot.products.map((product) => product.sku));
        const missingProducts = products.filter((product) => !existingSkus.has(product.sku));
        for (const product of missingProducts) {
          const { category: _category, ...productData } = product;
          await tx.product.create({
            data: {
              id: productId(product.sku),
              businessId: business.id,
              ...productData,
              stockQuantity: product.stockQuantity + (soldQuantities.get(product.sku) ?? 0),
            },
          });
        }
        return { created: missingProducts.length > 0, isFresh: false };
      }
    }

    const userConflicts = await tx.user.findMany({
      where: { OR: [{ id: owner.id }, { id: cashier.id }, { email: owner.email }, { email: cashier.email }] },
      select: { id: true },
    });
    const productConflicts = await tx.product.findMany({
      where: {
        OR: [
          { id: { in: products.map((product) => productId(product.sku)) } },
          { businessId: business.id, sku: { in: products.map((product) => product.sku) } },
        ],
      },
      select: { id: true },
    });
    const saleConflicts = await tx.sale.findMany({
      where: { id: { in: sales.map((sale) => sale.id) } },
      select: { id: true },
    });
    const movementIds = sales.flatMap((sale) => sale.items.map((item) => movementId(sale.id, item.sku)));
    const movementConflicts = await tx.stockMovement.findMany({
      where: { id: { in: movementIds } },
      select: { id: true },
    });
    if (userConflicts.length || productConflicts.length || saleConflicts.length || movementConflicts.length) {
      throw new Error('A demo account, product, sale, or movement ID/SKU is already in use; no data was changed');
    }

    await tx.business.create({ data: business });
    await tx.user.create({ data: { ...owner, businessId: business.id, passwordHash: ownerHash } });
    await tx.user.create({ data: { ...cashier, businessId: business.id, passwordHash: cashierHash } });

    for (const product of products) {
      const { category: _category, ...productData } = product;
      await tx.product.create({
        data: {
          id: productId(product.sku),
          businessId: business.id,
          ...productData,
          stockQuantity: product.stockQuantity + (soldQuantities.get(product.sku) ?? 0),
        },
      });
    }

    const productBySku = new Map(products.map((product) => [product.sku, product]));
    for (const sale of sales) {
      const saleDate = new Date(Date.now() - sale.hoursAgo * 60 * 60 * 1000);
      await tx.sale.create({
        data: {
          id: sale.id,
          businessId: business.id,
          saleNumber: sale.saleNumber,
          createdById: cashier.id,
          saleDate,
          totalAmount: saleTotal(sale.items),
          paymentMethod: 'CASH',
          status: 'COMPLETED',
        },
      });

      for (const item of sale.items) {
        const product = productBySku.get(item.sku);
        if (!product) throw new Error(`Unknown demo product SKU: ${item.sku}`);
        const updated = await tx.product.updateMany({
          where: {
            id: productId(item.sku),
            businessId: business.id,
            stockQuantity: { gte: item.quantity },
          },
          data: { stockQuantity: { decrement: item.quantity } },
        });
        if (updated.count !== 1) throw new Error(`Could not apply demo sale stock for ${item.sku}`);

        await tx.saleItem.create({
          data: {
            id: saleItemId(sale.id, item.sku),
            businessId: business.id,
            saleId: sale.id,
            productId: productId(item.sku),
            quantity: item.quantity,
            unitPrice: product.sellingPrice,
            subtotal: roundMoney(product.sellingPrice * item.quantity),
          },
        });
        await tx.stockMovement.create({
          data: {
            id: movementId(sale.id, item.sku),
            businessId: business.id,
            productId: productId(item.sku),
            userId: cashier.id,
            movementType: 'SALE',
            quantityChange: -item.quantity,
            reason: 'DEMO SALE',
          },
        });
      }
    }

    return { created: true, isFresh: true };
  });

  const snapshot = await loadSnapshot(prisma);
  if (isFresh) {
    assertCompleteSeed(snapshot);
  }
  console.log(JSON.stringify({
    business: { name: business.name, created },
    owner: { email: owner.email },
    cashier: { email: cashier.email },
    products: snapshot?.products.length,
    sales: snapshot?.sales.length,
    saleItems: snapshot?.sales.reduce((total, sale) => total + sale.items.length, 0),
    stockMovements: snapshot?.movements.length,
    lowStockProducts: snapshot?.products
      .filter((product) => product.active && product.stockQuantity <= product.lowStockThreshold)
      .map((product) => product.name),
  }, null, 2));
}

seedDemo()
  .catch((error: unknown) => {
    console.error('Demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
