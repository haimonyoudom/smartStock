import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { API_URL, STATE } from '../test-env';

type Product = {
  id: string;
  name: string;
  stockQuantity: number;
};

type StockMovement = {
  id: string;
  movementType: string;
};

type Sale = {
  items: { productId: string }[];
};

async function withRoleContexts(
  browser: Browser,
  run: (owner: BrowserContext, cashier: BrowserContext) => Promise<void>,
) {
  const owner = await browser.newContext({ storageState: STATE.owner });
  const cashier = await browser.newContext({ storageState: STATE.cashier });
  try {
    await run(owner, cashier);
  } finally {
    await Promise.all([owner.close(), cashier.close()]);
  }
}

async function createProduct(owner: BrowserContext, stockQuantity: number): Promise<Product> {
  const suffix = randomUUID().replaceAll('-', '');
  const response = await owner.request.post(`${API_URL}/products`, {
    data: {
      name: `Concurrency ${suffix}`,
      sku: `E2E-${suffix.slice(0, 16)}`,
      sellingPrice: 1.25,
      stockQuantity,
      lowStockThreshold: 0,
    },
  });

  expect(response.status()).toBe(201);
  return (await response.json()) as Product;
}

async function getProduct(owner: BrowserContext, productId: string): Promise<Product> {
  const response = await owner.request.get(`${API_URL}/products/${productId}`);
  expect(response.status()).toBe(200);
  return (await response.json()) as Product;
}

async function getMovements(owner: BrowserContext, productId: string): Promise<StockMovement[]> {
  const query = new URLSearchParams({ productId });
  const response = await owner.request.get(`${API_URL}/stockMovements?${query}`);
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { items: StockMovement[] };
  return body.items;
}

async function adjustStock(
  context: BrowserContext,
  productId: string,
  quantityChange: number,
) {
  return context.request.post(`${API_URL}/products/${productId}/adjust-stock`, {
    data: { quantityChange, reason: 'Concurrency test adjustment' },
  });
}

async function createSale(context: BrowserContext, productId: string, quantity: number) {
  return context.request.post(`${API_URL}/sales`, {
    data: { paymentMethod: 'CASH', items: [{ productId, quantity }] },
  });
}

async function addToCashierCart(cashier: BrowserContext, product: Product): Promise<Page> {
  const page = await cashier.newPage();
  await page.goto('/new-sale');
  const productItem = page.getByTestId('product-select-item').filter({ hasText: product.name });
  await expect(productItem).toBeVisible();
  await productItem.getByRole('button', { name: /Add/ }).click();
  await page.getByLabel('Payment method').selectOption('CASH');
  return page;
}

test('stale cart: owner zeroes stock before cashier checks out', async ({ browser }) => {
  await withRoleContexts(browser, async (owner, cashier) => {
    const product = await createProduct(owner, 3);
    const page = await addToCashierCart(cashier, product);
    const adjustment = await adjustStock(owner, product.id, -3);
    expect(adjustment.status()).toBe(201);

    await page.getByRole('button', { name: 'Complete sale' }).click();

    await expect(page.getByRole('alert')).toContainText(/insufficient stock/i);
    await expect(page.getByText('Sale recorded')).toHaveCount(0);
    expect((await getProduct(owner, product.id)).stockQuantity).toBe(0);
  });
});

test('last unit: adjust -1 and sale of 1 at the same time', async ({ browser }) => {
  await withRoleContexts(browser, async (owner, cashier) => {
    const product = await createProduct(owner, 1);
    const initialMovementIds = new Set((await getMovements(owner, product.id)).map(({ id }) => id));

    const [adjustment, sale] = await Promise.all([
      adjustStock(owner, product.id, -1),
      createSale(cashier, product.id, 1),
    ]);

    const saleWon = sale.status() === 201;
    const adjustmentWon = adjustment.status() >= 200 && adjustment.status() < 300;
    expect(saleWon).not.toBe(adjustmentWon);
    if (saleWon) {
      expect(adjustment.status()).toBe(422);
    } else {
      expect(sale.status()).toBe(409);
    }

    expect((await getProduct(owner, product.id)).stockQuantity).toBe(0);
    const movements = await getMovements(owner, product.id);
    expect(movements.filter(({ id }) => !initialMovementIds.has(id))).toHaveLength(1);
  });
});

test('two sales of 3 against stock 5: only one wins', async ({ browser }) => {
  await withRoleContexts(browser, async (owner, cashier) => {
    const product = await createProduct(owner, 5);
    const [ownerSale, cashierSale] = await Promise.all([
      createSale(owner, product.id, 3),
      createSale(cashier, product.id, 3),
    ]);

    expect([ownerSale.status(), cashierSale.status()].sort((a, b) => a - b)).toEqual([201, 409]);
    expect((await getProduct(owner, product.id)).stockQuantity).toBe(2);
  });
});

test('simultaneous +5 adjustments are not lost', async ({ browser }) => {
  await withRoleContexts(browser, async (owner, cashier) => {
    const product = await createProduct(owner, 10);
    const initialMovementIds = new Set((await getMovements(owner, product.id)).map(({ id }) => id));

    const adjustments = await Promise.all([
      adjustStock(owner, product.id, 5),
      adjustStock(cashier, product.id, 5),
    ]);

    expect(adjustments.every((response) => response.status() >= 200 && response.status() < 300)).toBe(true);
    expect((await getProduct(owner, product.id)).stockQuantity).toBe(20);
    const movements = await getMovements(owner, product.id);
    expect(
      movements.filter(
        ({ id, movementType }) => !initialMovementIds.has(id) && movementType === 'ADJUSTMENT',
      ),
    ).toHaveLength(2);
  });
});

test("product deactivated while in cashier's cart", async ({ browser }) => {
  await withRoleContexts(browser, async (owner, cashier) => {
    const product = await createProduct(owner, 3);
    const page = await addToCashierCart(cashier, product);
    const deletion = await owner.request.delete(`${API_URL}/products/${product.id}`);
    expect(deletion.status()).toBe(204);

    await page.getByRole('button', { name: 'Complete sale' }).click();

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByText('Sale recorded')).toHaveCount(0);
    const salesResponse = await owner.request.get(`${API_URL}/sales`);
    expect(salesResponse.status()).toBe(200);
    const salesBody = (await salesResponse.json()) as { items: Sale[] };
    expect(salesBody.items.flatMap(({ items }) => items).some(({ productId }) => productId === product.id)).toBe(false);
  });
});
