import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient({
  adapter: new PrismaPg(
    process.env.DATABASE_URL ?? 'postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock',
  ),
});

const businesses = [
  {
    id: 'seed-business-market',
    name: 'Riverside Market',
    businessType: 'Grocery',
    owner: { id: 'seed-owner-market', name: 'Mina Dara', email: 'owner@riverside.test' },
    cashier: { id: 'seed-cashier-market', name: 'Sokha Lim', email: 'cashier@riverside.test' },
    products: [
      { id: 'seed-product-rice', name: 'Jasmine Rice 5kg', sku: 'RICE-5KG', sellingPrice: 12.5, stockQuantity: 40, lowStockThreshold: 10 },
      { id: 'seed-product-coffee', name: 'Ground Coffee 250g', sku: 'COFFEE-250', sellingPrice: 6.75, stockQuantity: 18, lowStockThreshold: 5 },
    ],
  },
  {
    id: 'seed-business-bakery',
    name: 'Sunrise Bakery',
    businessType: 'Bakery',
    owner: { id: 'seed-owner-bakery', name: 'Bopha Chea', email: 'owner@sunrise.test' },
    cashier: { id: 'seed-cashier-bakery', name: 'Vannak Heng', email: 'cashier@sunrise.test' },
    products: [
      { id: 'seed-product-bread', name: 'Sourdough Loaf', sku: 'BREAD-SOUR', sellingPrice: 4.5, stockQuantity: 25, lowStockThreshold: 6 },
      { id: 'seed-product-croissant', name: 'Butter Croissant', sku: 'CROISSANT', sellingPrice: 2.25, stockQuantity: 30, lowStockThreshold: 8 },
    ],
  },
] as const;

async function seedBusiness(data: (typeof businesses)[number], passwordHash: string) {
  await prisma.$transaction(async (tx) => {
    await tx.business.upsert({
      where: { id: data.id },
      update: { name: data.name, businessType: data.businessType },
      create: { id: data.id, name: data.name, businessType: data.businessType },
    });

    for (const [user, role] of [[data.owner, 'OWNER'], [data.cashier, 'CASHIER']] as const) {
      await tx.user.upsert({
        where: { email: user.email },
        update: { businessId: data.id, name: user.name, passwordHash, role, active: true },
        create: { id: user.id, businessId: data.id, name: user.name, email: user.email, passwordHash, role },
      });
    }

    for (const product of data.products) {
      const { id, ...productData } = product;
      const stockQuantity = id === data.products[0].id ? productData.stockQuantity - 1 : productData.stockQuantity;
      await tx.product.upsert({
        where: { id },
        update: { businessId: data.id, ...productData, stockQuantity },
        create: { id, businessId: data.id, ...productData, stockQuantity },
      });
    }

    const saleId = `seed-sale-${data.id}`;
    const saleExists = await tx.sale.findUnique({ where: { id: saleId } });
    if (!saleExists) {
      const firstProduct = data.products[0];
      const owner = await tx.user.findUniqueOrThrow({ where: { id: data.owner.id } });
      await tx.sale.create({
        data: {
          id: saleId,
          businessId: data.id,
          saleNumber: `SEED-${data.id}`,
          createdById: owner.id,
          totalAmount: firstProduct.sellingPrice,
          items: {
            create: [{
              id: `seed-sale-item-${data.id}`,
              productId: firstProduct.id,
              quantity: 1,
              unitPrice: firstProduct.sellingPrice,
              subtotal: firstProduct.sellingPrice,
            }],
          },
        },
      });
      await tx.stockMovement.create({
        data: {
          id: `seed-movement-${data.id}`,
          businessId: data.id,
          productId: firstProduct.id,
          userId: owner.id,
          movementType: 'SALE',
          quantityChange: -1,
          reason: 'Seed development sale',
        },
      });
    }
  });
}

async function main() {
  const passwordHash = await argon2.hash('SmartStock123!');
  for (const business of businesses) await seedBusiness(business, passwordHash);
  console.log('Seeded two development businesses. Password for all seed users: SmartStock123!');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
