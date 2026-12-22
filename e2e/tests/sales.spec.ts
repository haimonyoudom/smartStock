import { expect, test } from '@playwright/test';
import { API_URL, STATE } from '../test-env';

type Product = {
  id: string;
  name: string;
  stockQuantity: number;
};

test.use({ storageState: STATE.cashier });

async function getProductStock(page: import('@playwright/test').Page, name: string) {
  const response = await page.context().request.get(
    `${API_URL}/products?search=${encodeURIComponent(name)}`,
  );
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { items: Product[] };
  const product = body.items.find((entry) => entry.name === name);
  if (!product) throw new Error(`Seeded product not found: ${name}`);
  return product;
}

test('cashier records a sale and stock decreases', async ({ page }) => {
  const riceBefore = await getProductStock(page, 'Jasmine Rice 5kg');
  await page.goto('/new-sale');

  const riceItem = page.getByTestId('product-select-item').filter({ hasText: riceBefore.name });
  await riceItem.getByRole('button', { name: /Add/ }).click();
  await page.getByLabel('Payment method').selectOption('CASH');
  await page.getByRole('button', { name: 'Complete sale' }).click();

  await expect(page.getByText('Sale recorded')).toBeVisible();
  const riceAfter = await getProductStock(page, riceBefore.name);
  expect(riceAfter.stockQuantity).toBe(riceBefore.stockQuantity - 1);
});

test('cashier receives a conflict when attempting to sell more than stock', async ({ page }) => {
  const coffee = await getProductStock(page, 'Ground Coffee 250g');
  const response = await page.context().request.post(`${API_URL}/sales`, {
    data: {
      paymentMethod: 'CASH',
      items: [{ productId: coffee.id, quantity: coffee.stockQuantity + 1 }],
    },
  });

  expect(response.status()).toBe(409);
  const body = (await response.json()) as { message?: string };
  expect(body.message).toMatch(/insufficient stock/i);
});
